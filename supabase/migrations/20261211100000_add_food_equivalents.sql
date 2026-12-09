-- Değişim motoru: diyetisyenin "X yerine Y de sayılır" dediği eşdeğerlikler.
-- client_id boşsa diyetisyenin tüm danışanları için geçerlidir. Adlar istemcide
-- trim + Türkçe küçük harfle normalize edilerek yazılır (src/lib/planAdherence.ts ile aynı kural).
CREATE TABLE public.food_equivalents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  dietitian_id UUID NOT NULL,
  client_id UUID,
  planned_name_normalized TEXT NOT NULL,
  substitute_name_normalized TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CHECK (planned_name_normalized <> '' AND substitute_name_normalized <> '' AND planned_name_normalized <> substitute_name_normalized)
);

CREATE UNIQUE INDEX food_equivalents_unique
ON public.food_equivalents (dietitian_id, COALESCE(client_id, '00000000-0000-0000-0000-000000000000'::uuid), planned_name_normalized, substitute_name_normalized);

ALTER TABLE public.food_equivalents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dietitians can view their equivalents"
ON public.food_equivalents FOR SELECT
USING (auth.uid() = dietitian_id);

CREATE POLICY "Dietitians can create their equivalents"
ON public.food_equivalents FOR INSERT
WITH CHECK (auth.uid() = dietitian_id AND (client_id IS NULL OR public.is_dietitian_of(client_id)));

CREATE POLICY "Dietitians can delete their equivalents"
ON public.food_equivalents FOR DELETE
USING (auth.uid() = dietitian_id);

-- Danışan, bağlı olduğu diyetisyenin kendisi için geçerli eşdeğerliklerini görür
CREATE POLICY "Clients can view equivalents that apply to them"
ON public.food_equivalents FOR SELECT
USING (
  (client_id = auth.uid() OR client_id IS NULL)
  AND EXISTS (
    SELECT 1 FROM public.dietitian_clients dc
    WHERE dc.client_id = auth.uid() AND dc.dietitian_id = food_equivalents.dietitian_id AND dc.status = 'active'
  )
);

