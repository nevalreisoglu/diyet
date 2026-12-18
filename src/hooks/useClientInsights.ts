import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { isMissingColumn, parseLabels } from '@/hooks/usePlanDay';
import type { CustomFood } from '@/hooks/useCustomFoods';
import { computeClientInsights, ClientInsightsResult, InsightDay, InsightInput, InsightLogRow, InsightPlanRow, INSIGHT_WINDOW_DAYS, TREND_LOOKBACK_DAYS } from '@/lib/clientInsights';
import { selectTodayGroup } from '@/lib/dayPlan';
import { buildEquivalenceMap } from '@/lib/planAdherence';
import { equivalentsFor, fetchFoodEquivalents } from '@/hooks/useFoodEquivalents';
import { addDays, todayStr } from '@/lib/dates';
import { MealLabels, MealType, mealTypeLabels } from '@/types/nutrition';
import { selectWithPlanItemId } from '@/lib/foodItems';

interface PlanDayRow {
  plan_date: string;
  meal_labels?: unknown;
  plan_items: { id?: string; meal_type: string; name: string; option_group?: number | null }[] | null;
}

interface MealRow {
  meal_date: string;
  meal_type: string;
  food_items: { name: string; created_at: string | null; plan_item_id?: string | null }[] | null;
}

const isMealType = (value: string | null): value is MealType => !!value && value in mealTypeLabels;

const PAGE_SIZE = 1000;
type PageResult = { data: unknown; error: { code?: string; message?: string } | null };

// Sunucu tek yanıtta en çok 1000 satır döndürür; uzun dönemlerde (tüm kayıtlar) kalan sayfalar da okunur
const fetchAllPages = async (page: (from: number, to: number) => PromiseLike<PageResult>): Promise<PageResult> => {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) return { data: null, error };
    const batch = (data ?? []) as unknown[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return { data: rows, error: null };
  }
};

// Dönemin tamamı toplu sorgularla çekilir; gün başına sorgu atılmaz.
// Hesabın girdisi: today'den geriye windowDays günün planı ve kayıtları.
// historyDays daha uzunsa o kadar gün okunur (eğilim önceki haftaya da bakar); hesap yine windowDays üzerinden yapılır.
export const fetchInsightInput = async (clientId: string, today = todayStr(), windowDays = INSIGHT_WINDOW_DAYS, historyDays = windowDays): Promise<InsightInput> => {
  const fetchDays = Math.max(windowDays, historyDays);
  const start = addDays(today, -fetchDays);
  const planQuery = (columns: string) => fetchAllPages((from, to) => supabase
    .from('plan_days')
    .select(columns)
    .eq('client_id', clientId)
    .gte('plan_date', start)
    .lte('plan_date', today)
    .order('plan_date')
    .range(from, to));

  const [planFull, meals, ownFoods, water, exercise, equivalentRows] = await Promise.all([
    planQuery('plan_date, meal_labels, plan_items(id, meal_type, name, option_group)'),
    selectWithPlanItemId((columns) => fetchAllPages((from, to) => supabase
      .from('meals')
      .select(`meal_date, meal_type, food_items(${columns})`)
      .eq('user_id', clientId)
      .gte('meal_date', start)
      .lte('meal_date', today)
      .order('meal_date')
      .order('id')
      .range(from, to)), 'name, created_at'),
    supabase.from('custom_foods').select('*').eq('user_id', clientId),
    fetchAllPages((from, to) => supabase.from('water_intake').select('intake_date').eq('user_id', clientId).gte('intake_date', start).lte('intake_date', today).order('intake_date').order('id').range(from, to)),
    fetchAllPages((from, to) => supabase.from('exercise_log').select('exercise_date').eq('user_id', clientId).gte('exercise_date', start).lte('exercise_date', today).order('exercise_date').order('id').range(from, to)),
    fetchFoodEquivalents(),
  ]);

  // meal_labels ya da option_group sütunu henüz eklenmemiş veritabanında da çalışsın
  let plans: { data: unknown; error: { code?: string; message?: string } | null } = planFull;
  if (isMissingColumn(plans.error, 'meal_labels|option_group')) {
    plans = await planQuery('plan_date, plan_items(meal_type, name)');
  }
  if (plans.error) throw plans.error;
  if (meals.error) throw meals.error;

  const planRows = (plans.data ?? []) as PlanDayRow[];
  const planByDate = new Map<string, InsightPlanRow[]>();
  let mealLabels: MealLabels = {};
  for (const row of planRows) {
    planByDate.set(row.plan_date, (row.plan_items ?? []).map((i) => ({ id: i.id, meal_type: i.meal_type, name: i.name, option_group: i.option_group ?? 1 })));
    // Sorgu tarihe göre sıralı: en güncel planlı günün öğün adları kalır
    const labels = parseLabels(row.meal_labels);
    if (Object.keys(labels).length > 0) mealLabels = labels;
  }

  const logsByDate = new Map<string, InsightLogRow[]>();
  for (const meal of (meals.data ?? []) as unknown as MealRow[]) {
    if (!isMealType(meal.meal_type)) continue;
    const mealType = meal.meal_type;
    const rows = (meal.food_items ?? []).map((f) => ({ meal_type: mealType, name: f.name, created_at: f.created_at, plan_item_id: f.plan_item_id ?? null }));
    logsByDate.set(meal.meal_date, [...(logsByDate.get(meal.meal_date) ?? []), ...rows]);
  }

  const otherLogDates = new Set<string>([
    ...((water.data ?? []) as { intake_date: string }[]).map((w) => w.intake_date),
    ...((exercise.data ?? []) as { exercise_date: string }[]).map((e) => e.exercise_date),
  ]);

  const own = (ownFoods.data ?? []) as CustomFood[];
  const days: InsightDay[] = [];
  for (let i = fetchDays; i >= 0; i--) {
    const date = addDays(today, -i);
    const dietitianPlan = planByDate.get(date) ?? [];
    // Diyetisyen planı olmayan günde danışanın kendi listesi geçerlidir (danışan ekranıyla aynı kural)
    const plan = dietitianPlan.length > 0
      ? dietitianPlan
      : own.length > 0
        ? selectTodayGroup(own, new Date(`${date}T12:00:00`)).foods.map((f) => ({ id: f.id, meal_type: f.meal_type, name: f.name, option_group: 1 }))
        : [];
    days.push({ date, plan, logs: logsByDate.get(date) ?? [], hasOtherLog: otherLogDates.has(date) });
  }

  return { today, days, mealLabels, windowDays, equivalents: buildEquivalenceMap(equivalentsFor(equivalentRows, clientId)) };
};

export const fetchClientInsights = async (clientId: string, today = todayStr()): Promise<{ result: ClientInsightsResult; mealLabels: MealLabels }> => {
  const input = await fetchInsightInput(clientId, today, INSIGHT_WINDOW_DAYS, TREND_LOOKBACK_DAYS);
  return { result: computeClientInsights(input), mealLabels: input.mealLabels ?? {} };
};

export const useClientInsights = (clientId: string | undefined) => {
  const [result, setResult] = useState<ClientInsightsResult | null>(null);
  const [mealLabels, setMealLabels] = useState<MealLabels>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    setError(false);
    try {
      const fetched = await fetchClientInsights(clientId);
      setResult(fetched.result);
      setMealLabels(fetched.mealLabels);
    } catch (e) {
      console.error('Client insights error:', e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { result, mealLabels, loading, error, refetch };
};
