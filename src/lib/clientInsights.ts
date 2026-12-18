import { MealLabels, MealType, mealLabel } from '@/types/nutrition';
import { computePlanAdherence, EquivalenceMap, normalizeFoodName, PlanAdherence } from '@/lib/planAdherence';
import { splitOptions } from '@/lib/planOptions';
import { addDays } from '@/lib/dates';

// Danışanın mevcut kayıtlarından, ondan hiçbir şey istemeden çıkarılan davranış örüntüleri.
// Tüm sayılar burada hesaplanır; arayüz ve yapay zekâ yalnızca hazır cümleleri kullanır.

// Tanı sekmesi son haftaya bakar; rapor gibi daha uzun dönemler windowDays ile verilir
export const INSIGHT_WINDOW_DAYS = 7;
// Eğilim, son 7 günü önceki 7 günle karşılaştırır; pencere kısa olsa da bu kadar gün okunur
export const TREND_LOOKBACK_DAYS = 14;
export const MIN_LOGGED_DAYS = 14;

// Eşikler 28 günlük döneme göre belirlendi; kısa dönemde orantılı küçülür
export const minLoggedDays = (windowDays: number) => Math.min(MIN_LOGGED_DAYS, Math.max(3, Math.floor(windowDays / 2)));
const minAdherenceDays = (windowDays: number) => (windowDays < 14 ? 3 : 5);

export type InsightSeverity = 'high' | 'medium' | 'low' | 'positive';

export type InsightKind =
  | 'weekday_weekend'
  | 'weakest_day'
  | 'skipped_meal'
  | 'replaced_meal'
  | 'preferred_option'
  | 'off_plan'
  | 'never_eaten'
  | 'logging'
  | 'log_times'
  | 'trend'
  | 'no_plan'
  | 'self_report'
  | 'swaps';

export interface InsightEvidence {
  date: string;
  detail: string;
}

export interface Insight {
  kind: InsightKind;
  /** Türkçe tek cümle */
  text: string;
  severity: InsightSeverity;
  /** Cümlenin dayandığı günler */
  evidence: InsightEvidence[];
  /** Örüntü tek bir öğünle ilgiliyse o öğün */
  meal?: MealType;
}

export interface InsightPlanRow {
  id?: string;
  meal_type: string | null;
  name: string;
  option_group?: number | null;
}

export interface InsightLogRow {
  /** Listeden işaretlendiyse plan satırının kimliği */
  plan_item_id?: string | null;
  meal_type: MealType;
  name: string;
  /** Kayıt anı (ISO). Yeme saati değil, kaydın girildiği saattir. */
  created_at?: string | null;
}

export interface InsightDay {
  date: string;
  plan: InsightPlanRow[];
  logs: InsightLogRow[];
  /** Yemek dışında (su, egzersiz) kayıt var mı */
  hasOtherLog?: boolean;
}

export interface InsightInput {
  /** Bugünün tarihi (YYYY-MM-DD). Bugün yarım gün olduğu için uyum hesabına girmez. */
  today: string;
  days: InsightDay[];
  mealLabels?: MealLabels;
  /** İncelenen gün sayısı (bugünden geriye); varsayılan 7. days daha eskiye uzanabilir (eğilim için) */
  windowDays?: number;
  /** Diyetisyenin tanımladığı eşdeğerlikler; verilirse değişimle yenenler de uyum sayılır */
  equivalents?: EquivalenceMap;
  /** Kayıt saatlerinin yerel saate çevrilmesi için; varsayılan Türkiye (UTC+3) */
  utcOffsetMinutes?: number;
}

export interface InsightMetrics {
  loggedDays: number;
  adherenceDays: number;
  overallPct: number | null;
  weekdayPct: number | null;
  weekendPct: number | null;
  last7Pct: number | null;
  prev7Pct: number | null;
  lastLogDate: string | null;
  longestGapDays: number;
  /** Dönemde değişimle (eşdeğeriyle) tutulan plan satırı sayısı */
  swappedRows: number;
}

export type ClientInsightsResult =
  | { status: 'insufficient'; loggedDays: number; requiredDays: number }
  | { status: 'ok'; insights: Insight[]; metrics: InsightMetrics };

const WEEKDAY_NAMES = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
const SEVERITY_ORDER: Record<InsightSeverity, number> = { high: 0, medium: 1, low: 2, positive: 3 };
const MEAL_ORDER: MealType[] = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];

