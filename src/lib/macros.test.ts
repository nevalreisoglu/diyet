import { describe, expect, it } from 'vitest';
import { caloriesFromMacros, formatMacroRange, formatMacros, hasMacros, macroRange, parseGrams, sumMacros } from './macros';

describe('macros', () => {
  it('makroları toplar ve değeri olmayan satırları sayar', () => {
    const total = sumMacros([
      { protein: 10, carbs: 20, fat: 5 },
      { protein: 2.5, carbs: null, fat: 1 },
      { protein: null, carbs: null, fat: null },
      {},
    ]);
    expect(total).toEqual({ protein: 12.5, carbs: 20, fat: 6, missing: 2 });
  });

  it('sıfır gram geçerli bir değerdir', () => {
    expect(hasMacros({ protein: 0, carbs: null, fat: null })).toBe(true);
    expect(hasMacros({})).toBe(false);
  });

  it('kısa biçimde yazar', () => {
    expect(formatMacros({ protein: 24.6, carbs: 40, fat: null })).toBe('P 25 · K 40 · Y 0 g');
  });

  it('alternatif setlerde aralık verir', () => {
    const range = macroRange([
      { protein: 20, carbs: 30, fat: 10, option_group: 1 },
      { protein: 35, carbs: 30, fat: 5, option_group: 2 },
    ]);
    expect(range.protein).toEqual({ min: 20, max: 35 });
    expect(formatMacroRange(range)).toBe('P 20–35 · K 30 · Y 5–10 g');
  });

  it('makrolardan kalori hesaplar', () => {
    expect(caloriesFromMacros({ protein: 10, carbs: 20, fat: 5 })).toBe(165);
  });

  it('gram alanını okur', () => {
    expect(parseGrams('12,5')).toBe(12.5);
    expect(parseGrams('')).toBeNull();
    expect(parseGrams('-3')).toBeNull();
    expect(parseGrams('abc')).toBeNull();
  });
});
