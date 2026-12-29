-- Beslenme rehberi: diyetisyenin danışan için tuttuğu yasak / sınırlı / serbest besin listeleri ve genel not.
-- Danışan başına tek kayıt. food_rules biçimi: [{ "kind": "forbidden" | "limited" | "free", "name": "...", "note": "..." }]
-- Bu dosya birden fazla kez çalıştırılabilir.
CREATE TABLE IF NOT EXISTS public.client_guides (
  client_id UUID NOT NULL PRIMARY KEY,
  dietitian_id UUID NOT NULL,
  food_rules JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(food_rules) = 'array'),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 4000),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.client_guides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Client or dietitian can view guide" ON public.client_guides;
CREATE POLICY "Client or dietitian can view guide" ON public.client_guides FOR SELECT
USING (auth.uid() = client_id OR public.is_dietitian_of(client_id));

DROP POLICY IF EXISTS "Dietitian can create guide" ON public.client_guides;
CREATE POLICY "Dietitian can create guide" ON public.client_guides FOR INSERT
WITH CHECK (auth.uid() = dietitian_id AND public.is_dietitian_of(client_id));

DROP POLICY IF EXISTS "Dietitian can update guide" ON public.client_guides;
CREATE POLICY "Dietitian can update guide" ON public.client_guides FOR UPDATE
USING (public.is_dietitian_of(client_id))
WITH CHECK (auth.uid() = dietitian_id AND public.is_dietitian_of(client_id));

DROP POLICY IF EXISTS "Dietitian can delete guide" ON public.client_guides;
CREATE POLICY "Dietitian can delete guide" ON public.client_guides FOR DELETE
USING (public.is_dietitian_of(client_id));

-- Şablonlar besin listelerini ve danışan notunu da taşır; şablon uygulanınca danışanın rehberine eklenir
ALTER TABLE public.plan_templates ADD COLUMN IF NOT EXISTS food_rules JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.plan_templates ADD COLUMN IF NOT EXISTS client_note TEXT NOT NULL DEFAULT '';