-- Panel uyumu da eşdeğerlikleri sayar (geçmiş günler dahil; eşdeğerlik silinince eski haline döner)
CREATE OR REPLACE FUNCTION public.dietitian_client_overview(p_today DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  link_id UUID,
  client_id UUID,
  display_name TEXT,
  linked_at TIMESTAMP WITH TIME ZONE,
  current_weight_kg NUMERIC,
  target_weight_kg NUMERIC,
  target_calories INTEGER,
  last_log_date DATE,
  adherence_last7 INTEGER,
  adherence_last7_days INTEGER,
  adherence_prev7 INTEGER,
  adherence_prev7_days INTEGER,
  latest_weight_kg NUMERIC,
  latest_weight_date DATE,
  previous_weight_kg NUMERIC,
  previous_weight_date DATE,
  has_plan_tomorrow BOOLEAN
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH clients AS (
    SELECT dc.id AS link_id, dc.client_id, dc.created_at AS linked_at
    FROM public.dietitian_clients dc
    WHERE dc.dietitian_id = auth.uid() AND dc.status = 'active'
  ),
  planned AS (
    SELECT pd.client_id, pd.plan_date, pi.meal_type, COALESCE(pi.option_group, 1) AS option_group,
           lower(translate(btrim(pi.name), 'Iİ', 'ıi')) AS name
    FROM public.plan_days pd
    JOIN public.plan_items pi ON pi.plan_day_id = pd.id
    WHERE pd.client_id IN (SELECT c.client_id FROM clients c)
      AND pd.plan_date >= p_today - 14 AND pd.plan_date < p_today
  ),
  logged AS (
    SELECT DISTINCT m.user_id AS client_id, m.meal_date, m.meal_type,
           lower(translate(btrim(fi.name), 'Iİ', 'ıi')) AS name
    FROM public.meals m
    JOIN public.food_items fi ON fi.meal_id = m.id
    WHERE m.user_id IN (SELECT c.client_id FROM clients c)
      AND m.meal_date >= p_today - 14 AND m.meal_date < p_today
  ),
  equivalents AS (
    SELECT fe.client_id, fe.planned_name_normalized AS planned_name, fe.substitute_name_normalized AS substitute_name
    FROM public.food_equivalents fe
    WHERE fe.dietitian_id = auth.uid()
  ),
  option_scores AS (
    SELECT p.client_id, p.plan_date, p.meal_type, p.option_group,
           count(*) AS planned,
           count(*) FILTER (WHERE
             EXISTS (
               SELECT 1 FROM logged l
               WHERE l.client_id = p.client_id AND l.meal_date = p.plan_date AND l.meal_type = p.meal_type AND l.name = p.name
             )
             -- Birebir tutmayan satır, aynı öğünde eşdeğeri yenmişse tutulmuş sayılır
             OR EXISTS (
               SELECT 1 FROM equivalents e
               JOIN logged l ON l.name = e.substitute_name
               WHERE e.planned_name = p.name AND (e.client_id IS NULL OR e.client_id = p.client_id)
                 AND l.client_id = p.client_id AND l.meal_date = p.plan_date AND l.meal_type = p.meal_type
             )
           ) AS done
    FROM planned p
    GROUP BY p.client_id, p.plan_date, p.meal_type, p.option_group
  ),
  best AS (
    SELECT DISTINCT ON (o.client_id, o.plan_date, o.meal_type) o.client_id, o.plan_date, o.planned, o.done
    FROM option_scores o
    ORDER BY o.client_id, o.plan_date, o.meal_type, o.done::numeric / o.planned DESC, o.done DESC, o.option_group
  ),
  daily AS (
    SELECT b.client_id, b.plan_date, round(100.0 * sum(b.done) / sum(b.planned)) AS pct
    FROM best b
    WHERE EXISTS (SELECT 1 FROM logged l WHERE l.client_id = b.client_id AND l.meal_date = b.plan_date)
    GROUP BY b.client_id, b.plan_date
  ),
  adherence AS (
    SELECT d.client_id,
           round(avg(d.pct) FILTER (WHERE d.plan_date >= p_today - 7))::int AS last7,
           (count(*) FILTER (WHERE d.plan_date >= p_today - 7))::int AS last7_days,
           round(avg(d.pct) FILTER (WHERE d.plan_date < p_today - 7))::int AS prev7,
           (count(*) FILTER (WHERE d.plan_date < p_today - 7))::int AS prev7_days
    FROM daily d
    GROUP BY d.client_id
  ),
  last_log AS (
    SELECT x.client_id, max(x.log_date) AS last_log_date
    FROM (
      SELECT m.user_id AS client_id, m.meal_date AS log_date
      FROM public.meals m
      WHERE m.user_id IN (SELECT c.client_id FROM clients c) AND m.meal_date <= p_today
        AND EXISTS (SELECT 1 FROM public.food_items fi WHERE fi.meal_id = m.id)
      UNION ALL
      SELECT w.user_id, w.intake_date FROM public.water_intake w
      WHERE w.user_id IN (SELECT c.client_id FROM clients c) AND w.intake_date <= p_today
      UNION ALL
      SELECT e.user_id, e.exercise_date FROM public.exercise_log e
      WHERE e.user_id IN (SELECT c.client_id FROM clients c) AND e.exercise_date <= p_today
    ) x
    GROUP BY x.client_id
  ),
  weights AS (
    SELECT bm.user_id, bm.weight_kg, bm.measured_at,
           row_number() OVER (PARTITION BY bm.user_id ORDER BY bm.measured_at DESC) AS rn
    FROM public.body_measurements bm
    WHERE bm.user_id IN (SELECT c.client_id FROM clients c) AND bm.weight_kg IS NOT NULL
  )
  SELECT
    c.link_id,
    c.client_id,
    p.display_name,
    c.linked_at,
    p.current_weight_kg,
    p.target_weight_kg,
    p.target_calories,
    ll.last_log_date,
    a.last7,
    COALESCE(a.last7_days, 0),
    a.prev7,
    COALESCE(a.prev7_days, 0),
    w1.weight_kg,
    w1.measured_at,
    w2.weight_kg,
    w2.measured_at,
    EXISTS (
      SELECT 1 FROM public.plan_days pd
      JOIN public.plan_items pi ON pi.plan_day_id = pd.id
      WHERE pd.client_id = c.client_id AND pd.plan_date = p_today + 1
    )
  FROM clients c
  LEFT JOIN public.profiles p ON p.user_id = c.client_id
  LEFT JOIN adherence a ON a.client_id = c.client_id
  LEFT JOIN last_log ll ON ll.client_id = c.client_id
  LEFT JOIN weights w1 ON w1.user_id = c.client_id AND w1.rn = 1
  LEFT JOIN weights w2 ON w2.user_id = c.client_id AND w2.rn = 2
  ORDER BY c.linked_at;
$$;
