-- Diyetisyenin öğün kartlarına verdiği özel adlar (ör. {"snack1": "Kuşluk"})
ALTER TABLE public.plan_days ADD COLUMN IF NOT EXISTS meal_labels JSONB NOT NULL DEFAULT '{}'::jsonb;
