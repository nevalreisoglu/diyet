// Diyetisyen panelinde "kime bakmalıyım" sorusunun cevabı: dietitian_client_overview() çıktısından
// risk düzeyi ve tek satırlık gerekçe üretir. Sayılar veritabanından hazır gelir; burada yalnızca yorumlanır.

export type RiskLevel = 'high' | 'medium' | 'low';

export const riskLabels: Record<RiskLevel, string> = { high: 'yüksek', medium: 'orta', low: 'düşük' };

export interface ClientOverview {
  linkId: string;
  clientId: string;
  displayName: string | null;
  linkedAt: string;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  targetCalories: number | null;
  lastLogDate: string | null;
  adherenceLast7: number | null;
  adherenceLast7Days: number;
  adherencePrev7: number | null;
  adherencePrev7Days: number;
  latestWeightKg: number | null;
  latestWeightDate: string | null;
  previousWeightKg: number | null;
  previousWeightDate: string | null;
  hasPlanTomorrow: boolean;
}

export type RiskSignalKind = 'no_log' | 'adherence_drop' | 'weight_reverse' | 'weight_stalled' | 'no_plan_tomorrow';

export interface RiskSignal {
  kind: RiskSignalKind;
  weight: number;
  text: string;
}

export interface ClientRisk {
  level: RiskLevel;
  score: number;
  signals: RiskSignal[];
  /** Listede gösterilecek tek satır */
  reason: string;
}

export const NO_LOG_DAYS = 3;
export const ADHERENCE_DROP_POINTS = 15;
export const STALL_DAYS = 21;
const STALL_KG = 0.5;
const MIN_ADHERENCE_DAYS = 2;

const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000);
const kg = (value: number) => `${Math.round(Math.abs(value) * 10) / 10} kg`.replace('.', ',');

export const computeClientRisk = (o: ClientOverview, today: string): ClientRisk => {
  const signals: RiskSignal[] = [];

  if (!o.lastLogDate) {
    // Yeni bağlanan danışan henüz başlamamış olabilir; birkaç gün geçtiyse sinyal güçlenir
    const sinceLink = daysBetween(o.linkedAt.slice(0, 10), today);
    signals.push({ kind: 'no_log', weight: sinceLink >= NO_LOG_DAYS ? 3 : 1, text: 'Henüz hiç kayıt yok' });
  } else {
    const since = daysBetween(o.lastLogDate, today);
    if (since >= NO_LOG_DAYS) signals.push({ kind: 'no_log', weight: since >= 7 ? 4 : 3, text: `${since} gündür kayıt yok` });
  }

  if (
    o.adherenceLast7 !== null && o.adherencePrev7 !== null
    && o.adherenceLast7Days >= MIN_ADHERENCE_DAYS && o.adherencePrev7Days >= MIN_ADHERENCE_DAYS
  ) {
    const drop = o.adherencePrev7 - o.adherenceLast7;
    if (drop > ADHERENCE_DROP_POINTS) {
      signals.push({ kind: 'adherence_drop', weight: drop >= 30 ? 3 : 2, text: `Uyum ${drop} puan düştü (%${o.adherencePrev7} → %${o.adherenceLast7})` });
    }
  }

  if (o.latestWeightKg !== null && o.previousWeightKg !== null && o.latestWeightDate && o.previousWeightDate) {
    const change = o.latestWeightKg - o.previousWeightKg;
    const span = daysBetween(o.previousWeightDate, o.latestWeightDate);
    // Hedef yönü: hedef kilo önceki ölçümün altındaysa vermek, üstündeyse almak isteniyor
    const goal = o.targetWeightKg === null ? 0 : Math.sign(o.targetWeightKg - o.previousWeightKg);
    if (goal !== 0 && Math.sign(change) === -goal && Math.abs(change) >= STALL_KG) {
      signals.push({ kind: 'weight_reverse', weight: 2, text: `Kilo hedefin tersine gidiyor (${change > 0 ? '+' : '−'}${kg(change)})` });
    } else if (Math.abs(change) < STALL_KG && span >= STALL_DAYS && (o.targetWeightKg === null || Math.abs(o.targetWeightKg - o.latestWeightKg) >= STALL_KG)) {
      signals.push({ kind: 'weight_stalled', weight: 1, text: `Kilo ${Math.floor(span / 7)} haftadır değişmedi` });
    }
  }

  if (!o.hasPlanTomorrow) signals.push({ kind: 'no_plan_tomorrow', weight: 1, text: 'Yarın için plan yok' });

  signals.sort((a, b) => b.weight - a.weight);
  const score = signals.reduce((s, x) => s + x.weight, 0);
  return {
    level: score >= 3 ? 'high' : score >= 1 ? 'medium' : 'low',
    score,
    signals,
    reason: signals.length > 0 ? signals.map((s) => s.text).join(' · ') : 'Düzenli ilerliyor',
  };
};

export interface RankedClient {
  overview: ClientOverview;
  risk: ClientRisk;
}

// Riskli danışan üstte; eşit puanda en uzun süredir kayıt girmeyen önce gelir
export const rankClients = (overviews: ClientOverview[], today: string): RankedClient[] =>
  overviews
    .map((overview) => ({ overview, risk: computeClientRisk(overview, today) }))
    .sort((a, b) =>
      b.risk.score - a.risk.score
      || (a.overview.lastLogDate ?? '').localeCompare(b.overview.lastLogDate ?? '')
      || (a.overview.displayName ?? '').localeCompare(b.overview.displayName ?? '', 'tr'));