const normalize = normalizeFoodName;
const weekdayOf = (date: string) => new Date(`${date}T00:00:00`).getDay();
const isWeekend = (date: string) => [0, 6].includes(weekdayOf(date));
const avg = (values: number[]) => (values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null);
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};
const formatClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}.${String(minutes % 60).padStart(2, '0')}`;
const relativeDay = (daysAgo: number) => (daysAgo <= 0 ? 'bugün' : daysAgo === 1 ? 'dün' : `${daysAgo} gün önce`);

interface DayStat {
  date: string;
  day: InsightDay;
  logged: boolean;
  adherence: PlanAdherence | null;
}

const windowOf = (input: InsightInput) => input.windowDays ?? INSIGHT_WINDOW_DAYS;

const logsOf = (day: InsightDay, mealType: MealType) => day.logs.filter((l) => l.meal_type === mealType);

const buildStats = (input: InsightInput, dayCount = windowOf(input)): DayStat[] => {
  const byDate = new Map(input.days.map((d) => [d.date, d]));
  const stats: DayStat[] = [];
  for (let i = dayCount; i >= 1; i--) {
    const date = addDays(input.today, -i);
    const day = byDate.get(date) ?? { date, plan: [], logs: [] };
    const hasPlan = day.plan.some((p) => p.meal_type);
    stats.push({
      date,
      day,
      logged: day.logs.length > 0 || !!day.hasOtherLog,
      // Uyum yalnızca hem planı hem yemek kaydı olan günlerde anlamlıdır; kayıtsız gün "uymadı" sayılmaz
      adherence: hasPlan && day.logs.length > 0 ? computePlanAdherence(day.plan, (m) => logsOf(day, m), input.equivalents) : null,
    });
  }
  return stats;
};

const longestGap = (stats: DayStat[]) => {
  let longest = 0;
  let current = 0;
  for (const s of stats) {
    current = s.logged ? 0 : current + 1;
    longest = Math.max(longest, current);
  }
  return longest;
};

const pctEvidence = (days: DayStat[]): InsightEvidence[] =>
  days.map((s) => ({ date: s.date, detail: `uyum %${s.adherence!.pct} (${s.adherence!.done}/${s.adherence!.planned})` }));

// ── Örüntüler ──

const weekdayWeekend = (withAdherence: DayStat[]): { insight: Insight | null; weekdayPct: number | null; weekendPct: number | null } => {
  const weekdays = withAdherence.filter((s) => !isWeekend(s.date));
  const weekends = withAdherence.filter((s) => isWeekend(s.date));
  const weekdayPct = avg(weekdays.map((s) => s.adherence!.pct));
  const weekendPct = avg(weekends.map((s) => s.adherence!.pct));
  if (weekdayPct === null || weekendPct === null || weekdays.length < 2 || weekends.length < 2) {
    return { insight: null, weekdayPct, weekendPct };
  }
  const diff = weekdayPct - weekendPct;
  const gap = Math.abs(diff);
  const weaker = diff >= 0 ? weekends : weekdays;
  return {
    weekdayPct,
    weekendPct,
    insight: {
      kind: 'weekday_weekend',
      text: gap < 10
        ? `Hafta içi (%${weekdayPct}) ve hafta sonu (%${weekendPct}) uyumu birbirine yakın.`
        : `Hafta içi uyumu %${weekdayPct}, hafta sonu %${weekendPct}; ${diff > 0 ? 'hafta sonu' : 'hafta içi'} ${gap} puan geride.`,
      severity: gap >= 20 ? 'high' : gap >= 10 ? 'medium' : 'low',
      evidence: pctEvidence(weaker),
    },
  };
};

const weakestDay = (withAdherence: DayStat[], overallPct: number, windowDays: number): Insight | null => {
  // Bir haftalık dönemde her günden bir tane vardır; tek gün de karşılaştırılır
  const minSamples = windowDays < 14 ? 1 : 2;
  let worst: { weekday: number; pct: number; days: DayStat[] } | null = null;
  for (let weekday = 0; weekday < 7; weekday++) {
    const days = withAdherence.filter((s) => weekdayOf(s.date) === weekday);
    if (days.length < minSamples) continue;
    const pct = avg(days.map((s) => s.adherence!.pct))!;
    if (!worst || pct < worst.pct) worst = { weekday, pct, days };
  }
  if (!worst || overallPct - worst.pct < 10) return null;
  return {
    kind: 'weakest_day',
    text: worst.days.length === 1
      ? `Haftanın en zayıf günü ${WEEKDAY_NAMES[worst.weekday]}: uyum %${worst.pct} (dönem ortalaması %${overallPct}).`
      : `Haftanın en zayıf günü ${WEEKDAY_NAMES[worst.weekday]}: uyum ortalaması %${worst.pct} (genel %${overallPct}).`,
    severity: overallPct - worst.pct >= 25 ? 'high' : 'medium',
    evidence: pctEvidence(worst.days),
  };
};

const skippedMeal = (withAdherence: DayStat[], labels?: MealLabels): Insight | null => {
  let worst: { meal: MealType; planned: number; missed: DayStat[] } | null = null;
  for (const meal of MEAL_ORDER) {
    const planned = withAdherence.filter((s) => s.adherence!.byMeal[meal]);
    // Atlanan öğün, hiç kaydı olmayan öğündür; listeden farklı şeyler yenen öğün atlanmış sayılmaz
    const missed = planned.filter((s) => logsOf(s.day, meal).length === 0);
    if (missed.length < 3) continue;
    if (!worst || missed.length * worst.planned > worst.missed.length * planned.length) {
      worst = { meal, planned: planned.length, missed };
    }
  }
  if (!worst) return null;
  const rate = worst.missed.length / worst.planned;
  return {
    kind: 'skipped_meal',
    meal: worst.meal,
    text: `En çok atlanan öğün ${mealLabel(worst.meal, labels)}: planlandığı ${worst.planned} günde ${worst.missed.length} kez hiç kayıt girilmedi.`,
    severity: rate >= 0.5 ? 'high' : rate >= 0.25 ? 'medium' : 'low',
    evidence: worst.missed.map((s) => ({ date: s.date, detail: `${mealLabel(worst!.meal, labels)} planlıydı, kayıt yok` })),
  };
};

// Öğün yenmiş ama plandaki hiçbir satır tutulmamış: atlanmadı, listenin yerine başka şeyler yendi
const replacedMeal = (withAdherence: DayStat[], labels?: MealLabels): Insight | null => {
  let worst: { meal: MealType; planned: number; replaced: DayStat[] } | null = null;
  for (const meal of MEAL_ORDER) {
    const planned = withAdherence.filter((s) => s.adherence!.byMeal[meal]);
    const replaced = planned.filter((s) => s.adherence!.byMeal[meal]!.done === 0 && logsOf(s.day, meal).length > 0);
    if (replaced.length < 3) continue;
    if (!worst || replaced.length * worst.planned > worst.replaced.length * planned.length) {
      worst = { meal, planned: planned.length, replaced };
    }
  }
  if (!worst) return null;
  const { meal } = worst;
  const rate = worst.replaced.length / worst.planned;
  return {
    kind: 'replaced_meal',
    meal,
    text: `${mealLabel(meal, labels)} yeniyor ama listeden değil: planlandığı ${worst.planned} günde ${worst.replaced.length} kez yalnızca liste dışı yiyecek kaydedildi.`,
    severity: rate >= 0.5 ? 'medium' : 'low',
    evidence: worst.replaced.map((s) => ({ date: s.date, detail: logsOf(s.day, meal).map((l) => l.name.trim()).join(', ') })),
  };
};

const preferredOption = (withAdherence: DayStat[], labels?: MealLabels): Insight | null => {
  const bySignature = new Map<string, { meal: MealType; names: string; offered: number; chosen: DayStat[] }>();
  const byOrdinal = new Map<MealType, { total: number; counts: Map<number, DayStat[]> }>();

  for (const s of withAdherence) {
    for (const meal of MEAL_ORDER) {
      const result = s.adherence!.byMeal[meal];
      const options = splitOptions(s.day.plan.filter((p) => p.meal_type === meal));
      if (!result || options.length < 2) continue;
      for (const option of options) {
        const names = option.items.map((i) => normalize(i.name)).sort().join(', ');
        const key = `${meal}|${names}`;
        const entry = bySignature.get(key) ?? { meal, names, offered: 0, chosen: [] };
        entry.offered += 1;
        if (result.done > 0 && option.group === result.option) entry.chosen.push(s);
        bySignature.set(key, entry);
      }
      if (result.done > 0) {
        const entry = byOrdinal.get(meal) ?? { total: 0, counts: new Map<number, DayStat[]>() };
        entry.total += 1;
        entry.counts.set(result.option, [...(entry.counts.get(result.option) ?? []), s]);
        byOrdinal.set(meal, entry);
      }
    }
  }

  // Önce içeriğe göre: aynı seçenek birkaç gün sunulmuş ve çoğunlukla o seçilmişse
  const bestSignature = [...bySignature.values()]
    .filter((e) => e.offered >= 3 && e.chosen.length >= 3 && e.chosen.length * 2 > e.offered)
    .sort((a, b) => b.chosen.length - a.chosen.length)[0];
  if (bestSignature) {
    return {
      kind: 'preferred_option',
      text: `${mealLabel(bestSignature.meal, labels)} alternatiflerinde en çok "${bestSignature.names}" seçiliyor: sunulduğu ${bestSignature.offered} günde ${bestSignature.chosen.length} kez.`,
      severity: 'low',
      evidence: bestSignature.chosen.map((s) => ({ date: s.date, detail: `"${bestSignature.names}" seçildi` })),
    };
  }

  // İçerik her gün değişiyorsa sıraya göre: hep aynı sıradaki seçenek mi tutuluyor
  let bestOrdinal: { meal: MealType; option: number; days: DayStat[]; total: number } | null = null;
  for (const [meal, entry] of byOrdinal) {
    if (entry.total < 4) continue;
    for (const [option, days] of entry.counts) {
      if (days.length / entry.total < 0.6) continue;
      if (!bestOrdinal || days.length > bestOrdinal.days.length) bestOrdinal = { meal, option, days, total: entry.total };
    }
  }
  if (!bestOrdinal) return null;
  return {
    kind: 'preferred_option',
    text: `${mealLabel(bestOrdinal.meal, labels)} alternatiflerinde çoğunlukla ${bestOrdinal.option}. seçenek seçiliyor (${bestOrdinal.total} günde ${bestOrdinal.days.length} kez).`,
    severity: 'low',
    evidence: bestOrdinal.days.map((s) => ({ date: s.date, detail: `${bestOrdinal!.option}. seçenek seçildi` })),
  };
};

const offPlan = (withAdherence: DayStat[], labels?: MealLabels): Insight | null => {
  const byName = new Map<string, { name: string; days: { date: string; meal: MealType }[] }>();
  for (const s of withAdherence) {
    // Değişim olarak sayılan kayıtlar liste dışı değildir
    const usedAsSwap = new Map<MealType, string[]>();
    for (const meal of MEAL_ORDER) {
      usedAsSwap.set(meal, (s.adherence!.byMeal[meal]?.swaps ?? []).map((w) => normalize(w.substitute)));
    }
    for (const log of s.day.logs) {
      const plannedNames = s.day.plan.filter((p) => p.meal_type === log.meal_type).map((p) => normalize(p.name));
      const key = normalize(log.name);
      if (!key || plannedNames.includes(key)) continue;
      const swaps = usedAsSwap.get(log.meal_type) ?? [];
      const swapIndex = swaps.indexOf(key);
      if (swapIndex >= 0) {
        swaps.splice(swapIndex, 1);
        continue;
      }
      const entry = byName.get(key) ?? { name: log.name.trim(), days: [] };
      entry.days.push({ date: s.date, meal: log.meal_type });
      byName.set(key, entry);
    }
  }
  const top = [...byName.values()].filter((e) => e.days.length >= 2).sort((a, b) => b.days.length - a.days.length).slice(0, 3);
  if (top.length === 0 || top[0].days.length < 3) return null;

  const commonMeal = (days: { meal: MealType }[]) => {
    const counts = new Map<MealType, number>();
    days.forEach((d) => counts.set(d.meal, (counts.get(d.meal) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  };
  const parts = top.map((e) => `${e.name} (${e.days.length} kez, çoğunlukla ${mealLabel(commonMeal(e.days), labels)})`);
  const total = top[0].days.length;
  return {
    kind: 'off_plan',
    text: `Liste dışı en sık yenenler: ${parts.join('; ')}.`,
    severity: total >= 8 ? 'high' : total >= 4 ? 'medium' : 'low',
    evidence: top
      .flatMap((e) => e.days.map((d) => ({ date: d.date, detail: `${e.name} — ${mealLabel(d.meal, labels)}` })))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
};

const neverEaten = (withAdherence: DayStat[], labels?: MealLabels): Insight | null => {
  const rows = new Map<string, { name: string; meal: MealType; planned: string[]; eaten: number }>();
  for (const s of withAdherence) {
    for (const meal of MEAL_ORDER) {
      const result = s.adherence!.byMeal[meal];
      if (!result) continue;
      const logged = [
        ...logsOf(s.day, meal).map((l) => normalize(l.name)),
        // Değişimle tutulan satır yenmiş sayılır
        ...result.swaps.map((w) => normalize(w.planned)),
      ];
      // Alternatifli öğünde yalnızca sayılan set "planlandı" kabul edilir; seçilmeyen set eksik sayılmaz
      const counted = s.day.plan.filter((p) => p.meal_type === meal && (p.option_group ?? 1) === result.option);
      for (const row of counted) {
        const key = `${meal}|${normalize(row.name)}`;
        const entry = rows.get(key) ?? { name: row.name.trim(), meal, planned: [], eaten: 0 };
        if (!entry.planned.includes(s.date)) entry.planned.push(s.date);
        if (logged.includes(normalize(row.name))) entry.eaten += 1;
        rows.set(key, entry);
      }
    }
  }
  const never = [...rows.values()].filter((r) => r.planned.length >= 3 && r.eaten === 0).sort((a, b) => b.planned.length - a.planned.length);
  if (never.length === 0) return null;
  const top = never.slice(0, 3);
  const rest = never.length - top.length;
  return {
    kind: 'never_eaten',
    text: `Planlandığı halde hiç işaretlenmeyenler: ${top.map((r) => `${r.name} (${mealLabel(r.meal, labels)}, ${r.planned.length} kez planlandı)`).join('; ')}${rest > 0 ? ` ve ${rest} satır daha` : ''}.`,
    severity: never.length >= 3 || top[0].planned.length >= 8 ? 'medium' : 'low',
    evidence: top
      .flatMap((r) => r.planned.map((date) => ({ date, detail: `${r.name} planlıydı, işaretlenmedi` })))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
};

const swapPattern = (withAdherence: DayStat[]): { insight: Insight | null; total: number } => {
  const pairs = new Map<string, { planned: string; substitute: string; dates: string[] }>();
  let total = 0;
  for (const s of withAdherence) {
    for (const meal of MEAL_ORDER) {
      for (const swap of s.adherence!.byMeal[meal]?.swaps ?? []) {
        total += 1;
        const key = `${normalize(swap.planned)}|${normalize(swap.substitute)}`;
        const entry = pairs.get(key) ?? { planned: swap.planned, substitute: swap.substitute, dates: [] };
        entry.dates.push(s.date);
        pairs.set(key, entry);
      }
    }
  }
  if (total === 0) return { insight: null, total };
  const top = [...pairs.values()].sort((a, b) => b.dates.length - a.dates.length).slice(0, 3);
  return {
    total,
    insight: {
      kind: 'swaps',
      text: `Plana uygun sayılanlar: ${top.map((p) => `${p.planned} yerine ${p.substitute} (${p.dates.length} kez)`).join('; ')}.`,
      severity: 'low',
      evidence: top
        .flatMap((p) => p.dates.map((date) => ({ date, detail: `${p.planned} yerine ${p.substitute}` })))
        .sort((a, b) => a.date.localeCompare(b.date)),
    },
  };
};

const loggingPattern = (stats: DayStat[], input: InsightInput): { insight: Insight; loggedDays: number; lastLogDate: string | null; gap: number } => {
  const loggedDays = stats.filter((s) => s.logged).length;
  const gap = longestGap(stats);
  const todayDay = input.days.find((d) => d.date === input.today);
  const loggedToday = !!todayDay && (todayDay.logs.length > 0 || !!todayDay.hasOtherLog);
  const lastLogDate = loggedToday ? input.today : [...stats].reverse().find((s) => s.logged)?.date ?? null;
  const daysSince = lastLogDate ? daysBetween(lastLogDate, input.today) : windowOf(input);
  // 28 günde 20 ve 25 gün olan eşikler dönemin uzunluğuna oranlanır
  const scaled = (daysOf28: number) => Math.round((windowOf(input) * daysOf28) / 28);
  const severity: InsightSeverity = daysSince >= 3 ? 'high'
    : gap >= 4 || loggedDays < scaled(20) ? 'medium'
    : loggedDays >= scaled(25) && gap <= 1 ? 'positive'
    : 'low';
  return {
    loggedDays,
    lastLogDate,
    gap,
    insight: {
      kind: 'logging',
      text: `Son ${windowOf(input)} günün ${loggedDays} gününde kayıt var; ${gap > 0 ? `en uzun kayıtsız aralık ${gap} gün` : 'kayıtsız gün yok'}, son kayıt ${relativeDay(daysSince)}.`,
      severity,
      evidence: stats.filter((s) => !s.logged).map((s) => ({ date: s.date, detail: 'kayıt yok' })),
    },
  };
};

const logTimes = (stats: DayStat[], input: InsightInput): Insight | null => {
  const offset = input.utcOffsetMinutes ?? 180;
  const localMinutes = (iso: string) => {
    const d = new Date(Date.parse(iso) + offset * 60000);
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  };
  const isLate = (minutes: number) => minutes >= 22 * 60 || minutes < 4 * 60;

  const firstByMeal = new Map<MealType, number[]>();
  const lateDays: InsightEvidence[] = [];
  const batchTimes: number[] = [];
  let total = 0;
  let late = 0;
  let multiMealDays = 0;

  for (const s of stats) {
    const timed = s.day.logs.filter((l) => l.created_at && !Number.isNaN(Date.parse(l.created_at)));
    if (timed.length === 0) continue;
    const minutes = timed.map((l) => localMinutes(l.created_at!));
    const lateCount = minutes.filter(isLate).length;
    total += minutes.length;
    late += lateCount;
    if (lateCount > 0) lateDays.push({ date: s.date, detail: `${lateCount} kayıt 22.00 sonrası girildi` });

    const meals = new Set(timed.map((l) => l.meal_type));
    for (const meal of meals) {
      const first = Math.min(...timed.filter((l) => l.meal_type === meal).map((l) => localMinutes(l.created_at!)));
      firstByMeal.set(meal, [...(firstByMeal.get(meal) ?? []), first]);
    }
    if (meals.size >= 2) {
      multiMealDays += 1;
      const stamps = timed.map((l) => Date.parse(l.created_at!));
      // Bütün öğünler yarım saat içinde girildiyse kayıt toplu yapılmıştır
      if (Math.max(...stamps) - Math.min(...stamps) <= 30 * 60000) batchTimes.push(Math.min(...minutes));
    }
  }
  if (total < 10) return null;
  const latePct = Math.round((late / total) * 100);

  if (multiMealDays >= 5 && batchTimes.length * 2 >= multiMealDays) {
    return {
      kind: 'log_times',
      text: `Kayıtlar çoğunlukla toplu giriliyor: birden çok öğün kaydı olan ${multiMealDays} günün ${batchTimes.length} gününde tüm öğünler yarım saat içinde girildi (tipik kayıt saati ${formatClock(median(batchTimes))}); kayıt saatleri yeme saatini göstermiyor.`,
      severity: 'medium',
      evidence: lateDays,
    };
  }

  const typical = MEAL_ORDER
    .filter((meal) => (firstByMeal.get(meal)?.length ?? 0) >= 3)
    .map((meal) => `${mealLabel(meal, input.mealLabels)} ${formatClock(median(firstByMeal.get(meal)!))}`);
  if (typical.length === 0) return null;
  return {
    kind: 'log_times',
    text: `Tipik kayıt saatleri: ${typical.join(', ')}. Kayıtların %${latePct} kadarı 22.00 sonrası giriliyor.`,
    severity: latePct >= 30 ? 'medium' : 'low',
    evidence: lateDays,
  };
};

const trend = (withAdherence: DayStat[], today: string): { insight: Insight | null; last7Pct: number | null; prev7Pct: number | null } => {
  const lastStart = addDays(today, -7);
  const prevStart = addDays(today, -14);
  const last = withAdherence.filter((s) => s.date >= lastStart);
  const prev = withAdherence.filter((s) => s.date >= prevStart && s.date < lastStart);
  const last7Pct = avg(last.map((s) => s.adherence!.pct));
  const prev7Pct = avg(prev.map((s) => s.adherence!.pct));
  if (last7Pct === null || prev7Pct === null || last.length < 3 || prev.length < 3) return { insight: null, last7Pct, prev7Pct };
  const diff = last7Pct - prev7Pct;
  const text = Math.abs(diff) < 5
    ? `Uyum son 7 günde %${last7Pct}; önceki 7 güne göre sabit.`
    : `Uyum son 7 günde %${last7Pct}; önceki 7 güne göre ${Math.abs(diff)} puan ${diff > 0 ? 'yükseldi' : 'düştü'}.`;
  return {
    last7Pct,
    prev7Pct,
    insight: {
      kind: 'trend',
      text,
      severity: diff <= -15 ? 'high' : diff <= -8 ? 'medium' : diff >= 8 ? 'positive' : 'low',
      evidence: pctEvidence([...prev, ...last]),
    },
  };
};

export interface DailyAdherence {
  date: string;
  logged: boolean;
  /** Hem planı hem yemek kaydı olan günde uyum yüzdesi; yoksa null */
  pct: number | null;
}

// Dönemin gün gün uyumu (rapor ve grafikler için); bugünü içermez
export const dailyAdherence = (input: InsightInput): DailyAdherence[] =>
  buildStats(input).map((s) => ({ date: s.date, logged: s.logged, pct: s.adherence && s.adherence.planned > 0 ? s.adherence.pct : null }));

// Önem sırası; aynı önemde eklenme sırası korunur
export const sortInsights = (insights: Insight[]): Insight[] =>
  insights
    .map((insight, index) => ({ insight, index }))
    .sort((a, b) => SEVERITY_ORDER[a.insight.severity] - SEVERITY_ORDER[b.insight.severity] || a.index - b.index)
    .map((x) => x.insight);

export const computeClientInsights = (input: InsightInput): ClientInsightsResult => {
  const stats = buildStats(input);
  const logging = loggingPattern(stats, input);
  const requiredDays = minLoggedDays(windowOf(input));
  if (logging.loggedDays < requiredDays) {
    return { status: 'insufficient', loggedDays: logging.loggedDays, requiredDays };
  }

  const hasAdherence = (s: DayStat) => !!s.adherence && s.adherence.planned > 0;
  const withAdherence = stats.filter(hasAdherence);
  const overallPct = avg(withAdherence.map((s) => s.adherence!.pct));
  const labels = input.mealLabels;
  const swaps = swapPattern(withAdherence);
  const insights: Insight[] = [logging.insight];
  let weekdayPct: number | null = null;
  let weekendPct: number | null = null;
  let last7Pct: number | null = null;
  let prev7Pct: number | null = null;

  if (withAdherence.length < minAdherenceDays(windowOf(input)) || overallPct === null) {
    insights.push({
      kind: 'no_plan',
      text: `Kayıtlı günlerin yalnızca ${withAdherence.length} gününde karşılaştırılacak plan var; uyum örüntüleri için daha fazla planlı gün gerekiyor.`,
      severity: 'low',
      evidence: [],
    });
  } else {
    const ww = weekdayWeekend(withAdherence);
    // Pencere 14 günden kısaysa önceki hafta pencerenin dışındadır; eğilim için ayrıca okunur
    const trendDays = windowOf(input) >= TREND_LOOKBACK_DAYS ? withAdherence : buildStats(input, TREND_LOOKBACK_DAYS).filter(hasAdherence);
    const tr = trend(trendDays, input.today);
    ({ weekdayPct, weekendPct } = ww);
    ({ last7Pct, prev7Pct } = tr);
    const candidates = [
      tr.insight,
      ww.insight,
      weakestDay(withAdherence, overallPct, windowOf(input)),
      skippedMeal(withAdherence, labels),
      replacedMeal(withAdherence, labels),
      offPlan(withAdherence, labels),
      neverEaten(withAdherence, labels),
      preferredOption(withAdherence, labels),
      swaps.insight,
    ];
    insights.push(...candidates.filter((i): i is Insight => i !== null));
  }

  const times = logTimes(stats, input);
  if (times) insights.push(times);

  return {
    status: 'ok',
    insights: sortInsights(insights),
    metrics: {
      loggedDays: logging.loggedDays,
      adherenceDays: withAdherence.length,
      overallPct,
      weekdayPct,
      weekendPct,
      last7Pct,
      prev7Pct,
      lastLogDate: logging.lastLogDate,
      longestGapDays: logging.gap,
      swappedRows: swaps.total,
    },
  };
};
