import { todayStr } from '@/lib/dates';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MealType, FoodItem } from '@/types/nutrition';
import { useToast } from '@/hooks/use-toast';
import { insertWithPlanItemId, selectWithPlanItemId } from '@/lib/foodItems';

interface MealWithFoods {
  id: string;
  meal_type: MealType;
  foods: FoodItem[];
}

export interface NewFood {
  name: string;
  calories: number;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  /** Listeden işaretlenen satırın kimliği; elle eklenen yiyecekte verilmez */
  plan_item_id?: string | null;
}

export const useNutritionData = (userId: string | undefined) => {
  const [meals, setMeals] = useState<MealWithFoods[]>([]);
  const [targetCalories, setTargetCalories] = useState(1500);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const today = todayStr();

  const fetchMeals = useCallback(async () => {
    if (!userId) return;

    try {
      const { data: mealsData, error: mealsError } = await selectWithPlanItemId((columns) => supabase
        .from('meals')
        .select(`id, meal_type, food_items(${columns})`)
        .eq('user_id', userId)
        .eq('meal_date', today));

      if (mealsError) throw mealsError;

      const formattedMeals: MealWithFoods[] = (mealsData || []).map((meal: any) => ({
        id: meal.id,
        meal_type: meal.meal_type as MealType,
        foods: (meal.food_items || []).map((food: any) => ({
          id: food.id,
          name: food.name,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          plan_item_id: food.plan_item_id ?? null,
        })),
      }));

      setMeals(formattedMeals);
    } catch (error) {
      console.error('Error fetching meals:', error);
    } finally {
      setLoading(false);
    }
  }, [userId, today]);

  const fetchProfile = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('target_calories')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (data?.target_calories) {
        setTargetCalories(data.target_calories);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }, [userId]);

  useEffect(() => {
    fetchMeals();
    fetchProfile();
  }, [fetchMeals, fetchProfile]);

  const addFoods = useCallback(
    async (mealType: MealType, foods: NewFood[]) => {
      if (!userId || foods.length === 0) return;

      try {
        let mealId: string;
        const existingMeal = meals.find((m) => m.meal_type === mealType);

        if (existingMeal) {
          mealId = existingMeal.id;
        } else {
          const { data: newMeal, error: mealError } = await supabase
            .from('meals')
            .insert({
              user_id: userId,
              meal_type: mealType,
              meal_date: today,
            })
            .select('id')
            .single();

          if (mealError) throw mealError;
          mealId = newMeal.id;
        }

        const { error: foodError } = await insertWithPlanItemId(
          (rows) => supabase.from('food_items').insert(rows as any),
          foods.map((food) => ({
            meal_id: mealId,
            name: food.name,
            calories: food.calories,
            protein: food.protein ?? null,
            carbs: food.carbs ?? null,
            fat: food.fat ?? null,
            plan_item_id: food.plan_item_id ?? null,
          }))
        );

        if (foodError) throw foodError;

        toast({
          title: 'Eklendi',
          description: foods.length === 1 ? `${foods[0].name} eklendi.` : `${foods.length} yiyecek eklendi.`,
        });

        fetchMeals();
      } catch (error) {
        console.error('Error adding food:', error);
        toast({
          title: 'Hata',
          description: 'Yiyecek eklenirken bir hata oluştu.',
          variant: 'destructive',
        });
      }
    },
    [userId, meals, today, toast, fetchMeals]
  );

  const addFood = useCallback(
    (mealType: MealType, food: NewFood) => addFoods(mealType, [food]),
    [addFoods]
  );

  const removeFood = useCallback(
    async (mealType: MealType, foodId: string) => {
      try {
        const { error } = await supabase
          .from('food_items')
          .delete()
          .eq('id', foodId);

        if (error) throw error;

        toast({
          title: 'Silindi',
          description: 'Yiyecek silindi.',
        });

        fetchMeals();
      } catch (error) {
        console.error('Error removing food:', error);
        toast({
          title: 'Hata',
          description: 'Yiyecek silinirken bir hata oluştu.',
          variant: 'destructive',
        });
      }
    },
    [toast, fetchMeals]
  );

  const getTotalCalories = useCallback(() => {
    return meals.reduce(
      (total, meal) =>
        total + meal.foods.reduce((mealTotal, food) => mealTotal + food.calories, 0),
      0
    );
  }, [meals]);

  const getMealCalories = useCallback(
    (mealType: MealType) => {
      const meal = meals.find((m) => m.meal_type === mealType);
      if (!meal) return 0;
      return meal.foods.reduce((total, food) => total + food.calories, 0);
    },
    [meals]
  );

  const getMealFoods = useCallback(
    (mealType: MealType) => {
      const meal = meals.find((m) => m.meal_type === mealType);
      return meal?.foods || [];
    },
    [meals]
  );

  return {
    meals,
    targetCalories,
    loading,
    addFood,
    addFoods,
    removeFood,
    getTotalCalories,
    getMealCalories,
    getMealFoods,
  };
};
