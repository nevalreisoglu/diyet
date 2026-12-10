// KVKK açık rızasının saf mantığı: geçerli rıza var mı, hesap kilitli mi, fotoğraf rızası açık mı.
// Her onay ayrı bir satırdır; en son satır güncel durumu gösterir. Geri alınan rıza hesabı kilitler.

export interface ConsentRow {
  text_version: string;
  consent_processing: boolean;
  consent_transfer: boolean;
  consent_photos: boolean;
  accepted_at: string;
  withdrawn_at: string | null;
}

export type ConsentState =
  /** Hiç onay yok */
  | 'none'
  /** Onay var ama eski metin versiyonuna verilmiş */
  | 'outdated'
  /** Güncel versiyona verilmiş, geri alınmamış onay */
  | 'valid'
  /** Rıza geri alındı: hesap kilitli */
  | 'withdrawn';

export const latestConsent = <T extends ConsentRow>(rows: T[]): T | null =>
  rows.reduce<T | null>((latest, row) => (!latest || row.accepted_at > latest.accepted_at ? row : latest), null);

export const consentState = (rows: ConsentRow[], version: string): ConsentState => {
  if (rows.some((r) => r.withdrawn_at !== null)) return 'withdrawn';
  const latest = latestConsent(rows);
  if (!latest) return 'none';
  if (latest.text_version !== version) return 'outdated';
  return latest.consent_processing && latest.consent_transfer ? 'valid' : 'none';
};

/** Geçerli rıza içinde fotoğraf rızası açık mı */
export const photosAllowed = (rows: ConsentRow[], version: string): boolean =>
  consentState(rows, version) === 'valid' && latestConsent(rows)?.consent_photos === true;

export type ConsentField = 'consent_processing' | 'consent_transfer' | 'consent_photos';

/**
 * Bir rızanın bugünkü değerini aldığı tarih: güncel versiyondaki satırlarda,
 * değerin kesintisiz olarak şimdiki haliyle kaldığı en eski onay. Geçerli rıza yoksa null.
 */
export const consentSince = (rows: ConsentRow[], version: string, field: ConsentField): string | null => {
  if (consentState(rows, version) !== 'valid') return null;
  const current = rows.filter((r) => r.text_version === version).sort((a, b) => (a.accepted_at < b.accepted_at ? 1 : -1));
  const value = current[0][field];
  let since = current[0].accepted_at;
  for (const row of current) {
    if (row[field] !== value) break;
    since = row.accepted_at;
  }
  return since;
};

export type ConsentStatus = 'loading' | 'ok' | 'needed' | 'locked';

/**
 * Hangi ekran gösterilsin?
 * - Sabitler doldurulmadıysa ya da tablo henüz yoksa kimse engellenmez.
 * - Sunucuya ulaşılamadıysa son bilinen durum (bu cihazdaki önbellek) geçerlidir; o da yoksa engellenmez.
 */
export const resolveConsentStatus = (input: {
  ready: boolean;
  tableAvailable: boolean;
  fetched: boolean;
  fetchFailed: boolean;
  cachedOk: boolean;
  state: ConsentState;
}): ConsentStatus => {
  if (!input.ready || !input.tableAvailable) return 'ok';
  if (input.fetchFailed) return 'ok';
  if (!input.fetched) return input.cachedOk ? 'ok' : 'loading';
  if (input.state === 'withdrawn') return 'locked';
  return input.state === 'valid' ? 'ok' : 'needed';
};
