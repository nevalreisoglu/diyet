// KVKK onayının saf mantığı: kimden ne istenir, geçerli onay var mı.

export type ConsentRole = 'client' | 'dietitian';
export type ConsentKind = 'notice' | 'explicit';

export interface ConsentRow {
  kind: string;
  version: string;
  accepted_at: string;
  withdrawn_at: string | null;
}

/**
 * Danışanın sağlık verisi işlendiği için aydınlatma + açık rıza gerekir.
 * Diyetisyenin kendi sağlık verisi işlenmez; yalnızca aydınlatma metnini okuduğunu onaylar.
 */
export const requiredConsents = (role: ConsentRole): ConsentKind[] =>
  role === 'client' ? ['notice', 'explicit'] : ['notice'];

const isActive = (row: ConsentRow, kind: ConsentKind, version: string) =>
  row.kind === kind && row.version === version && row.withdrawn_at === null;

export const hasConsent = (rows: ConsentRow[], kind: ConsentKind, version: string): boolean =>
  rows.some((r) => isActive(r, kind, version));

/** Bu sürüm için gereken onaylardan eksik olanlar (boşsa her şey tamam) */
export const missingConsents = (rows: ConsentRow[], role: ConsentRole, version: string): ConsentKind[] =>
  requiredConsents(role).filter((kind) => !hasConsent(rows, kind, version));

/** Geçerli (geri alınmamış, güncel sürüm) onayın tarihi; yoksa null */
export const consentDate = (rows: ConsentRow[], kind: ConsentKind, version: string): string | null =>
  rows.filter((r) => isActive(r, kind, version)).map((r) => r.accepted_at).sort().pop() ?? null;

export type ConsentStatus = 'loading' | 'ok' | 'needed';

/**
 * Onay ekranı gösterilsin mi?
 * - Metinler yayımlanmadıysa (taslak) ya da tablo henüz yoksa kimse engellenmez.
 * - Sunucuya ulaşılamadıysa son bilinen durum (bu cihazdaki önbellek) geçerlidir; o da yoksa engellenmez.
 */
export const resolveConsentStatus = (input: {
  published: boolean;
  tableAvailable: boolean;
  fetched: boolean;
  fetchFailed: boolean;
  cachedOk: boolean;
  missing: ConsentKind[];
}): ConsentStatus => {
  if (!input.published || !input.tableAvailable) return 'ok';
  if (input.fetchFailed) return 'ok';
  if (!input.fetched) return input.cachedOk ? 'ok' : 'loading';
  return input.missing.length === 0 ? 'ok' : 'needed';
};
