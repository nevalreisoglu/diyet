-- Paylaşılabilir ilerleme raporu. Taslağı diyetisyen hazırlar; yayımlanınca (published_at dolunca)
-- snapshot dondurulur: yayımlanmış rapor artık güncellenemez. Danışan yalnızca yayımlanmış raporu görür.
CREATE TABLE public.progress_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL,
  dietitian_id UUID NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  dietitian_note TEXT,
  next_goal TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);

ALTER TABLE public.progress_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dietitians can view their reports"
ON public.progress_reports FOR SELECT
USING (auth.uid() = dietitian_id);

CREATE POLICY "Clients can view their published reports"
ON public.progress_reports FOR SELECT
USING (auth.uid() = client_id AND published_at IS NOT NULL);

-- Taslak yalnızca kendi aktif danışanı için açılabilir ve yayımlanmış olarak eklenemez
CREATE POLICY "Dietitians can create draft reports"
ON public.progress_reports FOR INSERT
WITH CHECK (auth.uid() = dietitian_id AND public.is_dietitian_of(client_id) AND published_at IS NULL);

-- Yalnızca taslak güncellenir; yayımlandıktan sonra satır değişmez
CREATE POLICY "Dietitians can update draft reports"
ON public.progress_reports FOR UPDATE
USING (auth.uid() = dietitian_id AND published_at IS NULL)
WITH CHECK (auth.uid() = dietitian_id AND public.is_dietitian_of(client_id));

CREATE POLICY "Dietitians can delete their reports"
ON public.progress_reports FOR DELETE
USING (auth.uid() = dietitian_id);

CREATE INDEX idx_progress_reports_client ON public.progress_reports (client_id, period_end DESC);
