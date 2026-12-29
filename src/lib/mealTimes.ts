import { MealTimes, MealType, mealTypeLabels } from '@/types/nutrition';

// Diyetisyenin öğünlere verdiği saatler ayrı sütun gerektirmesin diye plan_days.meal_labels içinde
// "_times" anahtarında tutulur: { "breakfast": "08:00" }. Şablonlar meal_labels ile birlikte saatleri de taşır.
export const TIMES_KEY = '_times';
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const parseTimes = (raw: unknown): MealTimes => {
  const times: MealTimes = {};
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>)[TIMES_KEY] : undefined;
  if (!value || typeof value !== 'object') return times;
  for (const mealType of Object.keys(mealTypeLabels) as MealType[]) {
    const time = (value as Record<string, unknown>)[mealType];
    // "08:00:00" gibi saniyeli değerler de kabul edilir
    if (typeof time === 'string' && TIME_PATTERN.test(time.slice(0, 5))) times[mealType] = time.slice(0, 5);
  }
  return times;
};
