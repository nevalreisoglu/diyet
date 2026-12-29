import { describe, expect, it } from 'vitest';
import { isEmptyGuide, mergeFoodRules, mergeGuides, mergeNotes, parseFoodRules, rulesOfKind } from '@/lib/foodRules';

describe('parseFoodRules', () => {
  it('geçersiz satırları atar, metinleri kırpar', () => {
    const rules = parseFoodRules([
      { kind: 'forbidden', name: '  Şekerli içecekler ', note: ' Gazlı içecek ' },
      { kind: 'bilinmeyen', name: 'X' },
      { kind: 'free', name: '   ' },
      'metin',
      null,
      { kind: 'free', name: 'Su' },
    ]);
    expect(rules).toEqual([
      { kind: 'forbidden', name: 'Şekerli içecekler', note: 'Gazlı içecek' },
      { kind: 'free', name: 'Su' },
    ]);
  });

  it('dizi olmayan değerde boş liste döner', () => {
    expect(parseFoodRules(null)).toEqual([]);
    expect(parseFoodRules({})).toEqual([]);
  });
});

describe('mergeFoodRules', () => {
  const current = [
    { kind: 'limited' as const, name: 'Beyaz ekmek' },
    { kind: 'forbidden' as const, name: 'Alkol' },
  ];

  it('aynı besinde en kısıtlayıcı listeyi geçerli kılar, büyük küçük harfe bakmaz', () => {
    const merged = mergeFoodRules(current, [
      { kind: 'forbidden', name: 'beyaz  EKMEK', note: 'Glüten içerir' },
      { kind: 'free', name: 'alkol' },
    ]);
    expect(merged).toEqual([
      { kind: 'forbidden', name: 'Beyaz ekmek', note: 'Glüten içerir' },
      { kind: 'forbidden', name: 'Alkol' },
    ]);
  });

  it('yeni besinleri sona ekler, mevcut satırları silmez ve girdiyi değiştirmez', () => {
    const merged = mergeFoodRules(current, [{ kind: 'free', name: 'Su' }]);
    expect(merged.map((r) => r.name)).toEqual(['Beyaz ekmek', 'Alkol', 'Su']);
    expect(current).toHaveLength(2);
    expect(rulesOfKind(merged, 'free')).toEqual([{ kind: 'free', name: 'Su' }]);
  });
});

describe('mergeNotes ve mergeGuides', () => {
  it('notları alt alta ekler, aynı satırı yinelemez', () => {
    expect(mergeNotes('Öğün atlama.\nBol su iç.', 'bol su iç.\nYavaş ye.')).toBe('Öğün atlama.\nBol su iç.\nYavaş ye.');
    expect(mergeNotes('', 'Tek satır')).toBe('Tek satır');
  });

  it('rehberleri birleştirir ve boş rehberi tanır', () => {
    const merged = mergeGuides({ rules: [], note: '' }, { rules: [{ kind: 'free', name: 'Su' }], note: 'Not' });
    expect(merged).toEqual({ rules: [{ kind: 'free', name: 'Su' }], note: 'Not' });
    expect(isEmptyGuide(merged)).toBe(false);
    expect(isEmptyGuide({ rules: [], note: '  ' })).toBe(true);
  });
});
