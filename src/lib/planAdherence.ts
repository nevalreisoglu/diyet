import { MealType, FoodItem } from '@/types/nutrition';
import type { CustomFood } from '@/hooks/useCustomFoods';
import { splitOptions } from '@/lib/planOptions';

export interface SwapDetail {
  /** Plandaki satırın adı */
  planned: string;
  /** Yerine yenen, diyetisyenin eşdeğer saydığı kayıt */
  substitute: string;
}

export interface MealAdherence {
  planned: number;
  done: number;
  /** done içinde, birebir değil değişimle (eşdeğeriyle) tutulan satır sayısı */
  swapped: number;
  /** Sayılan alternatif setin numarası (tek setli öğünde 1) */
  option: number;
  swaps: SwapDetail[];
}

export interface PlanAdherence {
  planned: number;
  done: number;
  /** done içinde değişimle tutulan satır sayısı */
  swapped: number;
  pct: number;
  byMeal: Partial<Record<MealType, MealAdherence>>;
  missedMeals: MealType[];
}

// Hesap yalnızca bu alanlara bakar; plan satırı ve günlük kaydı taşıyan her tip verilebilir
export type AdherencePlanRow = Pick<CustomFood, 'name' | 'meal_type' | 'option_group'> & { id?: string };
export type AdherenceLogRow = Pick<FoodItem, 'name' | 'plan_item_id'>;

export const normalizeFoodName = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

/** Plan satırının adı (normalize) → yerine sayılabilecek adlar (normalize) */
export type EquivalenceMap = Map<string, Set<string>>;

export interface EquivalenceRow {
  planned_name_normalized: string;
  substitute_name_normalized: string;
}

export const buildEquivalenceMap = (rows: EquivalenceRow[]): EquivalenceMap => {
  const map: EquivalenceMap = new Map();
  for (const row of rows) {
    const planned = normalizeFoodName(row.planned_name_normalized);
    const substitute = normalizeFoodName(row.substitute_name_normalized);
    if (!planned || !substitute || planned === substitute) continue;
    map.set(planned, (map.get(planned) ?? new Set()).add(substitute));
  }
  return map;
};

export interface RowMatch<P, L> {
  planned: P;
  logged: L | null;
  /** Birebir değil, eşdeğeriyle eşleşti */
  swapped: boolean;
}

// Bir setin satırlarını öğündeki kayıtlarla eşleştirir. Her kayıt en fazla bir satıra sayılır.
// Önce birebir adlar eşleşir; kalan satırlar için aynı öğündeki kayıtlardan eşdeğeri aranır.
export const matchPlanRows = <P extends { name: string }, L extends { name: string }>(
  items: P[],
  logs: L[],
  equivalents?: EquivalenceMap,
): RowMatch<P, L>[] => {
  const remaining = [...logs];
  const take = (accept: (name: string) => boolean): L | null => {
    const idx = remaining.findIndex((l) => accept(normalizeFoodName(l.name)));
    return idx >= 0 ? remaining.splice(idx, 1)[0] : null;
  };
  const rows: RowMatch<P, L>[] = items.map((planned) => {
    const key = normalizeFoodName(planned.name);
    return { planned, logged: take((name) => name === key), swapped: false };
  });
  if (equivalents && equivalents.size > 0) {
    for (const row of rows) {
      if (row.logged) continue;
      const substitutes = equivalents.get(normalizeFoodName(row.planned.name));
      if (!substitutes) continue;
      row.logged = take((name) => substitutes.has(name));
      row.swapped = !!row.logged;
    }
  }
  return rows;
};

export interface OptionMatch<P, L> {
  group: number;
  rows: RowMatch<P, L>[];
}

const doneOf = (rows: { logged: unknown }[]) => rows.filter((r) => r.logged).length;
// Oranı yüksek olan; eşitse daha çok satırı tutan set öndedir
const beats = (a: { done: number; planned: number }, b: { done: number; planned: number }) =>
  a.done * b.planned > b.done * a.planned || (a.done * b.planned === b.done * a.planned && a.done > b.done);

