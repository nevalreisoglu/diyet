-- Bir öğün için alternatif setler: aynı öğündeki satırlar option_group ile setlere ayrılır
ALTER TABLE public.plan_items ADD COLUMN IF NOT EXISTS option_group INTEGER NOT NULL DEFAULT 1;
