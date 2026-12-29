import { ClientPushKind, notifyClient } from '@/lib/pushClient';
import { hasMacros } from '@/lib/macros';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { MAX_MEAL_LABEL_LENGTH, MealLabels, MealTimes, MealType, mealTypeLabels } from '@/types/nutrition';
import { addDays } from '@/lib/dates';
import { TIMES_KEY, TIME_PATTERN, parseTimes } from '@/lib/mealTimes';

export interface PlanItem {
  id: string;
  meal_type: MealType;
  name: string;
  calories: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  sort_order: number;
  option_group: number;
}

export interface PlanDay {
  id: string;
  plan_date: string;
  note: string | null;
  meal_labels: MealLabels;
  /** Diyetisyenin öğünlere verdiği saatler */
  meal_times: MealTimes;
  /** Diyetisyenin bu gün için kaldırdığı öğün kartları; hiç ayarlanmadıysa null */
  hidden_meals: MealType[] | null;
}

export interface NewPlanItem {
  meal_type: MealType;
  name: string;
  calories: number;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  option_group?: number;
}

// 1. set varsayılandır; sütunu yalnızca gerektiğinde gönder ki eski şemada da ekleme çalışsın.
// Toplu eklemede sütun ya tüm satırlarda olmalı ya hiçbirinde: karışık gönderilirse eksik
// satırlara NULL yazılır ve NOT NULL kısıtı isteği 400 ile reddeder.
const optionFields = (groups: (number | null | undefined)[]) => {
  const needed = groups.some((g) => !!g && g > 1);
  return (group: number | null | undefined) => (needed ? { option_group: group && group > 1 ? group : 1 } : {});
};

export const isMissingColumn = (error: { code?: string; message?: string } | null, column: string) =>
  !!error && (error.code === '42703' || error.code === 'PGRST204' || new RegExp(column).test(error.message ?? ''));

// Veritabanından gelen serbest JSON'u bilinen öğünlerle ve kısa metinlerle sınırlar
export const parseLabels = (raw: unknown): MealLabels => {
  const labels: MealLabels = {};
  if (!raw || typeof raw !== 'object') return labels;
  for (const mealType of Object.keys(mealTypeLabels) as MealType[]) {
    const value = (raw as Record<string, unknown>)[mealType];
    if (typeof value === 'string' && value.trim()) labels[mealType] = value.trim().slice(0, MAX_MEAL_LABEL_LENGTH);
  }
  return labels;
};

// Kaldırılan öğünler ayrı sütun gerektirmesin diye meal_labels içinde "_hidden" anahtarında tutulur
const HIDDEN_KEY = '_hidden';
const parseHidden = (raw: unknown): MealType[] | null => {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>)[HIDDEN_KEY] : undefined;
  if (!Array.isArray(value)) return null;
  return (Object.keys(mealTypeLabels) as MealType[]).filter((m) => value.includes(m));
};
const mealSettings = (labels: MealLabels, hidden: MealType[] | null, times: MealTimes = {}) => ({
  ...labels,
  ...(hidden ? { [HIDDEN_KEY]: hidden } : {}),
  ...(Object.keys(times).length > 0 ? { [TIMES_KEY]: times } : {}),
});

const toPlanDay = (row: any): PlanDay => ({ id: row.id, plan_date: row.plan_date, note: row.note ?? null, meal_labels: parseLabels(row.meal_labels), meal_times: parseTimes(row.meal_labels), hidden_meals: parseHidden(row.meal_labels) });