// Bir öğünün alternatif setlerini öğündeki kayıtlarla eşleştirir. Her kayıt, bütün setler içinde
// en fazla bir satıra sayılır: aynı yiyecek iki sette de geçse bile yalnızca biri işaretli görünür.
//  1. Listeden işaretlenerek eklenen kayıt (plan_item_id) yalnızca kendi satırına sayılır.
//  2. Elle eklenen ya da eski kayıtlar ada göre eşleşir; önce danışanın en çok tuttuğu sete,
//     artanlar sıradaki setlere dağıtılır.
export const matchMealOptions = <P extends { name: string; id?: string }, L extends { name: string; plan_item_id?: string | null }>(
  options: { group: number; items: P[] }[],
  logs: L[],
  equivalents?: EquivalenceMap,
): OptionMatch<P, L>[] => {
  const result: OptionMatch<P, L>[] = options.map((o) => ({
    group: o.group,
    rows: o.items.map((planned) => ({ planned, logged: null, swapped: false })),
  }));

  let remaining = [...logs];
  const rowById = new Map<string, RowMatch<P, L>>();
  for (const option of result) for (const row of option.rows) if (row.planned.id) rowById.set(row.planned.id, row);
  remaining = remaining.filter((log) => {
    const row = log.plan_item_id ? rowById.get(log.plan_item_id) : undefined;
    if (!row || row.logged) return true;
    row.logged = log;
    return false;
  });

  // Etiketsiz kayıtların tümü kendisine verilse hangi set en çok tutulurdu: dağıtım sırası budur
  const freeItems = (option: OptionMatch<P, L>) => option.rows.filter((r) => !r.logged).map((r) => r.planned);
  const potential = new Map(result.map((option) => [
    option,
    { done: doneOf(option.rows) + doneOf(matchPlanRows(freeItems(option), remaining, equivalents)), planned: option.rows.length },
  ]));
  const order = [...result].sort((a, b) => (beats(potential.get(a)!, potential.get(b)!) ? -1 : beats(potential.get(b)!, potential.get(a)!) ? 1 : 0));

  for (const option of order) {
    const free = option.rows.filter((r) => !r.logged);
    const matches = matchPlanRows(free.map((r) => r.planned), remaining, equivalents);
    matches.forEach((match, i) => {
      if (!match.logged) return;
      free[i].logged = match.logged;
      free[i].swapped = match.swapped;
    });
    const used = new Set(matches.map((m) => m.logged).filter(Boolean));
    remaining = remaining.filter((log) => !used.has(log));
  }
  return result;
};

// Her kayıt günlükte en fazla bir plan satırına sayılır (MealCard ile aynı kural).
// Öğünde alternatif setler varsa danışanın en çok tuttuğu set sayılır; öbür setler eksik sayılmaz.
// Eşdeğerlik haritası verilirse, diyetisyenin "yerine say" dediği kayıtlar da satırı tutmuş sayılır.
export const computePlanAdherence = (
  plannedFoods: AdherencePlanRow[],
  getMealFoods: (mealType: MealType) => AdherenceLogRow[],
  equivalents?: EquivalenceMap,
): PlanAdherence => {
  const byMeal: Partial<Record<MealType, MealAdherence>> = {};
  let planned = 0;
  let done = 0;
  let swapped = 0;

  const mealTypes = [...new Set(plannedFoods.map((f) => f.meal_type).filter(Boolean))] as MealType[];

  for (const mealType of mealTypes) {
    const logged = getMealFoods(mealType);
    let best: MealAdherence | null = null;
    for (const option of matchMealOptions(splitOptions(plannedFoods.filter((f) => f.meal_type === mealType)), logged, equivalents)) {
      const rows = option.rows;
      const swaps = rows.filter((r) => r.swapped).map((r) => ({ planned: r.planned.name.trim(), substitute: r.logged!.name.trim() }));
      const candidate: MealAdherence = {
        planned: rows.length,
        done: doneOf(rows),
        swapped: swaps.length,
        option: option.group,
        swaps,
      };
      // Oranı yüksek olan; eşitse daha çok satırı tutan; o da eşitse ilk set
      if (!best || beats(candidate, best)) best = candidate;
    }
    if (!best) continue;
    byMeal[mealType] = best;
    planned += best.planned;
    done += best.done;
    swapped += best.swapped;
  }

  const missedMeals = (Object.keys(byMeal) as MealType[]).filter((m) => byMeal[m]!.done === 0);

  return {
    planned,
    done,
    swapped,
    pct: planned > 0 ? Math.round((done / planned) * 100) : 0,
    byMeal,
    missedMeals,
  };
};
