// Bir öğünün alternatif setleri ("Seçenek 1 veya Seçenek 2"); set numarası olmayan satırlar 1. sete aittir
export const MAX_MEAL_OPTIONS = 3;

type WithOption = { option_group?: number | null };

export const optionOf = (item: WithOption) => item.option_group ?? 1;

// Satırları set numarasına göre sıralı gruplara ayırır
export const splitOptions = <T extends WithOption>(items: T[]): { group: number; items: T[] }[] => {
  const map = new Map<number, T[]>();
  for (const item of items) {
    const group = optionOf(item);
    map.set(group, [...(map.get(group) ?? []), item]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([group, groupItems]) => ({ group, items: groupItems }));
};

// Alternatifli öğünde toplam tek sayı değil aralıktır: en hafif ve en ağır setin kalorisi
export const calorieRange = <T extends WithOption & { calories: number }>(items: T[]): { min: number; max: number } => {
  const totals = splitOptions(items).map((o) => o.items.reduce((s, i) => s + i.calories, 0));
  if (totals.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...totals), max: Math.max(...totals) };
};

export const formatRange = ({ min, max }: { min: number; max: number }) => (min === max ? `${min}` : `${min}–${max}`);
