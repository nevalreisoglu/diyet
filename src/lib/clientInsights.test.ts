import { describe, expect, it } from 'vitest';
import { computeClientInsights, Insight, InsightDay, InsightKind, InsightLogRow, InsightPlanRow } from '@/lib/clientInsights';
import { addDays } from '@/lib/dates';
import { buildEquivalenceMap } from '@/lib/planAdherence';
import { MealType } from '@/types/nutrition';

const TODAY = '2026-12-09';
const dayOffsets = Array.from({ length: 28 }, (_, i) => 28 - i); // 28 gün önce … dün
const weekday = (date: string) => new Date(`${date}T00:00:00`).getDay();
const isWeekend = (date: string) => [0, 6].includes(weekday(date));

// Kayıt saati Türkiye saatiyle verilir, ISO (UTC) olarak üretilir
const at = (date: string, clock: string) => new Date(`${date}T${clock}:00+03:00`).toISOString();
const log = (meal: MealType, name: string, date: string, clock: string): InsightLogRow => ({ meal_type: meal, name, created_at: at(date, clock) });

const PLAN: InsightPlanRow[] = [
  { meal_type: 'breakfast', name: 'Yumurta' },
  { meal_type: 'breakfast', name: 'Peynir' },
  { meal_type: 'lunch', name: 'Izgara Tavuk' },
  { meal_type: 'lunch', name: 'Salata' },
  { meal_type: 'snack2', name: 'Badem' },
  { meal_type: 'dinner', name: 'Balık', option_group: 1 },
  { meal_type: 'dinner', name: 'Köfte', option_group: 2 },
  { meal_type: 'dinner', name: 'Brokoli', option_group: 1 },
  { meal_type: 'dinner', name: 'Pilav', option_group: 2 },
];

// Hafta içi listeye uyan, hafta sonu dağılan, ara öğünü hep atlayan, akşam hep 2. seçeneği tutan danışan
const typicalDay = (date: string): InsightDay => {
  const logs: InsightLogRow[] = isWeekend(date)
    ? [
        log('breakfast', 'yumurta', date, '10:30'),
        log('lunch', 'Lahmacun', date, '14:00'),
        log('dinner', 'Köfte', date, '20:45'),
        log('dinner', 'Çikolata', date, '22:30'),
      ]
    : [
        log('breakfast', 'Yumurta', date, '08:10'),
        log('breakfast', 'Peynir', date, '08:12'),
        log('lunch', 'Izgara Tavuk', date, '13:05'),
        log('lunch', 'Salata', date, '13:05'),
        log('dinner', 'Köfte', date, '20:15'),
        log('dinner', 'Pilav', date, '20:16'),
      ];
  return { date, plan: PLAN, logs };
};

const build = (make: (date: string, offset: number) => InsightDay | null): InsightDay[] =>
  dayOffsets.map((offset) => make(addDays(TODAY, -offset), offset)).filter((d): d is InsightDay => d !== null);

const find = (insights: Insight[], kind: InsightKind) => insights.find((i) => i.kind === kind);

