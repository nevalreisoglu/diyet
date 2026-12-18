import { describe, expect, it } from 'vitest';
import type { ClientInsightsResult, DailyAdherence, Insight } from '@/lib/clientInsights';
import {
  buildAdherence, buildMeasurementSeries, buildReportSnapshot, formatChange, formatValue,
  defaultPeriodStart, parseReportSnapshot, periodDayCount, reportHighlights, validatePeriod,
} from '@/lib/progressReport';

const m = (measured_at: string, weight_kg: number | null, body_fat_pct: number | null = null, muscle_mass_kg: number | null = null) =>
  ({ measured_at, weight_kg, body_fat_pct, muscle_mass_kg });
const day = (i: number, pct: number | null, logged = true): DailyAdherence => ({ date: `2026-11-${String(i).padStart(2, '0')}`, logged, pct });
const insight = (kind: Insight['kind'], severity: Insight['severity'], text: string): Insight => ({ kind, severity, text, evidence: [] });
const okResult = (insights: Insight[], weekdayPct: number | null = null, weekendPct: number | null = null): ClientInsightsResult => ({
  status: 'ok',
  insights,
  metrics: { loggedDays: 25, adherenceDays: 20, overallPct: 80, weekdayPct, weekendPct, last7Pct: null, prev7Pct: null, lastLogDate: null, longestGapDays: 0, swappedRows: 0 },
});

describe('dönem', () => {
  it('gün sayısını uçlar dahil hesaplar', () => {
    expect(periodDayCount('2026-11-01', '2026-11-30')).toBe(30);
  });

  it('geçersiz dönemleri reddeder', () => {
    expect(validatePeriod('2026-11-01', '2026-11-30', '2026-12-09')).toBeNull();
    expect(validatePeriod('2026-11-28', '2026-11-30', '2026-12-09')).toMatch(/en az 7 gün/);
    // Rapor tüm kayıtlara bakabilir; dönemin üst sınırı yoktur
    expect(validatePeriod('2025-06-01', '2026-11-30', '2026-12-09')).toBeNull();
    expect(validatePeriod('2026-12-01', '2026-12-20', '2026-12-09')).toMatch(/bugünden sonra/);
  });
});

describe('buildMeasurementSeries', () => {
  it('dönemden önceki son ölçümü başlangıç sayar ve değişimi verir', () => {
    const series = buildMeasurementSeries(
      [m('2026-10-20', 82.44, 31), m('2026-11-10', 81), m('2026-11-28', 80.1, 29.5), m('2026-12-05', 79)],
      '2026-11-01', '2026-11-30',
    );
    expect(series.map((s) => s.metric)).toEqual(['weight_kg', 'body_fat_pct']);
    expect(series[0].points).toEqual([{ date: '2026-10-20', value: 82.4 }, { date: '2026-11-10', value: 81 }, { date: '2026-11-28', value: 80.1 }]);
    expect(series[0].change).toBe(-2.3);
    expect(series[1].change).toBe(-1.5);
  });

  it('dönemde ölçümü olmayan metriği ve tek ölçümde değişimi vermez', () => {
    expect(buildMeasurementSeries([m('2026-10-20', 82)], '2026-11-01', '2026-11-30')).toEqual([]);
    const single = buildMeasurementSeries([m('2026-11-15', 80)], '2026-11-01', '2026-11-30');
    expect(single[0].change).toBeNull();
  });
});

describe('buildAdherence', () => {
  it('ortalama ve iki yarının eğilimini hesaplar; kayıtsız günü saymaz', () => {
    const days = [day(1, 50), day(2, 60), day(3, 70), day(4, null, false), day(5, 80), day(6, 90), day(7, 100), day(8, null)];
    const a = buildAdherence(days);
    expect(a).toMatchObject({ totalDays: 8, loggedDays: 7, adherenceDays: 6, averagePct: 75, firstHalfPct: 60, secondHalfPct: 90 });
    expect(a.trendText).toBe('Dönemin ilk yarısında %60, ikinci yarısında %90: uyum 30 puan yükseldi.');
  });

  it('yeterli gün yoksa eğilim yazmaz', () => {
    const a = buildAdherence([day(1, 50), day(2, null, false), day(3, 70)]);
    expect(a.trendText).toBeNull();
    expect(a.averagePct).toBe(60);
    expect(buildAdherence([]).averagePct).toBeNull();
  });
});