const DAY_COLUMNS = 'id, plan_date, note';

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export const fetchPlanForDate = async (clientId: string, date: string) => {
  const dayQuery = (columns: string) => supabase
    .from('plan_days')
    .select(columns)
    .eq('client_id', clientId)
    .eq('plan_date', date)
    .maybeSingle();
  let labelsSupported = true;
  let { data: dayRow, error }: { data: any; error: any } = await dayQuery(`${DAY_COLUMNS}, meal_labels`);
  // meal_labels sütunu henüz eklenmemiş veritabanında plan yine de açılsın
  if (isMissingColumn(error, 'meal_labels')) {
    labelsSupported = false;
    ({ data: dayRow, error } = await dayQuery(DAY_COLUMNS));
  }
  if (error) throw error;
  if (!dayRow) {
    // Planı olmayan gün, öğün adlarını, saatlerini ve kaldırılan öğünleri bir önceki planlı günden devralır
    let labels: MealLabels = {};
    let hiddenMeals: MealType[] | null = null;
    let times: MealTimes = {};
    if (labelsSupported) {
      const { data: previous } = await supabase
        .from('plan_days')
        .select('meal_labels')
        .eq('client_id', clientId)
        .lt('plan_date', date)
        .order('plan_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      labels = parseLabels(previous?.meal_labels);
      hiddenMeals = parseHidden(previous?.meal_labels);
      times = parseTimes(previous?.meal_labels);
    }
    return { day: null as PlanDay | null, items: [] as PlanItem[], optionsSupported: true, labels, hiddenMeals, times, labelsSupported };
  }
  const day = toPlanDay(dayRow);
  const baseColumns = 'id, meal_type, name, calories, protein, carbs, fat, sort_order';
  const query = (columns: string) => supabase
    .from('plan_items')
    .select(columns)
    .eq('plan_day_id', day.id)
    .order('sort_order')
    .order('created_at');
  let optionsSupported = true;
  let { data: items, error: itemsError } = await query(`${baseColumns}, option_group`);
  // option_group sütunu henüz eklenmemiş veritabanında plan yine de açılsın
  if (isMissingColumn(itemsError, 'option_group')) {
    optionsSupported = false;
    ({ data: items, error: itemsError } = await query(baseColumns));
  }
  if (itemsError) throw itemsError;
  return {
    day,
    labels: day.meal_labels,
    hiddenMeals: day.hidden_meals,
    times: day.meal_times,
    labelsSupported,
    items: (items ?? []).map((i: any) => ({ ...i, protein: num(i.protein), carbs: num(i.carbs), fat: num(i.fat), option_group: i.option_group ?? 1 })) as PlanItem[],
    optionsSupported,
  };
};

/** Besin değerleri henüz hesaplanmamış satır: kalorisi ya da makroları eksik */
export const needsEstimate = (item: Pick<PlanItem, 'calories' | 'protein' | 'carbs' | 'fat'>) => !item.calories || !hasMacros(item);

// Diyetisyen tarafı: bir danışanın belirli gün planını düzenleme
export const usePlanDay = (dietitianId: string | undefined, clientId: string | undefined, date: string) => {
  const [day, setDay] = useState<PlanDay | null>(null);
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optionsSupported, setOptionsSupported] = useState(true);
  const [mealLabels, setMealLabels] = useState<MealLabels>({});
  const [mealTimes, setMealTimes] = useState<MealTimes>({});
  const [hiddenMeals, setHiddenMealsState] = useState<MealType[] | null>(null);
  const [labelsSupported, setLabelsSupported] = useState(true);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!clientId) return;
    try {
      const result = await fetchPlanForDate(clientId, date);
      setDay(result.day);
      setItems(result.items);
      setOptionsSupported(result.optionsSupported);
      setMealLabels(result.labels);
      setMealTimes(result.times);
      setHiddenMealsState(result.hiddenMeals);
      setLabelsSupported(result.labelsSupported);
    } catch (error) {
      console.error('Error fetching plan:', error);
    } finally {
      setLoading(false);
    }
  }, [clientId, date]);

  useEffect(() => {
    setLoading(true);
    refetch();
  }, [refetch]);

  const ensureDay = useCallback(async (targetDate = date): Promise<PlanDay> => {
    if (!dietitianId || !clientId) throw new Error('Oturum gerekli');
    if (targetDate === date && day) return day;
    // Yeni açılan gün, ekranda görünen (devralınan) öğün adları ve kaldırılan öğünlerle başlar
    const inherit = labelsSupported && targetDate === date && (Object.keys(mealLabels).length > 0 || hiddenMeals !== null || Object.keys(mealTimes).length > 0);
    const { data, error }: { data: any; error: any } = await supabase
      .from('plan_days')
      .upsert({ client_id: clientId, dietitian_id: dietitianId, plan_date: targetDate, ...(inherit ? { meal_labels: mealSettings(mealLabels, hiddenMeals, mealTimes) } : {}) }, { onConflict: 'client_id,plan_date' })
      .select(labelsSupported ? `${DAY_COLUMNS}, meal_labels` : DAY_COLUMNS)
      .single();
    if (error) throw error;
    const created = toPlanDay(data);
    if (targetDate === date) setDay(created);
    return created;
  }, [dietitianId, clientId, date, day, labelsSupported, mealLabels, hiddenMeals, mealTimes]);

  // notify verilirse ve işlem false dönmediyse danışana (seyreltilmiş) bildirim gider
  const run = async (label: string, fn: () => Promise<void | false>, notify?: { kind: ClientPushKind; dates: string | string[] }) => {
    setSaving(true);
    try {
      const result = await fn();
      if (notify && result !== false) notifyClient(clientId, notify.kind, notify.dates);
      await refetch();
    } catch (error) {
      console.error(`${label} failed:`, error);
      toast({ title: 'Hata', description: `${label} başarısız oldu.`, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const addItems = (newItems: NewPlanItem[]) => run('Ekleme', async () => {
    if (newItems.length === 0) return false;
    const d = await ensureDay();
    const base = items.length;
    const optionField = optionFields(newItems.map((it) => it.option_group));
    const { error } = await supabase.from('plan_items').insert(
      newItems.map((it, i) => ({
        plan_day_id: d.id,
        client_id: clientId!,
        meal_type: it.meal_type,
        name: it.name,
        calories: it.calories,
        protein: it.protein ?? null,
        carbs: it.carbs ?? null,
        fat: it.fat ?? null,
        sort_order: base + i,
        ...optionField(it.option_group),
      }))
    );
    if (error) throw error;
  }, { kind: 'plan', dates: date });

  const removeItem = (id: string) => run('Silme', async () => {
    const { error } = await supabase.from('plan_items').delete().eq('id', id);
    if (error) throw error;
  }, { kind: 'plan', dates: date });

  // Bir öğünün bu güne ait tüm satırlarını (alternatifler dahil) siler
  const removeMeal = (mealType: MealType) => run('Öğünü kaldırma', async () => {
    if (!day) return false;
    const { error } = await supabase.from('plan_items').delete().eq('plan_day_id', day.id).eq('meal_type', mealType);
    if (error) throw error;
  }, { kind: 'plan', dates: date });

  // Öğün kartına özel ad verir; boş ad varsayılana döner
  const renameMeal = (mealType: MealType, label: string) => run('Öğün adını kaydetme', async () => {
    const d = await ensureDay();
    const next: MealLabels = { ...mealLabels };
    const clean = label.trim().slice(0, MAX_MEAL_LABEL_LENGTH);
    if (clean && clean !== mealTypeLabels[mealType]) next[mealType] = clean;
    else delete next[mealType];
    const { error } = await supabase.from('plan_days').update({ meal_labels: mealSettings(next, hiddenMeals, mealTimes), updated_at: new Date().toISOString() }).eq('id', d.id);
    if (error) throw error;
  });

  // Kaldırılan öğün kartlarını kaydeder; danışan ekranında da bu öğünler gizlenir
  const setHiddenMeals = (next: MealType[]) => run('Öğün kartlarını kaydetme', async () => {
    const d = await ensureDay();
    const { error } = await supabase.from('plan_days').update({ meal_labels: mealSettings(mealLabels, next, mealTimes), updated_at: new Date().toISOString() }).eq('id', d.id);
    if (error) throw error;
  });

  // Öğüne saat verir ya da (time boşsa) saati kaldırır; danışan ekranında öğün kartında görünür
  const setMealTime = (mealType: MealType, time: string | null) => run('Öğün saatini kaydetme', async () => {
    const d = await ensureDay();
    const next: MealTimes = { ...mealTimes };
    if (time && TIME_PATTERN.test(time.slice(0, 5))) next[mealType] = time.slice(0, 5);
    else delete next[mealType];
    const { error } = await supabase.from('plan_days').update({ meal_labels: mealSettings(mealLabels, hiddenMeals, next), updated_at: new Date().toISOString() }).eq('id', d.id);
    if (error) throw error;
  });

  const saveNote = (note: string) => run('Not kaydetme', async () => {
    const d = await ensureDay();
    const { error } = await supabase.from('plan_days').update({ note: note.trim() || null, updated_at: new Date().toISOString() }).eq('id', d.id);
    if (error) throw error;
    // Notu silmek bildirim gerektirmez
    if (!note.trim()) return false;
  }, { kind: 'note', dates: date });

  const clearDay = () => run('Günü temizleme', async () => {
    if (!day) return;
    const { error } = await supabase.from('plan_days').delete().eq('id', day.id);
    if (error) throw error;
  });

  // Bu günün öğelerini hedef günlere kopyalar (hedef günün mevcut öğeleri silinir)
  const copyTo = (targetDates: string[]) => run('Kopyalama', async () => {
    for (const target of targetDates) {
      if (target === date) continue;
      const d = await ensureDay(target);
      const { error: deleteError } = await supabase.from('plan_items').delete().eq('plan_day_id', d.id);
      if (deleteError) throw deleteError;
      if (items.length > 0) {
        const optionField = optionFields(items.map((it) => it.option_group));
        const { error } = await supabase.from('plan_items').insert(
          items.map((it, i) => ({
            plan_day_id: d.id,
            client_id: clientId!,
            meal_type: it.meal_type,
            name: it.name,
            calories: it.calories,
            protein: it.protein,
            carbs: it.carbs,
            fat: it.fat,
            sort_order: i,
            ...optionField(it.option_group),
          }))
        );
        if (error) throw error;
      }
      if (day?.note) {
        await supabase.from('plan_days').update({ note: day.note }).eq('id', d.id);
      }
      if (labelsSupported) {
        const { error } = await supabase.from('plan_days').update({ meal_labels: mealSettings(mealLabels, hiddenMeals, mealTimes) }).eq('id', d.id);
        if (error) throw error;
      }
    }
    toast({ title: 'Kopyalandı', description: `${targetDates.length} güne kopyalandı.` });
  }, { kind: 'plan', dates: targetDates.filter((t) => t !== date) });

  const copyToNextDays = (count: number) => copyTo(Array.from({ length: count }, (_, i) => addDays(date, i + 1)));

  const invokeAssist = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('plan-assist', { body });
    if (error) throw new Error(data?.error || error.message);
    if (!data?.success) throw new Error(data?.error || 'AI yanıt vermedi');
    return data.items as { name: string; mealType: MealType | null; calories: number; protein: number | null; carbs: number | null; fat: number | null }[];
  };

  // Besin değerleri eksik satırları tek AI isteğiyle hesaplar
  const estimateMissing = () => run('Besin değeri hesaplama', async () => {
    const missing = items.filter(needsEstimate);
    if (missing.length === 0) {
      toast({ title: 'Hesaplanacak satır yok', description: 'Tüm satırların besin değerleri girilmiş.' });
      return;
    }
    const results = await invokeAssist({ mode: 'estimate', items: missing.map((i) => ({ name: i.name })) });
    for (let i = 0; i < missing.length; i++) {
      const r = results[i];
      if (!r || !r.calories) continue;
      const { error } = await supabase
        .from('plan_items')
        // Diyetisyenin elle girdiği kalori korunur; yalnızca eksik değerler doldurulur
        .update({ calories: missing[i].calories || r.calories, protein: r.protein ?? 0, carbs: r.carbs ?? 0, fat: r.fat ?? 0 })
        .eq('id', missing[i].id);
      if (error) throw error;
    }
    toast({ title: 'Besin değerleri hesaplandı', description: `${missing.length} satır güncellendi.` });
  });

  const updateNutrition = (id: string, values: { calories: number; protein: number | null; carbs: number | null; fat: number | null }) => run('Güncelleme', async () => {
    const { error } = await supabase.from('plan_items').update(values).eq('id', id);
    if (error) throw error;
  });

  return { day, items, loading, saving, optionsSupported, mealLabels, mealTimes, hiddenMeals, labelsSupported, addItems, removeItem, removeMeal, renameMeal, setHiddenMeals, setMealTime, saveNote, clearDay, copyTo, copyToNextDays, estimateMissing, updateNutrition, refetch };
};
