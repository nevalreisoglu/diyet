import { describe, expect, it } from 'vitest';
import { buildEquivalenceMap, computePlanAdherence, matchPlanRows } from '@/lib/planAdherence';
import { MealType } from '@/types/nutrition';

const plan = [
  { meal_type: 'dinner', name: 'Köfte', option_group: 1 },
  { meal_type: 'dinner', name: 'Salata', option_group: 1 },
  { meal_type: 'lunch', name: 'Balık', option_group: 1 },
];
const logs = (byMeal: Partial<Record<MealType, string[]>>) => (m: MealType) => (byMeal[m] ?? []).map((name) => ({ name }));
const equivalents = buildEquivalenceMap([
  { planned_name_normalized: 'köfte', substitute_name_normalized: 'ızgara tavuk' },
  { planned_name_normalized: 'balık', substitute_name_normalized: 'ızgara tavuk' },
]);

describe('computePlanAdherence', () => {
  it('eşdeğerlik yokken farklı yiyecek uymadı sayılır', () => {
    const result = computePlanAdherence(plan, logs({ dinner: ['Izgara Tavuk', 'salata'] }));
    expect(result).toMatchObject({ planned: 3, done: 1, swapped: 0, pct: 33 });
  });

  it('eşdeğeri yenmişse satır tutulmuş ve değişimle işaretli sayılır', () => {
    const result = computePlanAdherence(plan, logs({ dinner: ['Izgara Tavuk', 'salata'] }), equivalents);
    expect(result).toMatchObject({ planned: 3, done: 2, swapped: 1, pct: 67 });
    expect(result.byMeal.dinner).toMatchObject({ done: 2, swapped: 1, swaps: [{ planned: 'Köfte', substitute: 'Izgara Tavuk' }] });
    expect(result.missedMeals).toEqual(['lunch']);
  });

  it('eşdeğer yalnızca aynı öğündeki kayıtlardan aranır', () => {
    // Tavuk akşam yendi; öğledeki balığın yerine sayılmaz
    const result = computePlanAdherence(plan, logs({ dinner: ['Köfte', 'Salata', 'Izgara Tavuk'] }), equivalents);
    expect(result.byMeal.lunch).toMatchObject({ done: 0, swapped: 0 });
    expect(result.byMeal.dinner).toMatchObject({ done: 2, swapped: 0 });
  });

  it('bir kayıt en fazla bir plan satırının yerine sayılır', () => {
    const both = [
      { meal_type: 'dinner', name: 'Köfte', option_group: 1 },
      { meal_type: 'dinner', name: 'Balık', option_group: 1 },
    ];
    expect(computePlanAdherence(both, logs({ dinner: ['Izgara Tavuk'] }), equivalents)).toMatchObject({ done: 1, swapped: 1 });
    expect(computePlanAdherence(both, logs({ dinner: ['Izgara Tavuk', 'ızgara tavuk'] }), equivalents)).toMatchObject({ done: 2, swapped: 2 });
  });

  it('birebir eşleşme değişimden önce gelir', () => {
    // Kayıtta hem köfte hem tavuk var: köfte birebir tutulur, tavuk liste dışı kalır
    const result = computePlanAdherence([plan[0]], logs({ dinner: ['Izgara Tavuk', 'Köfte'] }), equivalents);
    expect(result).toMatchObject({ done: 1, swapped: 0 });
  });

  it('eşdeğerlik tek yönlüdür', () => {
    const reverse = [{ meal_type: 'dinner', name: 'Izgara Tavuk', option_group: 1 }];
    expect(computePlanAdherence(reverse, logs({ dinner: ['Köfte'] }), equivalents).done).toBe(0);
  });

  it('alternatif setlerde değişimle en çok tutulan set sayılır', () => {
    const options = [
      { meal_type: 'dinner', name: 'Mercimek', option_group: 1 },
      { meal_type: 'dinner', name: 'Köfte', option_group: 2 },
      { meal_type: 'dinner', name: 'Salata', option_group: 2 },
    ];
    const result = computePlanAdherence(options, logs({ dinner: ['Izgara Tavuk', 'Salata'] }), equivalents);
    expect(result.byMeal.dinner).toMatchObject({ option: 2, planned: 2, done: 2, swapped: 1 });
  });
});

describe('matchPlanRows', () => {
  it('her satırın eşleştiği kaydı ve değişim bilgisini verir', () => {
    const rows = matchPlanRows(
      [{ name: 'Köfte' }, { name: 'Salata' }, { name: 'Ayran' }],
      [{ id: 'a', name: 'ızgara tavuk' }, { id: 'b', name: 'SALATA' }, { id: 'c', name: 'Baklava' }],
      equivalents,
    );
    expect(rows.map((r) => [r.planned.name, r.logged?.id ?? null, r.swapped])).toEqual([
      ['Köfte', 'a', true],
      ['Salata', 'b', false],
      ['Ayran', null, false],
    ]);
  });
});

describe('buildEquivalenceMap', () => {
  it('boş ve kendine eşit satırları atar, adları normalize eder', () => {
    const map = buildEquivalenceMap([
      { planned_name_normalized: ' Köfte ', substitute_name_normalized: 'TAVUK' },
      { planned_name_normalized: 'köfte', substitute_name_normalized: 'köfte' },
      { planned_name_normalized: '', substitute_name_normalized: 'x' },
    ]);
    expect([...map.entries()].map(([k, v]) => [k, [...v]])).toEqual([['köfte', ['tavuk']]]);
  });
});
