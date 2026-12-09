-- Danışanlar arası plan şablonları: diyetisyen bir danışanın 1, 7 ya da 14 günlük planını
-- şablon olarak saklar ve başka bir danışana uygular.
-- meal_labels: gün sırasına (day_offset) göre öğün adları ve kaldırılan öğünler,
-- plan_days.meal_labels ile aynı biçimde: { "0": { "snack1": "Kuşluk", "_hidden": ["snack3"] }, "1": { ... } }
CREATE TABLE public.plan_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  dietitian_id UUID NOT NULL,
  name TEXT NOT NULL,
  day_count INTEGER NOT NULL DEFAULT 1 CHECK (day_count BETWEEN 1 AND 31),
  meal_labels JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dietitians can view their templates"
ON public.plan_templates FOR SELECT
USING (auth.uid() = dietitian_id);

CREATE POLICY "Dietitians can create their templates"
ON public.plan_templates FOR INSERT
WITH CHECK (auth.uid() = dietitian_id);

CREATE POLICY "Dietitians can update their templates"
ON public.plan_templates FOR UPDATE
USING (auth.uid() = dietitian_id)
WITH CHECK (auth.uid() = dietitian_id);

CREATE POLICY "Dietitians can delete their templates"
ON public.plan_templates FOR DELETE
USING (auth.uid() = dietitian_id);

CREATE INDEX idx_plan_templates_dietitian ON public.plan_templates (dietitian_id, created_at DESC);

CREATE TABLE public.plan_template_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.plan_templates (id) ON DELETE CASCADE,
  day_offset INTEGER NOT NULL DEFAULT 0 CHECK (day_offset >= 0),
  meal_type TEXT NOT NULL,
  name TEXT NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein NUMERIC,
  carbs NUMERIC,
  fat NUMERIC,
  option_group INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.plan_template_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dietitians can view their template items"
ON public.plan_template_items FOR SELECT
USING (EXISTS (SELECT 1 FROM public.plan_templates t WHERE t.id = plan_template_items.template_id AND t.dietitian_id = auth.uid()));

CREATE POLICY "Dietitians can create their template items"
ON public.plan_template_items FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.plan_templates t WHERE t.id = plan_template_items.template_id AND t.dietitian_id = auth.uid()));

CREATE POLICY "Dietitians can delete their template items"
ON public.plan_template_items FOR DELETE
USING (EXISTS (SELECT 1 FROM public.plan_templates t WHERE t.id = plan_template_items.template_id AND t.dietitian_id = auth.uid()));

CREATE INDEX idx_plan_template_items_template ON public.plan_template_items (template_id, day_offset, sort_order);
