import { MealLabels, MealType, mealLabel } from '@/types/nutrition';
import { sumMacros, WithMacros } from '@/lib/macros';
import type { PlanAdherence } from '@/lib/planAdherence';
import type { CoachMealStats } from '@/hooks/useDailyCoach';

type LoggedFood = WithMacros & { name: string; calories: number };

// Koça gönderilen öğün dökümü. Kaydı olan öğün, listeyle hiç eşleşmese bile "yenmiş" olarak gider;
// koçun "yemedin" diyebileceği tek durum öğünde hiç kayıt olmamasıdır.
export const buildCoachMeals = (
  mealTypes: MealType[],
  getMealFoods: (mealType: MealType) => LoggedFood[],
  adherence: Pick<PlanAdherence, 'byMeal'>,
  labels?: MealLabels | null,
): CoachMealStats[] =>
  mealTypes.map((mealType) => {
    const foods = getMealFoods(mealType);
    const macros = sumMacros(foods);
    const plan = adherence.byMeal[mealType];
    return {
      label: mealLabel(mealType, labels),
      logged: foods.map((f) => f.name.trim()).filter(Boolean),
      calories: foods.reduce((sum, f) => sum + (f.calories || 0), 0),
      protein: Math.round(macros.protein),
      carbs: Math.round(macros.carbs),
      fat: Math.round(macros.fat),
      plan: plan && plan.planned > 0 ? { planned: plan.planned, done: plan.done } : null,
    };
  });
