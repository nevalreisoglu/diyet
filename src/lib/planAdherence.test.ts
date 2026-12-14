import { describe, expect, it } from 'vitest';
import { buildEquivalenceMap, computePlanAdherence, matchMealOptions, matchPlanRows } from '@/lib/planAdherence';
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

describe('matchMealOptions', () => {
  const options = [
    { group: 1, items: [{ id: 'a1', name: 'Simit' }] },
    { group: 2, items: [{ id: 'b1', name: 'Lavaş' }, { id: 'b2', name: '1 yumurta' }, { id: 'b3', name: 'Lor' }] },
    { group: 3, items: [{ id: 'c1', name: '1 yumurta' }, { id: 'c2', name: '100 gr lor' }] },
  ];
  const ticks = (result: ReturnType<typeof matchMealOptions>) =>
    result.flatMap((o) => o.rows.filter((r) => r.logged).map((r) => (r.planned as { id: string }).id));

  it('listeden işaretlenen kayıt yalnızca kendi satırını işaretler', () => {
    const logs = [{ name: 'Lavaş', plan_item_id: 'b1' }, { name: '1 yumurta', plan_item_id: 'b2' }];
    expect(ticks(matchMealOptions(options, logs))).toEqual(['b1', 'b2']);
  });

  it('başka seçenekteki aynı adlı satır işaretlenirse o satır işaretli görünür', () => {
    const logs = [{ name: 'Lavaş', plan_item_id: 'b1' }, { name: '1 yumurta', plan_item_id: 'c1' }];
    expect(ticks(matchMealOptions(options, logs))).toEqual(['b1', 'c1']);
  });

  it('aynı yiyecek iki seçenekte ayrı ayrı işaretlenebilir', () => {
    const logs = [{ name: '1 yumurta', plan_item_id: 'b2' }, { name: '1 yumurta', plan_item_id: 'c1' }];
    expect(ticks(matchMealOptions(options, logs))).toEqual(['b2', 'c1']);
  });

  it('elle eklenen kayıt tek satıra, en çok tutulan seçeneğe sayılır', () => {
    const logs = [{ name: '100 gr lor', plan_item_id: 'c2' }, { name: '1 Yumurta' }];
    expect(ticks(matchMealOptions(options, logs))).toEqual(['c1', 'c2']);
  });

  it('etiketsiz eski kayıtlar iki seçenekte birden işaretli görünmez', () => {
    const logs = [{ name: 'Lavaş' }, { name: '1 yumurta' }, { name: 'Lor' }];
    expect(ticks(matchMealOptions(options, logs))).toEqual(['b1', 'b2', 'b3']);
  });

  it('plan satırı silinmişse kayıt ada göre eşleşir', () => {
    expect(ticks(matchMealOptions(options, [{ name: 'Simit', plan_item_id: 'silinmis' }]))).toEqual(['a1']);
  });
});
