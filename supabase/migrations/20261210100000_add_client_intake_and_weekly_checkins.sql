-- Tanışma formu: danışanın diyetisyene bağlandıktan sonra bir kez doldurduğu (ya da atladığı) kısa form.
-- Satırın varlığı formun görüldüğünü gösterir; answers boşsa form atlanmıştır.
CREATE TABLE public.client_intake (
  user_id UUID NOT NULL PRIMARY KEY,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.client_intake ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own intake"
ON public.client_intake FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own intake"
ON public.client_intake FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own intake"
ON public.client_intake FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own intake"
ON public.client_intake FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Dietitians can view client intake"
ON public.client_intake FOR SELECT
USING (public.is_dietitian_of(user_id));

-- Haftalık tek soru: "Bu hafta en zorlandığın öğün hangisiydi?"
-- hardest_meal boşsa danışan o haftanın sorusunu kapatmıştır; aynı hafta tekrar sorulmaz.
CREATE TABLE public.weekly_checkins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  hardest_meal TEXT,
  reason TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start)
);

ALTER TABLE public.weekly_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own weekly checkins"
ON public.weekly_checkins FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own weekly checkins"
ON public.weekly_checkins FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own weekly checkins"
ON public.weekly_checkins FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own weekly checkins"
ON public.weekly_checkins FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Dietitians can view client weekly checkins"
ON public.weekly_checkins FOR SELECT
USING (public.is_dietitian_of(user_id));
