import { ClientInsightsResult, DailyAdherence, Insight, InsightKind } from '@/lib/clientInsights';
import { addDays } from '@/lib/dates';

// Paylaşılabilir ilerleme raporu: diyetisyenin danışanına verdiği dönem belgesi.
// Anlık görüntü (snapshot) taslakta hesaplanır ve yayımlanınca dondurulur; sonradan veri değişse de rapor değişmez.

// Rapor varsayılan olarak danışanın ilk kaydından bugüne tüm dönemi kapsar; ilk kayıt bilinmiyorsa son 30 gün
export const REPORT_DEFAULT_DAYS = 30;
export const REPORT_MIN_DAYS = 7;
export const MAX_REPORT_NOTE = 1200;
export const MAX_REPORT_GOAL = 300;

export type ReportMetric = 'weight_kg' | 'body_fat_pct' | 'muscle_mass_kg';

export const REPORT_METRICS: { key: ReportMetric; label: string; unit: string }[] = [
  { key: 'weight_kg', label: 'Kilo', unit: 'kg' },
  { key: 'body_fat_pct', label: 'Yağ oranı', unit: '%' },
  { key: 'muscle_mass_kg', label: 'Kas kütlesi', unit: 'kg' },
];

export interface ReportMeasurementInput {
  measured_at: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  muscle_mass_kg: number | null;
}

export interface ReportPoint {
  date: string;
  value: number;
}

export interface ReportMeasurementSeries {
  metric: ReportMetric;
  label: string;
  unit: string;
  points: ReportPoint[];
  /** Son değer eksi ilk değer; tek ölçüm varsa null */
  change: number | null;
}

export interface ReportAdherence {
  totalDays: number;
  loggedDays: number;
  /** Hem planı hem kaydı olan gün sayısı */
  adherenceDays: number;
  averagePct: number | null;
  firstHalfPct: number | null;
  secondHalfPct: number | null;
  trendText: string | null;
}

