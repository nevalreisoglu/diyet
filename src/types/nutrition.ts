export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack1' | 'snack2' | 'snack3';

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  /** Listeden işaretlenerek eklendiyse plan satırının kimliği; elle eklenenlerde boş */
  plan_item_id?: string | null;
}

export interface MealEntry {
  id: string;
  mealType: MealType;
  foods: FoodItem[];
  timestamp: Date;
}

export interface DailyLog {
  date: string;
  meals: MealEntry[];
  totalCalories: number;
  targetCalories: number;
}

export const mealTypeLabels: Record<MealType, string> = {
  breakfast: 'Kahvaltı',
  lunch: 'Öğle Yemeği',
  dinner: 'Akşam Yemeği',
  snack1: 'Ara Öğün 1',
  snack2: 'Ara Öğün 2',
  snack3: 'Ara Öğün 3',
};

// Diyetisyenin öğün kartlarına verdiği özel adlar
export type MealLabels = Partial<Record<MealType, string>>;
export const MAX_MEAL_LABEL_LENGTH = 30;

export const mealLabel = (mealType: MealType, labels?: MealLabels | null) =>
  labels?.[mealType]?.trim() || mealTypeLabels[mealType];

export const mealTypeIcons: Record<MealType, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack1: '🍎',
  snack2: '🥜',
  snack3: '🍌',
};