describe('computeClientInsights', () => {
  it('14 günden az kayıtta örüntü üretmez', () => {
    const days = build((date, offset) => (offset <= 13 ? typicalDay(date) : null));
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    expect(result).toEqual({ status: 'insufficient', loggedDays: 13, requiredDays: 14 });
  });

  it('hiç veri yokken çökmeden yetersiz veri döner', () => {
    expect(computeClientInsights({ windowDays: 28, today: TODAY, days: [] })).toEqual({ status: 'insufficient', loggedDays: 0, requiredDays: 14 });
  });

  describe('28 gün kayıtlı danışan', () => {
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days: build((date) => typicalDay(date)) });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    const { insights, metrics } = result;

    it('en az üç örüntü üretir ve her biri tek cümle + dayanak taşır', () => {
      expect(insights.length).toBeGreaterThanOrEqual(3);
      for (const insight of insights) {
        expect(insight.text.length).toBeGreaterThan(10);
        expect(Array.isArray(insight.evidence)).toBe(true);
      }
    });

    it('hafta içi ve hafta sonu uyumunu ayırır', () => {
      // Hafta içi: 6 satırdan 6'sı (ara öğün dahil 7 satırın 6'sı) = %86; hafta sonu: 7 satırın 2'si = %29
      expect(metrics.weekdayPct).toBe(86);
      expect(metrics.weekendPct).toBe(29);
      const insight = find(insights, 'weekday_weekend')!;
      expect(insight.text).toBe('Hafta içi uyumu %86, hafta sonu %29; hafta sonu 57 puan geride.');
      expect(insight.severity).toBe('high');
      expect(insight.evidence).toHaveLength(8);
      expect(insight.evidence.every((e) => isWeekend(e.date))).toBe(true);
    });

    it('haftanın en zayıf gününü bulur', () => {
      const insight = find(insights, 'weakest_day')!;
      expect(insight.text).toMatch(/en zayıf günü (cumartesi|pazar): uyum ortalaması %29/);
    });

    it('en çok atlanan öğünü bulur', () => {
      const insight = find(insights, 'skipped_meal')!;
      expect(insight.text).toBe('En çok atlanan öğün Ara Öğün 2: planlandığı 28 günde 28 kez hiç kayıt girilmedi.');
      expect(insight.severity).toBe('high');
    });

    it('alternatifli öğünde en çok seçilen seçeneği söyler', () => {
      const insight = find(insights, 'preferred_option')!;
      expect(insight.text).toContain('Akşam Yemeği');
      expect(insight.text).toContain('"köfte, pilav"');
      expect(insight.text).toContain('28 günde 28 kez');
    });

    it('liste dışı en sık yenenleri öğünüyle verir', () => {
      const insight = find(insights, 'off_plan')!;
      expect(insight.text).toContain('Lahmacun (8 kez, çoğunlukla Öğle Yemeği)');
      expect(insight.text).toContain('Çikolata (8 kez, çoğunlukla Akşam Yemeği)');
    });

    it('hiç yenmeyen plan satırlarını listeler, seçilmeyen alternatifi saymaz', () => {
      const insight = find(insights, 'never_eaten')!;
      expect(insight.text).toContain('Badem (Ara Öğün 2, 28 kez planlandı)');
      // Akşam 2. seçenek tutulduğu için 1. seçenekteki balık "yenmedi" sayılmaz
      expect(insight.text).not.toContain('Balık');
      expect(insight.text).not.toContain('Yumurta');
    });

    it('kayıt düzenini özetler', () => {
      const insight = find(insights, 'logging')!;
      expect(insight.text).toBe('Son 28 günün 28 gününde kayıt var; kayıtsız gün yok, son kayıt dün.');
      expect(insight.severity).toBe('positive');
      expect(metrics.lastLogDate).toBe(addDays(TODAY, -1));
    });

    it('kayıt saatlerini yerel saate çevirir ve geç kayıt oranını verir', () => {
      const insight = find(insights, 'log_times')!;
      expect(insight.text).toContain('Kahvaltı 08.10');
      expect(insight.text).toContain('Öğle Yemeği 13.05');
      expect(insight.text).toContain('Akşam Yemeği 20.15');
      // 20 hafta içi × 6 + 8 hafta sonu × 4 = 152 kayıt; 8'i 22.00 sonrası
      expect(insight.text).toContain('%5 kadarı 22.00 sonrası');
      expect(insight.evidence).toHaveLength(8);
    });

    it('örüntüleri önem sırasına göre dizer', () => {
      const order = { high: 0, medium: 1, low: 2, positive: 3 };
      const ranks = insights.map((i) => order[i.severity]);
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    });
  });

  it('uyum eğilimindeki düşüşü yakalar', () => {
    // Son 7 günde yalnızca kahvaltı tutuluyor
    const days = build((date, offset) => {
      const day = typicalDay(date);
      if (offset > 7) return day;
      return { date, plan: PLAN, logs: [log('breakfast', 'Yumurta', date, '08:00')] };
    });
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    expect(result.metrics.last7Pct).toBe(14);
    const insight = find(result.insights, 'trend')!;
    expect(insight.severity).toBe('high');
    expect(insight.text).toMatch(/^Uyum son 7 günde %14; önceki 7 güne göre \d+ puan düştü\.$/);
    expect(result.insights[0].severity).toBe('high');
  });

  it('kayıtsız aralığı ve son kaydı raporlar; kayıtsız gün uyumu düşürmez', () => {
    // Son 4 gün ve ortada 5 günlük bir aralık kayıtsız
    const days = build((date, offset) => (offset <= 4 || (offset >= 15 && offset <= 19) ? null : typicalDay(date)));
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    const insight = find(result.insights, 'logging')!;
    expect(insight.text).toBe('Son 28 günün 19 gününde kayıt var; en uzun kayıtsız aralık 5 gün, son kayıt 5 gün önce.');
    expect(insight.severity).toBe('high');
    expect(insight.evidence).toHaveLength(9);
    expect(result.metrics.adherenceDays).toBe(19);
    expect(result.metrics.longestGapDays).toBe(5);
  });

  it('bugünkü kaydı son kayıt sayar ama uyuma katmaz', () => {
    const days = [
      ...build((date, offset) => (offset <= 3 ? null : typicalDay(date))),
      { date: TODAY, plan: PLAN, logs: [log('breakfast', 'Yumurta', TODAY, '08:00')] },
    ];
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    expect(result.metrics.lastLogDate).toBe(TODAY);
    expect(find(result.insights, 'logging')!.text).toContain('son kayıt bugün');
    expect(result.metrics.adherenceDays).toBe(25);
  });

  it('toplu girilen kayıtları fark eder', () => {
    const days = build((date) => ({
      date,
      plan: PLAN,
      logs: [
        log('breakfast', 'Yumurta', date, '22:40'),
        log('lunch', 'Salata', date, '22:42'),
        log('dinner', 'Köfte', date, '22:45'),
      ],
    }));
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    const insight = find(result.insights, 'log_times')!;
    expect(insight.text).toContain('toplu giriliyor');
    expect(insight.text).toContain('tipik kayıt saati 22.40');
    expect(insight.severity).toBe('medium');
  });

  it('plan yoksa uyum örüntüsü uydurmaz, kayıt düzenini yine verir', () => {
    const days = build((date) => ({ ...typicalDay(date), plan: [] }));
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    const kinds = result.insights.map((i) => i.kind);
    expect(kinds).toContain('no_plan');
    expect(kinds).toContain('logging');
    expect(kinds).not.toContain('weekday_weekend');
    expect(result.metrics.overallPct).toBeNull();
  });

  describe('eşdeğerlik tanımlıyken', () => {
    // Hafta sonu öğlen "ızgara tavuk" yerine lahmacun yeniyor; diyetisyen bunu eşdeğer saymış
    const equivalents = buildEquivalenceMap([{ planned_name_normalized: 'ızgara tavuk', substitute_name_normalized: 'lahmacun' }]);
    const days = build((date) => typicalDay(date));
    const before = computeClientInsights({ windowDays: 28, today: TODAY, days });
    const after = computeClientInsights({ windowDays: 28, today: TODAY, days, equivalents });
    if (before.status !== 'ok' || after.status !== 'ok') throw new Error('örüntü bekleniyordu');

    it('geçmiş günlerin uyumu değişime göre yükselir', () => {
      expect(before.metrics.weekendPct).toBe(29);
      expect(after.metrics.weekendPct).toBe(43);
      expect(after.metrics.weekdayPct).toBe(before.metrics.weekdayPct);
      expect(before.metrics.swappedRows).toBe(0);
      expect(after.metrics.swappedRows).toBe(8);
    });

    it('değişimle uyumu ayrı raporlar', () => {
      expect(find(before.insights, 'swaps')).toBeUndefined();
      const insight = find(after.insights, 'swaps')!;
      expect(insight.text).toBe('Plana uygun sayılanlar: Izgara Tavuk yerine Lahmacun (8 kez).');
      expect(insight.evidence).toHaveLength(8);
    });

    it('değişim sayılan kayıt artık liste dışı görünmez', () => {
      expect(find(before.insights, 'off_plan')!.text).toContain('Lahmacun');
      expect(find(after.insights, 'off_plan')!.text).not.toContain('Lahmacun');
      expect(find(after.insights, 'off_plan')!.text).toContain('Çikolata');
    });
  });

  it('diyetisyenin verdiği öğün adlarını kullanır', () => {
    const result = computeClientInsights({ windowDays: 28, today: TODAY, days: build((date) => typicalDay(date)), mealLabels: { snack2: 'İkindi' } });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    expect(find(result.insights, 'skipped_meal')!.text).toContain('İkindi');
  });
});

