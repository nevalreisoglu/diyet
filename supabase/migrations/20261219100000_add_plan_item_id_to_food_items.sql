-- Listeden işaretlenen kayıt hangi plan satırından geldiğini bilsin: aynı yiyecek birden fazla
-- seçenekte geçtiğinde yalnızca işaretlenen satır işaretli görünür. Satır plan_items ya da
-- custom_foods tablosundan olabildiği için yabancı anahtar yoktur; elle eklenen kayıtlarda boştur.
ALTER TABLE public.food_items ADD COLUMN IF NOT EXISTS plan_item_id UUID;
