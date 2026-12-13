import { splitOptions } from '@/lib/planOptions';

export const round1 = (n: number) => Math.round(n * 10) / 10;

export type MacroKey = 'protein' | 'carbs' | 'fat';
export type Macros = Record<MacroKey, number>;
export type MacroTargets = Record<MacroKey, number | null>;
export type WithMacros = Partial<Record<MacroKey, number | null>>;

// Uygulamanın her yerinde aynı sıra, ad ve renk kullanılır
export const MACROS: { key: MacroKey; label: string; short: string; color: string }[] = [
  { key: 'protein', label: 'Protein', short: 'P', color: 'hsl(var(--primary))' },
  { key: 'carbs', label: 'Karbonhidrat', short: 'K', color: '#f59e0b' },
  { key: 'fat', label: 'Yağ', short: 'Y', color: '#38bdf8' },
];

export const EMPTY_TARGETS: MacroTargets = { protein: null, carbs: null, fat: null };

const toNumber = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Satırda en az bir makro değeri var mı (yalnızca kalorisi girilmiş eski kayıtlar için false) */
export const hasMacros = (item: WithMacros) => MACROS.some((m) => toNumber(item[m.key]) !== null);

/** Toplam makrolar; `missing` makro değeri hiç olmayan satır sayısıdır */
export const sumMacros = (items: WithMacros[]): Macros & { missing: number } => {
  const total = { protein: 0, carbs: 0, fat: 0, missing: 0 };
  for (const item of items) {
    if (!hasMacros(item)) total.missing += 1;
    for (const m of MACROS) total[m.key] += toNumber(item[m.key]) ?? 0;
  }
  return total;
};

/** "P 25 · K 40 · Y 12 g" */
export const formatMacros = (m: WithMacros) =>
  `${MACROS.map((x) => `${x.short} ${Math.round(toNumber(m[x.key]) ?? 0)}`).join(' · ')} g`;

export type MacroRange = Record<MacroKey, { min: number; max: number }>;

// Alternatifli öğünde toplam tek sayı değil aralıktır: her makro için en düşük ve en yüksek set
export const macroRange = <T extends WithMacros & { option_group?: number | null }>(items: T[]): MacroRange => {
  const totals = splitOptions(items).map((o) => sumMacros(o.items));
  const range = {} as MacroRange;
  for (const m of MACROS) {
    const values = totals.map((t) => t[m.key]);
    range[m.key] = values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 0 };
  }
  return range;
};

export const addRanges = (a: MacroRange, b: MacroRange): MacroRange => {
  const out = {} as MacroRange;
  for (const m of MACROS) out[m.key] = { min: a[m.key].min + b[m.key].min, max: a[m.key].max + b[m.key].max };
  return out;
};

export const EMPTY_RANGE: MacroRange = { protein: { min: 0, max: 0 }, carbs: { min: 0, max: 0 }, fat: { min: 0, max: 0 } };

/** "P 60–75 · K 120 · Y 40 g" */
export const formatMacroRange = (r: MacroRange) =>
  `${MACROS.map((x) => {
    const min = Math.round(r[x.key].min);
    const max = Math.round(r[x.key].max);
    return `${x.short} ${min === max ? min : `${min}–${max}`}`;
  }).join(' · ')} g`;

/** Makrolardan kalori: 4 kcal/g protein ve karbonhidrat, 9 kcal/g yağ */
export const caloriesFromMacros = (m: WithMacros) =>
  Math.round((toNumber(m.protein) ?? 0) * 4 + (toNumber(m.carbs) ?? 0) * 4 + (toNumber(m.fat) ?? 0) * 9);

/** Form alanındaki metni grama çevirir; boş ya da geçersizse null */
export const parseGrams = (text: string): number | null => {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 ? round1(n) : null;
};