describe('bir haftalık pencere (varsayılan)', () => {
  it('varsayılan pencere son 7 gündür ve en az 3 kayıtlı gün ister', () => {
    const two = computeClientInsights({ today: TODAY, days: build((date, offset) => (offset <= 2 ? typicalDay(date) : null)) });
    expect(two).toEqual({ status: 'insufficient', loggedDays: 2, requiredDays: 3 });
  });

  it('yalnızca son 7 günü sayar; eğilim için önceki haftayı da okur', () => {
    const result = computeClientInsights({ today: TODAY, days: build((date) => typicalDay(date)) });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    expect(result.metrics.loggedDays).toBe(7);
    expect(find(result.insights, 'logging')!.text).toContain('Son 7 günün 7 gününde kayıt var');
    expect(find(result.insights, 'logging')!.severity).toBe('positive');
    expect(result.metrics.prev7Pct).not.toBeNull();
    expect(find(result.insights, 'trend')).toBeDefined();
    // Dayanak günler (eğilim dışında) pencerenin dışına taşmaz
    const windowStart = addDays(TODAY, -7);
    for (const insight of result.insights.filter((i) => i.kind !== 'trend')) {
      for (const e of insight.evidence) expect(e.date >= windowStart).toBe(true);
    }
  });

  it('önceki hafta verilmediyse eğilim üretmez', () => {
    const result = computeClientInsights({ today: TODAY, days: build((date, offset) => (offset <= 7 ? typicalDay(date) : null)) });
    if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');
    expect(find(result.insights, 'trend')).toBeUndefined();
  });
});

