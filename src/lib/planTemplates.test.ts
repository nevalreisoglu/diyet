import { describe, expect, it } from 'vitest';
import { buildTemplate, countOverwrites, overwriteWarning, placeTemplate, templateDates } from '@/lib/planTemplates';

const item = (meal_type: string, name: string, extra: Record<string, unknown> = {}) => ({ meal_type, name, calories: 100, ...extra });

describe('buildTemplate', () => {
  const days = [
    {
      plan_date: '2026-12-01',
      meal_labels: { snack1: 'Kuşluk', _hidden: ['snack3'] },
      items: [
        item('dinner', 'Köfte', { option_group: 2, sort_order: 2, protein: '20.5' }),
        item('breakfast', 'Yumurta', { sort_order: 0 }),
        item('dinner', 'Balık', { option_group: 1, sort_order: 1 }),
      ],
    },
    { plan_date: '2026-12-02', meal_labels: {}, items: [] },
    { plan_date: '2026-12-03', items: [item('lunch', 'Çorba')] },
    { plan_date: '2026-12-20', items: [item('lunch', 'Aralık dışı')] },
  ];
  const { rows, mealLabels } = buildTemplate('2026-12-01', 7, days);

  it('günleri başlangıca göre sıralar, alternatif setleri ve makroları korur', () => {
    expect(rows.map((r) => [r.day_offset, r.sort_order, r.name, r.option_group])).toEqual([
      [0, 0, 'Yumurta', 1],
      [0, 1, 'Balık', 1],
      [0, 2, 'Köfte', 2],
      [2, 0, 'Çorba', 1],
    ]);
    expect(rows[2].protein).toBe(20.5);
    expect(rows[0].protein).toBeNull();
  });

  it('öğün adlarını ve kaldırılan öğünleri gün sırasına göre saklar', () => {
    expect(mealLabels).toEqual({ '0': { snack1: 'Kuşluk', _hidden: ['snack3'] } });
  });

  it('aralık dışındaki günleri almaz', () => {
    expect(rows.some((r) => r.name === 'Aralık dışı')).toBe(false);
    expect(buildTemplate('2026-12-01', 1, days).rows).toHaveLength(3);
  });
});

describe('placeTemplate', () => {
  it('şablonu yeni başlangıç tarihine yerleştirir, boş günleri atlar', () => {
    const { rows, mealLabels } = buildTemplate('2026-12-01', 7, [
      { plan_date: '2026-12-01', meal_labels: { snack1: 'Kuşluk' }, items: [item('breakfast', 'Yumurta'), item('dinner', 'Köfte', { option_group: 2 })] },
      { plan_date: '2026-12-03', items: [item('lunch', 'Çorba')] },
    ]);
    const placed = placeTemplate('2027-01-10', rows, mealLabels);
    expect(placed.map((d) => [d.date, d.rows.map((r) => r.name), d.mealLabels])).toEqual([
      ['2027-01-10', ['Yumurta', 'Köfte'], { snack1: 'Kuşluk' }],
      ['2027-01-12', ['Çorba'], null],
    ]);
    expect(placed[0].rows[1].option_group).toBe(2);
  });

  it('bozuk öğün adı verisini yok sayar', () => {
    const placed = placeTemplate('2027-01-10', [{ day_offset: 0, meal_type: 'lunch', name: 'x', calories: 0, protein: null, carbs: null, fat: null, option_group: 1, sort_order: 0 }], 'bozuk');
    expect(placed[0].mealLabels).toBeNull();
  });
});

describe('üzerine yazma uyarısı', () => {
  it('hedef günleri üretir ve dolu olanları sayar', () => {
    const targets = templateDates('2026-12-30', 4);
    expect(targets).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(countOverwrites(targets, ['2026-12-31', '2027-01-02', '2027-02-01'])).toBe(2);
  });

  it('dolu gün yoksa onay istemez', () => {
    expect(overwriteWarning(7, 0)).toBeNull();
  });

  it('kaç günün üzerine yazılacağını söyler', () => {
    expect(overwriteWarning(7, 3)).toBe('Hedef 7 günün 3 gününde zaten plan var. Devam ederseniz bu 3 günün mevcut plan satırları silinip üzerine yazılır. Devam edilsin mi?');
    expect(overwriteWarning(1, 1)).toBe('Hedef günde zaten plan var. Devam ederseniz o günün mevcut plan satırları silinip üzerine yazılır. Devam edilsin mi?');
  });
});
