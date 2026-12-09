import { MealType, FoodItem } from '@/types/nutrition';
import type { CustomFood } from '@/hooks/useCustomFoods';
import { splitOptions } from '@/lib/planOptions';

export interface MealAdherence {
  planned: number;
  done: number;
  /** Sayılan alternatif setin numarası (tek setli öğünde 1) */
  option: number;
}

// Hesap yalnızca bu alanlara bakar; plan satırı ve günlük kaydı taşıyan her tip verilebilir
export type AdherencePlanRow = Pick<CustomFood, 'name' | 'meal_type' | 'option_group'>;
export type AdherenceLogRow = Pick<FoodItem, 'name'>;

export interface PlanAdherence {
  planned: number;
  done: number;
  pct: number;
  byMeal: Partial<Record<MealType, MealAdherence>>;
  missedMeals: MealType[];
}

const normalize = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

// Her plan satırı günlükteki en fazla bir girdiyle eşleşir (MealCard ile aynı kural).
// Öğünde alternatif setler varsa danışanın en çok tuttuğu set sayılır; öbür setler eksik sayılmaz.
export const computePlanAdherence = (
  plannedFoods: AdherencePlanRow[],
  getMealFoods: (mealType: MealType) => AdherenceLogRow[],
): PlanAdherence => {
  const byMeal: Partial<Record<MealType, MealAdherence>> = {};
  let planned = 0;
  let done = 0;

  const mealTypes = [...new Set(plannedFoods.map((f) => f.meal_type).filter(Boolean))] as MealType[];

  for (const mealType of mealTypes) {
    const logged = getMealFoods(mealType).map((f) => normalize(f.name));
    let best: MealAdherence | null = null;
    for (const option of splitOptions(plannedFoods.filter((f) => f.meal_type === mealType))) {
      const remaining = [...logged];
      let optionDone = 0;
      for (const food of option.items) {
        const idx = remaining.indexOf(normalize(food.name));
        if (idx >= 0) {
          remaining.splice(idx, 1);
          optionDone += 1;
        }
      }
      const candidate = { planned: option.items.length, done: optionDone, option: option.group };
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
  }

  const missedMeals = (Object.keys(byMeal) as MealType[]).filter((m) => byMeal[m]!.done === 0);

  return {
    planned,
    done,
    pct: planned > 0 ? Math.round((done / planned) * 100) : 0,
    byMeal,
    missedMeals,
  };
};