export interface ReportSnapshot {
  version: 1;
  clientName: string;
  dietitianName: string;
  periodStart: string;
  periodEnd: string;
  measurements: ReportMeasurementSeries[];
  adherence: ReportAdherence;
  strengths: string[];
  improvements: string[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const avg = (values: number[]) => (values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null);

export const periodDayCount = (start: string, end: string) =>
  Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000) + 1;

export const validatePeriod = (start: string, end: string, today: string): string | null => {
  if (!start || !end) return 'Başlangıç ve bitiş tarihi gerekli.';
  if (end > today) return 'Bitiş tarihi bugünden sonra olamaz.';
  const days = periodDayCount(start, end);
  if (days < REPORT_MIN_DAYS) return `Dönem en az ${REPORT_MIN_DAYS} gün olmalı.`;
  return null;
};

// Varsayılan dönem başı: ilk kayıt günü. Kayıt yoksa ya da dönem en kısa süreden kısa kalıyorsa geriye uzatılır.
export const defaultPeriodStart = (firstRecordDate: string | null, end: string): string => {
  if (!firstRecordDate || firstRecordDate > end) return addDays(end, -(REPORT_DEFAULT_DAYS - 1));
  const latestStart = addDays(end, -(REPORT_MIN_DAYS - 1));
  return firstRecordDate < latestStart ? firstRecordDate : latestStart;
};

// Dönemdeki ölçümlerin seyri. Dönem başındaki durumu göstermek için, dönemden önceki son ölçüm başlangıç değeri sayılır.
export const buildMeasurementSeries = (rows: ReportMeasurementInput[], start: string, end: string): ReportMeasurementSeries[] => {
  const sorted = [...rows].sort((a, b) => a.measured_at.localeCompare(b.measured_at));
  return REPORT_METRICS.flatMap(({ key, label, unit }) => {
    const all = sorted
      .filter((r) => r[key] !== null && r[key] !== undefined && r.measured_at <= end)
      .map((r) => ({ date: r.measured_at, value: round1(Number(r[key])) }));
    const inPeriod = all.filter((p) => p.date >= start);
    if (inPeriod.length === 0) return [];
    const baseline = all.filter((p) => p.date < start).pop();
    const points = baseline ? [baseline, ...inPeriod] : inPeriod;
    return [{
      metric: key,
      label,
      unit,
      points,
      change: points.length > 1 ? round1(points[points.length - 1].value - points[0].value) : null,
    }];
  });
};

export const buildAdherence = (days: DailyAdherence[]): ReportAdherence => {
  const withPct = days.filter((d) => d.pct !== null);
  const mid = Math.floor(days.length / 2);
  const firstHalf = days.slice(0, mid).filter((d) => d.pct !== null).map((d) => d.pct!);
  const secondHalf = days.slice(mid).filter((d) => d.pct !== null).map((d) => d.pct!);
  const firstHalfPct = firstHalf.length >= 3 ? avg(firstHalf) : null;
  const secondHalfPct = secondHalf.length >= 3 ? avg(secondHalf) : null;
  let trendText: string | null = null;
  if (firstHalfPct !== null && secondHalfPct !== null) {
    const diff = secondHalfPct - firstHalfPct;
    trendText = Math.abs(diff) < 5
      ? `Dönemin ilk yarısında %${firstHalfPct}, ikinci yarısında %${secondHalfPct}: uyum sabit kaldı.`
      : `Dönemin ilk yarısında %${firstHalfPct}, ikinci yarısında %${secondHalfPct}: uyum ${Math.abs(diff)} puan ${diff > 0 ? 'yükseldi' : 'düştü'}.`;
  }
  return {
    totalDays: days.length,
    loggedDays: days.filter((d) => d.logged).length,
    adherenceDays: withPct.length,
    averagePct: avg(withPct.map((d) => d.pct!)),
    firstHalfPct,
    secondHalfPct,
    trendText,
  };
};

// Diyetisyene yönelik ya da kayıt kalitesiyle ilgili örüntüler danışana verilen rapora girmez
const CLIENT_FACING: InsightKind[] = ['weekday_weekend', 'weakest_day', 'skipped_meal', 'replaced_meal', 'off_plan', 'never_eaten', 'logging', 'trend'];
const MAX_STRENGTHS = 3;
const MAX_IMPROVEMENTS = 2;

export const reportHighlights = (result: ClientInsightsResult, adherence: ReportAdherence): { strengths: string[]; improvements: string[] } => {
  const insights: Insight[] = result.status === 'ok' ? result.insights.filter((i) => CLIENT_FACING.includes(i.kind)) : [];
  const strengths = insights.filter((i) => i.severity === 'positive').map((i) => i.text);

  // Örüntülerden güçlü yön çıkmadıysa sayılardan türet
  if (adherence.averagePct !== null && adherence.averagePct >= 70) {
    strengths.push(`Dönem boyunca plana uyum ortalaması %${adherence.averagePct}.`);
  }
  if (adherence.totalDays > 0 && adherence.loggedDays / adherence.totalDays >= 0.8 && !insights.some((i) => i.kind === 'logging' && i.severity === 'positive')) {
    strengths.push(`${adherence.totalDays} günün ${adherence.loggedDays} gününde kayıt girildi.`);
  }
  if (result.status === 'ok') {
    const { weekdayPct, weekendPct } = result.metrics;
    if (weekdayPct !== null && weekendPct !== null && Math.max(weekdayPct, weekendPct) >= 75 && Math.abs(weekdayPct - weekendPct) >= 10) {
      strengths.push(weekdayPct > weekendPct ? `Hafta içi uyumu güçlü: %${weekdayPct}.` : `Hafta sonu uyumu güçlü: %${weekendPct}.`);
    }
  }

  const improvements = insights.filter((i) => i.severity === 'high' || i.severity === 'medium').map((i) => i.text);
  return { strengths: strengths.slice(0, MAX_STRENGTHS), improvements: improvements.slice(0, MAX_IMPROVEMENTS) };
};

export interface ReportSnapshotInput {
  clientName: string | null;
  dietitianName: string | null;
  periodStart: string;
  periodEnd: string;
  measurements: ReportMeasurementInput[];
  days: DailyAdherence[];
  insights: ClientInsightsResult;
}

export const buildReportSnapshot = (input: ReportSnapshotInput): ReportSnapshot => {
  const adherence = buildAdherence(input.days);
  return {
    version: 1,
    clientName: input.clientName?.trim() || 'Danışan',
    dietitianName: input.dietitianName?.trim() || 'Diyetisyeniniz',
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    measurements: buildMeasurementSeries(input.measurements, input.periodStart, input.periodEnd),
    adherence,
    ...reportHighlights(input.insights, adherence),
  };
};

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);
const numOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// Veritabanındaki serbest JSON'u güvenle rapora çevirir; tanınmayan biçimde null döner
export const parseReportSnapshot = (raw: unknown): ReportSnapshot | null => {
  if (!isObject(raw) || raw.version !== 1 || typeof raw.periodStart !== 'string' || typeof raw.periodEnd !== 'string') return null;
  const a = isObject(raw.adherence) ? raw.adherence : {};
  const measurements: ReportMeasurementSeries[] = (Array.isArray(raw.measurements) ? raw.measurements : []).flatMap((m) => {
    if (!isObject(m) || typeof m.label !== 'string') return [];
    const points = (Array.isArray(m.points) ? m.points : []).flatMap((p) =>
      isObject(p) && typeof p.date === 'string' && typeof p.value === 'number' ? [{ date: p.date, value: p.value }] : []);
    if (points.length === 0) return [];
    return [{ metric: m.metric as ReportMetric, label: m.label, unit: typeof m.unit === 'string' ? m.unit : '', points, change: numOrNull(m.change) }];
  });
  return {
    version: 1,
    clientName: typeof raw.clientName === 'string' ? raw.clientName : 'Danışan',
    dietitianName: typeof raw.dietitianName === 'string' ? raw.dietitianName : 'Diyetisyeniniz',
    periodStart: raw.periodStart,
    periodEnd: raw.periodEnd,
    measurements,
    adherence: {
      totalDays: numOrNull(a.totalDays) ?? 0,
      loggedDays: numOrNull(a.loggedDays) ?? 0,
      adherenceDays: numOrNull(a.adherenceDays) ?? 0,
      averagePct: numOrNull(a.averagePct),
      firstHalfPct: numOrNull(a.firstHalfPct),
      secondHalfPct: numOrNull(a.secondHalfPct),
      trendText: typeof a.trendText === 'string' ? a.trendText : null,
    },
    strengths: strings(raw.strengths),
    improvements: strings(raw.improvements),
  };
};

export const formatValue = (value: number, unit: string) => {
  const text = String(round1(value)).replace('.', ',');
  return unit === '%' ? `%${text}` : `${text} ${unit}`.trim();
};

export const formatChange = (change: number, unit: string) => {
  if (Math.abs(change) < 0.05) return 'değişmedi';
  const text = String(round1(Math.abs(change))).replace('.', ',');
  return `${change > 0 ? '+' : '−'}${text}${unit === '%' ? ' puan' : ` ${unit}`}`;
};
