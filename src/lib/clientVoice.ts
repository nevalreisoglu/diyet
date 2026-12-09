import { MealLabels, MealType, mealLabel, mealTypeLabels } from '@/types/nutrition';
import type { Insight } from '@/lib/clientInsights';
import { addDays } from '@/lib/dates';

// Danışanın kendi ağzından gelen bilgi: tanışma formu ve haftalık tek soru.
// Sayıların söylemediği "neden"i taşır; burada yalnızca biçimlenir ve örüntülerle birleştirilir.

// ── Tanışma formu ──

export type IntakeQuestionId = 'work' | 'cook' | 'eating_out' | 'dislikes' | 'hardest_time' | 'goal';

export interface IntakeQuestion {
  id: IntakeQuestionId;
  /** Danışana sorulan soru */
  prompt: string;
  /** Diyetisyen kartındaki kısa başlık */
  label: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export const MAX_INTAKE_TEXT = 300;

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: 'work',
    prompt: 'Günün nasıl geçiyor?',
    label: 'Çalışma düzeni',
    options: [
      { value: 'desk', label: 'Masa başı' },
      { value: 'standing', label: 'Ayakta' },
      { value: 'shift', label: 'Vardiyalı' },
      { value: 'other', label: 'Diğer' },
    ],
  },
  {
    id: 'cook',
    prompt: 'Yemeğini çoğunlukla kim hazırlıyor?',
    label: 'Yemeği hazırlayan',
    options: [
      { value: 'self', label: 'Kendim' },
      { value: 'household', label: 'Evden biri' },
      { value: 'outside', label: 'Dışarıdan' },
      { value: 'mixed', label: 'Karışık' },
    ],
  },
  {
    id: 'eating_out',
    prompt: 'Haftada kaç öğün dışarıda yiyorsun?',
    label: 'Dışarıda öğün (haftalık)',
    options: [
      { value: '0', label: 'Hiç' },
      { value: '1-2', label: '1–2' },
      { value: '3-5', label: '3–5' },
      { value: '6+', label: '6 ve üzeri' },
    ],
  },
  {
    id: 'hardest_time',
    prompt: 'En çok hangi zaman diliminde zorlanıyorsun?',
    label: 'En zorlandığı zaman',
    options: [
      { value: 'morning', label: 'Sabah' },
      { value: 'afternoon', label: 'Öğleden sonra' },
      { value: 'evening', label: 'Akşam' },
      { value: 'night', label: 'Gece' },
      { value: 'weekend', label: 'Hafta sonu' },
    ],
  },
  {
    id: 'dislikes',
    prompt: 'Sevmediğin ya da yemediğin yiyecekler var mı?',
    label: 'Sevmediği / yemediği',
    placeholder: 'Örn. balık, brokoli',
  },
  {
    id: 'goal',
    prompt: 'Hedefini kendi cümlenle yazar mısın?',
    label: 'Hedefi (kendi cümlesiyle)',
    placeholder: 'Örn. Yaza kadar daha hafif ve enerjik hissetmek',
  },
];

export type IntakeAnswers = Partial<Record<IntakeQuestionId, string>>;

// Veritabanından ya da formdan gelen serbest JSON'u bilinen sorular ve seçeneklerle sınırlar
export const parseIntakeAnswers = (raw: unknown): IntakeAnswers => {
  const answers: IntakeAnswers = {};
  if (!raw || typeof raw !== 'object') return answers;
  for (const q of INTAKE_QUESTIONS) {
    const value = (raw as Record<string, unknown>)[q.id];
    if (typeof value !== 'string' || !value.trim()) continue;
    if (q.options) {
      if (q.options.some((o) => o.value === value)) answers[q.id] = value;
    } else {
      answers[q.id] = value.trim().slice(0, MAX_INTAKE_TEXT);
    }
  }
  return answers;
};

export const isIntakeEmpty = (answers: IntakeAnswers) => Object.keys(answers).length === 0;

export const describeIntake = (answers: IntakeAnswers): { id: IntakeQuestionId; label: string; value: string }[] =>
  INTAKE_QUESTIONS.flatMap((q) => {
    const value = answers[q.id];
    if (!value) return [];
    const text = q.options ? q.options.find((o) => o.value === value)?.label : value;
    return text ? [{ id: q.id, label: q.label, value: text }] : [];
  });

// ── Haftalık tek soru ──

export const NO_HARD_MEAL = 'none';
export type HardestMeal = MealType | typeof NO_HARD_MEAL;

export const CHECKIN_REASONS = [
  { value: 'no_time', label: 'Zaman yoktu' },
  { value: 'outside', label: 'Dışarıdaydım' },
  { value: 'no_appetite', label: 'Canım istemedi' },
  { value: 'hungry', label: 'Aç kaldım' },
] as const;

export type CheckinReason = typeof CHECKIN_REASONS[number]['value'];
export const MAX_CHECKIN_NOTE = 200;

export interface WeeklyCheckin {
  week_start: string;
  hardest_meal: HardestMeal | null;
  reason: CheckinReason | null;
  note: string | null;
}

const isMealType = (value: unknown): value is MealType => typeof value === 'string' && value in mealTypeLabels;

