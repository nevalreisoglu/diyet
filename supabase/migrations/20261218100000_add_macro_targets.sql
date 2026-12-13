-- Makro hedefleri: uygulamanın önceliği kaloriden makrolara (protein/karbonhidrat/yağ) geçti.
-- Hedefler gram cinsindendir ve boş bırakılabilir; kalori hedefi (target_calories) aynen durur.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS target_protein_g INTEGER;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS target_carbs_g INTEGER;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS target_fat_g INTEGER;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_macro_targets_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_macro_targets_check CHECK (
  (target_protein_g IS NULL OR target_protein_g BETWEEN 0 AND 1000)
  AND (target_carbs_g IS NULL OR target_carbs_g BETWEEN 0 AND 2000)
  AND (target_fat_g IS NULL OR target_fat_g BETWEEN 0 AND 1000)
);

-- Yiyecek arama önbelleği artık makroları da saklar (eski satırlarda boş kalır)
ALTER TABLE public.calorie_cache ADD COLUMN IF NOT EXISTS protein NUMERIC;
ALTER TABLE public.calorie_cache ADD COLUMN IF NOT EXISTS carbs NUMERIC;
ALTER TABLE public.calorie_cache ADD COLUMN IF NOT EXISTS fat NUMERIC;
