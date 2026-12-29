import type { TemplateRow } from '@/lib/planTemplates';
import { ClientGuide, FOOD_RULE_KINDS, FoodRule, parseFoodRules } from '@/lib/foodRules';

// Hazır şablonlar: uygulamayla gelen başlangıç planları. İçerik content/starterTemplates içindedir;
// burada yalnızca 7 günlük şablon satırlarına açma ve listeleme yardımcıları bulunur.

export const STARTER_DAY_COUNT = 7;
export const STARTER_MEALS = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner'] as const;
export type StarterMeal = (typeof STARTER_MEALS)[number];

export interface StarterTemplate {
  key: string;
  name: string;
  category: string;
  description: string;
  /** Öğün başına seçenekler; her seçenek "Besin: miktar; Besin: miktar" biçimindedir */
  meals: Record<StarterMeal, string[]>;
  /** Besin listeleri; her satır "Besin | açıklama" biçimindedir (açıklama isteğe bağlı) */
  rules: Record<'forbidden' | 'limited' | 'free', string[]>;
  /** Danışana gösterilecek notlar */
  notes: string[];
}

// Hazır şablonların öğün saatleri; diyetisyen plan ekranında her öğünün saatini değiştirebilir
export const STARTER_MEAL_TIMES: Record<StarterMeal, string> = { breakfast: '08:00', snack1: '10:30', lunch: '13:00', snack2: '16:00', dinner: '19:30' };

// İkindi ve akşam seçenekleri bir gün kaydırılır ki aynı günde hep aynı eşleşmeler oluşmasın
const ROTATION_OFFSET: Record<StarterMeal, number> = { breakfast: 0, snack1: 0, lunch: 0, snack2: 1, dinner: 1 };

export const splitFoods = (option: string) => option.split(';').map((s) => s.trim()).filter(Boolean);

/** Şablonun diyetisyen kütüphanesindeki adı; aynı şablonun ikinci kez eklenmesini önlemek için de kullanılır */
export const starterTemplateName = (starter: StarterTemplate) => `${starter.name} (hazır şablon)`;

/** Bir günün öğünleri ve yiyecekleri (dayOffset: 0 = ilk gün) */
export const starterDayMeals = (starter: StarterTemplate, dayOffset: number): { mealType: StarterMeal; foods: string[] }[] =>
  STARTER_MEALS.flatMap((mealType) => {
    const options = starter.meals[mealType] ?? [];
    if (options.length === 0) return [];
    return [{ mealType, foods: splitFoods(options[(dayOffset + ROTATION_OFFSET[mealType]) % options.length]) }];
  });

// Hazır şablonu 7 günlük şablon satırlarına açar. Besin değerleri boş bırakılır (kalori 0),
// plan düzenleyicideki hesaplama bunları danışanın planına uygulandıktan sonra doldurur.
export const expandStarter = (starter: StarterTemplate): { rows: TemplateRow[]; mealLabels: Record<string, Record<string, unknown>> } => {
  const rows: TemplateRow[] = [];
  const mealLabels: Record<string, Record<string, unknown>> = {};
  for (let day = 0; day < STARTER_DAY_COUNT; day++) {
    let order = 0;
    for (const { mealType, foods } of starterDayMeals(starter, day)) {
      for (const name of foods) {
        rows.push({ day_offset: day, meal_type: mealType, name, calories: 0, protein: null, carbs: null, fat: null, option_group: 1, sort_order: order++ });
      }
    }
    // Hazır şablonlar 5 öğünlüdür; kullanılmayan üçüncü ara öğün kartı gizlenir
    mealLabels[String(day)] = { _hidden: ['snack3'], _times: { ...STARTER_MEAL_TIMES } };
  }
  return { rows, mealLabels };
};

/** Hazır şablonun besin listeleri ve danışan notu: şablonla birlikte saklanır, uygulanınca danışanın rehberine eklenir */
export const starterGuide = (starter: StarterTemplate): ClientGuide => {
  const rules: FoodRule[] = FOOD_RULE_KINDS.flatMap(({ kind }) =>
    (starter.rules?.[kind] ?? []).map((line) => {
      const [name, note] = line.split('|').map((s) => s.trim());
      return { kind, name, ...(note ? { note } : {}) };
    }),
  );
  return { rules: parseFoodRules(rules), note: (starter.notes ?? []).join('\n') };
};

/** Şablonları kategoriye göre, içerik dosyasındaki sırayı koruyarak gruplar */
export const groupStarters = (starters: StarterTemplate[]): { category: string; items: StarterTemplate[] }[] => {
  const groups: { category: string; items: StarterTemplate[] }[] = [];
  for (const s of starters) {
    const group = groups.find((g) => g.category === s.category);
    if (group) group.items.push(s);
    else groups.push({ category: s.category, items: [s] });
  }
  return groups;
};