export const parseCheckin = (row: { week_start: string; hardest_meal?: unknown; reason?: unknown; note?: unknown }): WeeklyCheckin => ({
  week_start: row.week_start,
  hardest_meal: row.hardest_meal === NO_HARD_MEAL || isMealType(row.hardest_meal) ? (row.hardest_meal as HardestMeal) : null,
  reason: CHECKIN_REASONS.some((r) => r.value === row.reason) ? (row.reason as CheckinReason) : null,
  note: typeof row.note === 'string' && row.note.trim() ? row.note.trim().slice(0, MAX_CHECKIN_NOTE) : null,
});

export const reasonLabel = (reason: CheckinReason | null) => CHECKIN_REASONS.find((r) => r.value === reason)?.label ?? null;

/** Haftanın pazartesi günü (YYYY-MM-DD) */
export const weekStartOf = (date: string) => {
  const weekday = new Date(`${date}T00:00:00`).getDay(); // 0 = pazar
  return addDays(date, -((weekday + 6) % 7));
};

// Hafta yeni başlamışken "bu hafta" sorulmaz: pazartesi–çarşamba geçen hafta, perşembeden itibaren bu hafta sorulur
export const checkinPromptFor = (today: string): { weekStart: string; question: string } => {
  const weekday = new Date(`${today}T00:00:00`).getDay();
  const earlyWeek = weekday >= 1 && weekday <= 3;
  return earlyWeek
    ? { weekStart: addDays(weekStartOf(today), -7), question: 'Geçen hafta en zorlandığın öğün hangisiydi?' }
    : { weekStart: weekStartOf(today), question: 'Bu hafta en zorlandığın öğün hangisiydi?' };
};

export const describeCheckin = (c: WeeklyCheckin, labels?: MealLabels): string => {
  if (!c.hardest_meal) return 'Yanıtlamadı';
  const meal = c.hardest_meal === NO_HARD_MEAL ? 'Zorlandığı öğün olmadı' : mealLabel(c.hardest_meal, labels);
  const reason = reasonLabel(c.reason);
  return `${meal}${reason ? ` — ${reason.toLocaleLowerCase('tr-TR')}` : ''}${c.note ? ` · "${c.note}"` : ''}`;
};

export const CHECKIN_LOOKBACK_WEEKS = 4;

// Danışanın söylediği ile kayıtların gösterdiğini tek cümlede birleştirir
export const selfReportInsight = (insights: Insight[], checkins: WeeklyCheckin[], today: string, labels?: MealLabels): Insight | null => {
  const since = addDays(weekStartOf(today), -7 * CHECKIN_LOOKBACK_WEEKS);
  const answered = checkins.filter((c) => c.week_start >= since && isMealType(c.hardest_meal));
  if (answered.length === 0) return null;

  const counts = new Map<MealType, WeeklyCheckin[]>();
  for (const c of answered) {
    const meal = c.hardest_meal as MealType;
    counts.set(meal, [...(counts.get(meal) ?? []), c]);
  }
  const [reported, weeks] = [...counts.entries()].sort((a, b) => b[1].length - a[1].length)[0];

  const reasonCounts = new Map<CheckinReason, number>();
  weeks.forEach((c) => c.reason && reasonCounts.set(c.reason, (reasonCounts.get(c.reason) ?? 0) + 1));
  const topReason = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const reasonText = topReason ? `; en sık neden: ${reasonLabel(topReason)!.toLocaleLowerCase('tr-TR')}` : '';

  const evidence = weeks
    .map((c) => ({ date: c.week_start, detail: `haftalık yanıt: ${describeCheckin(c, labels)}` }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const skipped = insights.find((i) => i.kind === 'skipped_meal')?.meal ?? null;
  const said = `yanıtladığı ${answered.length} haftanın ${weeks.length} haftasında`;

  if (skipped && skipped === reported) {
    return {
      kind: 'self_report',
      text: `En çok atlanan öğün ile danışanın "en zorlandım" dediği öğün aynı: ${mealLabel(reported, labels)} (${said}${reasonText}).`,
      severity: 'high',
      evidence,
    };
  }
  return {
    kind: 'self_report',
    text: skipped
      ? `Danışan en çok ${mealLabel(reported, labels)} öğününde zorlandığını söylüyor (${said}${reasonText}); kayıtlarda en çok atlanan öğün ise ${mealLabel(skipped, labels)}.`
      : `Danışan en çok ${mealLabel(reported, labels)} öğününde zorlandığını söylüyor (${said}${reasonText}).`,
    severity: 'medium',
    evidence,
  };
};

// Görüşme özeti için: form ve son haftaların yanıtları hazır cümleler olarak
export const voiceLinesForBrief = (answers: IntakeAnswers, checkins: WeeklyCheckin[], today: string, labels?: MealLabels): string[] => {
  const since = addDays(weekStartOf(today), -7 * CHECKIN_LOOKBACK_WEEKS);
  return [
    ...describeIntake(answers).map((a) => `${a.label}: ${a.value}`),
    ...checkins
      .filter((c) => c.week_start >= since && c.hardest_meal)
      .sort((a, b) => a.week_start.localeCompare(b.week_start))
      .map((c) => `${c.week_start} haftası, en zorlandığı öğün: ${describeCheckin(c, labels)}`),
  ];
};
