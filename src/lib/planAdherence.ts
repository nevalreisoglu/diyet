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
export type AdherencePlanRow = Pick<CustomFood, 'name' | 'meal_type' | 'option_group'>;
export type AdherenceLogRow = Pick<FoodItem, 'name'>;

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

// Her plan satırı günlükteki en fazla bir girdiyle eşleşir (MealCard ile aynı kural).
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
    for (const option of splitOptions(plannedFoods.filter((f) => f.meal_type === mealType))) {
      const rows = matchPlanRows(option.items, logged, equivalents);
      const swaps = rows.filter((r) => r.swapped).map((r) => ({ planned: r.planned.name.trim(), substitute: r.logged!.name.trim() }));
      const candidate: MealAdherence = {
        planned: rows.length,
        done: rows.filter((r) => r.logged).length,
        swapped: swaps.length,
        option: option.group,
        swaps,
      };
      // Oranı yüksek olan; eşitse daha çok satırı tutan; o da eşitse ilk set
      const better = !best
        || candidate.done * best.planned > best.done * candidate.planned
        || (candidate.done * best.planned === best.done * candidate.planned && candidate.done > best.done);
      if (better) best = candidate;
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