describe('listeden farklı yenen öğün', () => {
  // Akşam yemeği her gün yeniyor ama plandaki hiçbir satır tutulmuyor
  const offListDinner = (date: string): InsightDay => ({
    date,
    plan: PLAN,
    logs: [
      log('breakfast', 'Yumurta', date, '08:10'),
      log('lunch', 'Izgara Tavuk', date, '13:05'),
      log('snack2', 'Badem', date, '16:00'),
      log('dinner', '3 köfte', date, '20:15'),
      log('dinner', 'Büyük salata', date, '20:16'),
    ],
  });
  const result = computeClientInsights({ today: TODAY, days: build((date) => offListDinner(date)) });
  if (result.status !== 'ok') throw new Error('örüntü bekleniyordu');

  it('yenmiş öğünü atlanmış saymaz', () => {
    expect(find(result.insights, 'skipped_meal')).toBeUndefined();
  });

  it('listeden farklı yendiğini ayrı bir gözlem olarak söyler', () => {
    const insight = find(result.insights, 'replaced_meal')!;
    expect(insight.text).toBe('Akşam Yemeği yeniyor ama listeden değil: planlandığı 7 günde 7 kez yalnızca liste dışı yiyecek kaydedildi.');
    expect(insight.evidence[0].detail).toBe('3 köfte, Büyük salata');
  });
});
