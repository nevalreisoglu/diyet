import { useCallback, useEffect, useState } from 'react';
import { useCustomFoods, CustomFood } from '@/hooks/useCustomFoods';
import { fetchPlanForDate, PlanDay } from '@/hooks/usePlanDay';
import { MealLabels, MealTimes, MealType } from '@/types/nutrition';
import { todayStr } from '@/lib/dates';
import { selectTodayGroup } from '@/lib/dayPlan';

export type PlanSource = 'dietitian' | 'own' | 'none';

// Danışan tarafı: bugün için diyetisyen planı varsa onu, yoksa kendi yüklediği listeyi verir
export const useTodayPlan = (userId: string | undefined) => {
  const { customFoods, loading: ownLoading } = useCustomFoods(userId);
  const [planItems, setPlanItems] = useState<CustomFood[]>([]);
  const [planDay, setPlanDay] = useState<PlanDay | null>(null);
  const [planLabels, setPlanLabels] = useState<MealLabels>({});
  const [planHidden, setPlanHidden] = useState<MealType[]>([]);
  const [planTimes, setPlanTimes] = useState<MealTimes>({});
  const [planLoading, setPlanLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!userId) return;
    try {
      const { day, items, labels, hiddenMeals, times } = await fetchPlanForDate(userId, todayStr());
      setPlanDay(day);
      setPlanLabels(labels);
      setPlanHidden(day ? hiddenMeals ?? [] : []);
      setPlanTimes(day ? times : {});
      setPlanItems(items.map((i) => ({
        id: i.id,
        name: i.name,
        calories: i.calories,
        protein: i.protein,
        carbs: i.carbs,
        fat: i.fat,
        meal_type: i.meal_type,
        option_group: i.option_group,
      })));
    } catch (error) {
      console.error('Error fetching today plan:', error);
    } finally {
      setPlanLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const hasDietitianPlan = planDay !== null && planItems.length > 0;
  const source: PlanSource = hasDietitianPlan ? 'dietitian' : customFoods.length > 0 ? 'own' : 'none';
  const ownToday = selectTodayGroup(customFoods);

  return {
    plannedFoods: hasDietitianPlan ? planItems : ownToday.foods,
    dayLabel: hasDietitianPlan ? null : ownToday.label,
    note: planDay?.note ?? null,
    mealLabels: hasDietitianPlan ? planLabels : {},
    hiddenMeals: hasDietitianPlan ? planHidden : [],
    /** Diyetisyenin bugünkü plana yazdığı öğün saatleri */
    mealTimes: hasDietitianPlan ? planTimes : {},
    source,
    loading: ownLoading || planLoading,
    refetch,
  };
};
