import { addDays } from '@/lib/dates';

// Plan şablonları: bir danışanın günlerinden şablon çıkarma ve şablonu başka bir danışanın günlerine yerleştirme.
// Veritabanı işlemleri kancadadır; burada yalnızca dönüşümler ve üzerine yazma uyarısı hesaplanır.

export const TEMPLATE_DAY_COUNTS = [1, 7, 14] as const;
export const MAX_TEMPLATE_NAME = 60;

export interface TemplateRow {
  day_offset: number;
  meal_type: string;
  name: string;
  calories: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  option_group: number;
  sort_order: number;
}

export interface SourcePlanDay {
  plan_date: string;
  /** plan_days.meal_labels ham değeri (öğün adları ve "_hidden") */
  meal_labels?: unknown;
  items: {
    meal_type: string;
    name: string;
    calories: number;
    protein?: number | string | null;
    carbs?: number | string | null;
    fat?: number | string | null;
    option_group?: number | null;
    sort_order?: number | null;
  }[];
}

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Number(v));
const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export const templateDates = (startDate: string, dayCount: number) =>
  Array.from({ length: dayCount }, (_, i) => addDays(startDate, i));

// Başlangıç gününden itibaren dayCount günün planını şablon satırlarına çevirir.
// Planı olmayan günler şablonda boş kalır; uygulanırken o günlere dokunulmaz.
export const buildTemplate = (startDate: string, dayCount: number, days: SourcePlanDay[]): { rows: TemplateRow[]; mealLabels: Record<string, Record<string, unknown>> } => {
  const byDate = new Map(days.map((d) => [d.plan_date, d]));
  const rows: TemplateRow[] = [];
  const mealLabels: Record<string, Record<string, unknown>> = {};
  templateDates(startDate, dayCount).forEach((date, offset) => {
    const day = byDate.get(date);
    if (!day || day.items.length === 0) return;
    const sorted = day.items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => (a.item.sort_order ?? 0) - (b.item.sort_order ?? 0) || a.index - b.index);
    sorted.forEach(({ item }, i) => {
      rows.push({
        day_offset: offset,
        meal_type: item.meal_type,
        name: item.name,
        calories: item.calories,
        protein: num(item.protein),
        carbs: num(item.carbs),
        fat: num(item.fat),
        option_group: item.option_group && item.option_group > 1 ? item.option_group : 1,
        sort_order: i,
      });
    });
    if (isPlainObject(day.meal_labels) && Object.keys(day.meal_labels).length > 0) mealLabels[String(offset)] = day.meal_labels;
  });
  return { rows, mealLabels };
};

export interface TemplateDayPlan {
  date: string;
  mealLabels: Record<string, unknown> | null;
  rows: TemplateRow[];
}

// Şablonu başlangıç tarihinden itibaren günlere yerleştirir; yalnızca satırı olan günler döner
export const placeTemplate = (startDate: string, rows: TemplateRow[], mealLabels: unknown): TemplateDayPlan[] => {
  const byOffset = new Map<number, TemplateRow[]>();
  for (const row of rows) byOffset.set(row.day_offset, [...(byOffset.get(row.day_offset) ?? []), row]);
  const labels = isPlainObject(mealLabels) ? mealLabels : {};
  return [...byOffset.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([offset, dayRows]) => {
      const dayLabels = labels[String(offset)];
      return {
        date: addDays(startDate, offset),
        mealLabels: isPlainObject(dayLabels) ? dayLabels : null,
        rows: [...dayRows].sort((a, b) => a.sort_order - b.sort_order),
      };
    });
};

// Hedef günlerden kaçında zaten plan satırı var
export const countOverwrites = (targetDates: string[], datesWithPlan: Iterable<string>) => {
  const existing = new Set(datesWithPlan);
  return targetDates.filter((d) => existing.has(d)).length;
};

// Üzerine yazma onayı; yazılacak gün yoksa null (onay gerekmez)
export const overwriteWarning = (targetCount: number, overwriteCount: number): string | null => {
  if (overwriteCount <= 0) return null;
  const scope = targetCount === 1
    ? 'Hedef günde zaten plan var.'
    : `Hedef ${targetCount} günün ${overwriteCount} gününde zaten plan var.`;
  return `${scope} Devam ederseniz ${overwriteCount === 1 ? 'o günün' : `bu ${overwriteCount} günün`} mevcut plan satırları silinip üzerine yazılır. Devam edilsin mi?`;
};
