import { describe, expect, it } from 'vitest';
import { buildCoachMeals } from '@/lib/coachStats';
import { computePlanAdherence } from '@/lib/planAdherence';
import { buildCoachPrompt, dayPhaseOf, resolveSummaryDate } from '../../supabase/functions/daily-coach/prompt.ts';
import type { MealType } from '@/types/nutrition';

const food = (name: string, protein = 10) => ({ name, calories: 100, protein, carbs: 5, fat: 2, plan_item_id: null });

const plan = [
  { name: 'Yumurta', meal_type: 'breakfast', option_group: null },
  { name: 'Izgara tavuk', meal_type: 'lunch', option_group: null },
  { name: 'Salata', meal_type: 'lunch', option_group: null },
  { name: 'Balık', meal_type: 'dinner', option_group: null },
] as any[];

const logs: Partial<Record<MealType, ReturnType<typeof food>[]>> = {
  breakfast: [food('Yumurta')],
  lunch: [food('Mercimek çorbası'), food('Pilav')], // listeden farklı
};
const getMealFoods = (m: MealType) => logs[m] ?? [];
const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner'];

const baseStats = (hour: number) => {
  const adherence = computePlanAdherence(plan, getMealFoods);
  return {
    localDate: '2026-12-16',
    localHour: hour,
    macros: { protein: 30, carbs: 15, fat: 6 },
    macroTargets: { protein: 90, carbs: null, fat: null },
    meals: buildCoachMeals(mealTypes, getMealFoods, adherence, { lunch: 'Öğle' }),
    calories: 300,
    targetCalories: 1500,
    waterMl: 1000,
    targetWaterMl: 2000,
    exerciseMinutes: 0,
    coffee: 1,
    tea: 0,
    mealsLogged: 2,
    adherence: { planned: adherence.planned, done: adherence.done, pct: adherence.pct, missedMeals: [] },
    measurement: null,
  };
};

describe('buildCoachMeals', () => {
  it('listeden farklı yenen öğünü de kayıtlarıyla gönderir', () => {
    const meals = baseStats(22).meals;
    expect(meals).toHaveLength(3);
    expect(meals[1]).toMatchObject({ label: 'Öğle', logged: ['Mercimek çorbası', 'Pilav'], protein: 20, plan: { planned: 2, done: 0 } });
    expect(meals[2]).toMatchObject({ label: 'Akşam Yemeği', logged: [], plan: { planned: 1, done: 0 } });
  });
});

describe('buildCoachPrompt', () => {
  it('kaydı olan öğünü yenmiş, kaydı olmayanı kayıtsız olarak yazar', () => {
    const prompt = buildCoachPrompt(baseStats(22), 22);
    expect(prompt).toContain('- Öğle: YEDİ, 2 kayıt (Mercimek çorbası, Pilav)');
    expect(prompt).toContain('listedeki 2 satırdan farklı şeyler yedi');
    expect(prompt).toContain('- Akşam Yemeği: KAYIT YOK (listede 1 satır var)');
    expect(prompt).toContain('- Kahvaltı: YEDİ, 1 kayıt (Yumurta)');
    expect(prompt).not.toContain('dokunulmayan');
    expect(prompt).toContain('protein 30 / 90 g');
  });

  it('gece saatlerini sabah saymaz', () => {
    expect(dayPhaseOf(1)).toBe('gece');
    expect(dayPhaseOf(8)).toBe('sabah');
    expect(dayPhaseOf(23)).toBe('gece geç saat');
    expect(buildCoachPrompt(baseStats(23), 23)).toContain('Gün bitmek üzere ya da bitti');
    expect(buildCoachPrompt(baseStats(1), 1)).toContain('yeni gün daha yeni başladı');
  });

  it('öğün dökümü göndermeyen eski istemciyle de çalışır', () => {
    const { meals, macros, macroTargets, ...old } = baseStats(13);
    const prompt = buildCoachPrompt(old, 13);
    expect(prompt).toContain('Kayıt girilen öğün sayısı: 2');
    expect(prompt).not.toContain('Öğün öğün');
  });
});

describe('resolveSummaryDate', () => {
  const now = new Date('2026-12-15T22:30:00Z'); // Türkiye'de 16 Aralık 01:30
  it('kullanıcının yerel gününü kullanır', () => {
    expect(resolveSummaryDate('2026-12-16', now)).toBe('2026-12-16');
  });
  it('geçersiz ya da uzak tarihte sunucu gününe döner', () => {
    expect(resolveSummaryDate('2026-11-01', now)).toBe('2026-12-15');
    expect(resolveSummaryDate(undefined, now)).toBe('2026-12-15');
  });
});