describe('reportHighlights', () => {
  it('güçlü yönleri ve gelişim alanlarını örüntülerden seçer, diyetisyene özel olanları almaz', () => {
    const result = okResult([
      insight('self_report', 'high', 'Danışan en çok…'),
      insight('skipped_meal', 'high', 'En çok atlanan öğün Ara Öğün 2.'),
      insight('log_times', 'medium', 'Kayıtlar toplu giriliyor.'),
      insight('off_plan', 'medium', 'Liste dışı en sık yenenler: çikolata.'),
      insight('weakest_day', 'medium', 'Haftanın en zayıf günü cumartesi.'),
      insight('logging', 'positive', 'Son 30 günün 28 gününde kayıt var.'),
    ], 86, 60);
    const { strengths, improvements } = reportHighlights(result, buildAdherence(Array.from({ length: 30 }, (_, i) => day(i + 1, 80))));
    expect(improvements).toEqual(['En çok atlanan öğün Ara Öğün 2.', 'Liste dışı en sık yenenler: çikolata.']);
    expect(strengths).toEqual(['Son 30 günün 28 gününde kayıt var.', 'Dönem boyunca plana uyum ortalaması %80.', 'Hafta içi uyumu güçlü: %86.']);
  });

  it('yetersiz veride örüntü uydurmaz', () => {
    const result: ClientInsightsResult = { status: 'insufficient', loggedDays: 3, requiredDays: 14 };
    expect(reportHighlights(result, buildAdherence([day(1, 40), day(2, null, false)]))).toEqual({ strengths: [], improvements: [] });
  });
});

describe('anlık görüntü', () => {
  const snapshot = buildReportSnapshot({
    clientName: ' Ayşe ',
    dietitianName: null,
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    measurements: [m('2026-11-02', 82), m('2026-11-29', 80)],
    days: [day(1, 80), day(2, 90)],
    insights: { status: 'insufficient', loggedDays: 2, requiredDays: 14 },
  });

  it('adları ve dönemi taşır', () => {
    expect(snapshot).toMatchObject({ version: 1, clientName: 'Ayşe', dietitianName: 'Diyetisyeniniz', periodStart: '2026-11-01', periodEnd: '2026-11-30' });
    expect(snapshot.measurements[0].change).toBe(-2);
  });

  it('JSON olarak saklanıp aynen geri okunur', () => {
    expect(parseReportSnapshot(JSON.parse(JSON.stringify(snapshot)))).toEqual(snapshot);
  });

  it('bozuk veride null döner', () => {
    expect(parseReportSnapshot(null)).toBeNull();
    expect(parseReportSnapshot({ version: 2 })).toBeNull();
    expect(parseReportSnapshot({ version: 1, periodStart: '2026-11-01', periodEnd: '2026-11-30', measurements: 'x', strengths: [1, 'a'] }))
      .toMatchObject({ measurements: [], strengths: ['a'], improvements: [] });
  });
});

describe('biçimlendirme', () => {
  it('değer ve değişimi Türkçe yazar', () => {
    expect(formatValue(80.1, 'kg')).toBe('80,1 kg');
    expect(formatValue(29.5, '%')).toBe('%29,5');
    expect(formatChange(-2.3, 'kg')).toBe('−2,3 kg');
    expect(formatChange(1.5, '%')).toBe('+1,5 puan');
    expect(formatChange(0, 'kg')).toBe('değişmedi');
  });
});

describe('defaultPeriodStart', () => {
  it('ilk kayıt gününden başlar', () => {
    expect(defaultPeriodStart('2026-03-14', '2026-12-08')).toBe('2026-03-14');
  });
  it('kayıt yoksa son 30 günü, kayıt çok yeniyse en kısa dönemi verir', () => {
    expect(defaultPeriodStart(null, '2026-12-08')).toBe('2026-11-09');
    expect(defaultPeriodStart('2026-12-06', '2026-12-08')).toBe('2026-12-02');
    expect(validatePeriod(defaultPeriodStart('2026-12-06', '2026-12-08'), '2026-12-08', '2026-12-09')).toBeNull();
  });
});
