import { describe, expect, it } from 'vitest';
import { STARTER_TEMPLATES } from '@/content/starterTemplates';
import { MAX_TEMPLATE_NAME, placeTemplate } from '@/lib/planTemplates';
import { STARTER_DAY_COUNT, STARTER_MEALS, STARTER_MEAL_TIMES, expandStarter, groupStarters, splitFoods, starterDayMeals, starterGuide, starterTemplateName } from '@/lib/starterTemplates';
import { MAX_GUIDE_NOTE } from '@/lib/foodRules';
import { parseTimes } from '@/lib/mealTimes';
import { withPlanTimes } from '@/types/nutrition';

describe('hazır şablon içeriği', () => {
  it('dokuz şablonun anahtarı ve adı benzersizdir, adlar şablon adı sınırına sığar', () => {
    expect(STARTER_TEMPLATES).toHaveLength(9);
    expect(new Set(STARTER_TEMPLATES.map((s) => s.key)).size).toBe(9);
    const names = STARTER_TEMPLATES.map(starterTemplateName);
    expect(new Set(names).size).toBe(9);
    for (const name of names) expect(name.length).toBeLessThanOrEqual(MAX_TEMPLATE_NAME);
  });

  it('her şablonda beş öğünün de en az iki seçeneği ve her seçenekte yiyecek vardır', () => {
    for (const s of STARTER_TEMPLATES) {
      for (const meal of STARTER_MEALS) {
        expect(s.meals[meal].length, `${s.key}/${meal}`).toBeGreaterThanOrEqual(2);
        for (const option of s.meals[meal]) expect(splitFoods(option).length, `${s.key}/${meal}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('expandStarter', () => {
  const starter = STARTER_TEMPLATES[0];
  const { rows, mealLabels } = expandStarter(starter);

  it('yedi günün her birine beş öğün ve öğün saatlerini yazar, üçüncü ara öğünü gizler', () => {
    for (let day = 0; day < STARTER_DAY_COUNT; day++) {
      const meals = new Set(rows.filter((r) => r.day_offset === day).map((r) => r.meal_type));
      expect([...meals].sort()).toEqual([...STARTER_MEALS].sort());
      expect(mealLabels[String(day)]).toEqual({ _hidden: ['snack3'], _times: STARTER_MEAL_TIMES });
    }
  });

  it('besin değerlerini boş bırakır ve gün içinde sırayı korur', () => {
    expect(rows.every((r) => r.calories === 0 && r.protein === null && r.option_group === 1)).toBe(true);
    const firstDay = rows.filter((r) => r.day_offset === 0);
    expect(firstDay.map((r) => r.sort_order)).toEqual(firstDay.map((_, i) => i));
    expect(firstDay[0].name).toBe(splitFoods(starter.meals.breakfast[0])[0]);
  });

  it('seçenekleri günlere dönüşümlü dağıtır', () => {
    const breakfasts = starter.meals.breakfast;
    expect(starterDayMeals(starter, 0)[0].foods).toEqual(splitFoods(breakfasts[0]));
    expect(starterDayMeals(starter, breakfasts.length)[0].foods).toEqual(splitFoods(breakfasts[0]));
    expect(starterDayMeals(starter, 1)[0].foods).toEqual(splitFoods(breakfasts[1]));
  });

  it('mevcut şablon yerleştirmesiyle yedi güne yazılır', () => {
    const days = placeTemplate('2026-12-28', rows, mealLabels);
    expect(days.map((d) => d.date)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(days.every((d) => d.rows.length > 0)).toBe(true);
  });
});

describe('öğün saatleri', () => {
  it('hazır şablon saatleri plan gününün ayarlarından okunur, geçersiz saatler atılır', () => {
    const { mealLabels } = expandStarter(STARTER_TEMPLATES[0]);
    expect(parseTimes(mealLabels['0'])).toEqual(STARTER_MEAL_TIMES);
    expect(parseTimes({ _times: { breakfast: '08:15:00', lunch: '25:00', dinner: 'akşam', bilinmeyen: '09:00' } })).toEqual({ breakfast: '08:15' });
    expect(parseTimes({ snack1: 'Kuşluk' })).toEqual({});
    expect(parseTimes(null)).toEqual({});
  });

  it('danışanın kendi saati önceliklidir, yoksa plandaki saat kullanılır', () => {
    const own = { breakfast: '07:00', lunch: null, dinner: null, snack1: null, snack2: null, snack3: null };
    expect(withPlanTimes(own, { breakfast: '08:00', lunch: '13:00' })).toEqual({ ...own, lunch: '13:00' });
  });
});

describe('starterGuide', () => {
  it('her şablonun notu ve serbest listesi vardır; açıklamalar besin adından ayrılır', () => {
    for (const s of STARTER_TEMPLATES) {
      const guide = starterGuide(s);
      expect(guide.note.length, s.key).toBeGreaterThan(0);
      expect(guide.note.length, s.key).toBeLessThanOrEqual(MAX_GUIDE_NOTE);
      expect(guide.rules.some((r) => r.kind === 'free'), s.key).toBe(true);
      expect(guide.rules.every((r) => !r.name.includes('|')), s.key).toBe(true);
      const total = s.rules.forbidden.length + s.rules.limited.length + s.rules.free.length;
      expect(guide.rules).toHaveLength(total);
    }
    const diabetes = starterGuide(STARTER_TEMPLATES[0]);
    expect(diabetes.rules[0]).toEqual({ kind: 'forbidden', name: 'Şekerli içecekler', note: 'Gazlı içecek, hazır meyve suyu, şekerli soğuk çay' });
  });
});

describe('groupStarters', () => {
  it('kategorileri ilk görüldükleri sırayla gruplar ve hiçbir şablonu kaybetmez', () => {
    const groups = groupStarters(STARTER_TEMPLATES);
    expect(groups[0].category).toBe(STARTER_TEMPLATES[0].category);
    expect(groups.flatMap((g) => g.items)).toHaveLength(STARTER_TEMPLATES.length);
    expect(new Set(groups.map((g) => g.category)).size).toBe(groups.length);
  });
});
