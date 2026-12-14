import { isMissingColumn } from '@/hooks/usePlanDay';

/** Günlük kaydının temel sütunları ve kaydın geldiği plan satırı */
export const FOOD_ITEM_COLUMNS = 'id, name, calories, protein, carbs, fat';
const PLAN_ITEM_COLUMN = 'plan_item_id';

type QueryResult = { data: any; error: { code?: string; message?: string } | null };

// food_items.plan_item_id sütunu henüz eklenmemiş veritabanında sorgu o sütun olmadan yinelenir
export const selectWithPlanItemId = async (
  query: (foodColumns: string) => PromiseLike<QueryResult>,
  baseColumns = FOOD_ITEM_COLUMNS,
): Promise<QueryResult> => {
  const result = await query(`${baseColumns}, ${PLAN_ITEM_COLUMN}`);
  return isMissingColumn(result.error, PLAN_ITEM_COLUMN) ? query(baseColumns) : result;
};

// Ekleme de aynı şekilde: sütun yoksa kayıt plan satırı bilgisi olmadan yazılır
export const insertWithPlanItemId = async <T extends { plan_item_id?: string | null }>(
  insert: (rows: Omit<T, 'plan_item_id'>[] | T[]) => PromiseLike<{ error: { code?: string; message?: string } | null }>,
  rows: T[],
) => {
  const strip = () => rows.map(({ plan_item_id: _omit, ...rest }) => rest);
  if (!rows.some((r) => r.plan_item_id)) return insert(strip());
  const result = await insert(rows.map((r) => ({ ...r, plan_item_id: r.plan_item_id ?? null })));
  return isMissingColumn(result.error, PLAN_ITEM_COLUMN) ? insert(strip()) : result;
};
