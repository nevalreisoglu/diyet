import { describe, expect, it } from 'vitest';
import { ConsentRow, consentSince, consentState, latestConsent, photosAllowed, resolveConsentStatus } from './consent';
import { buildKvkkConsent, buildKvkkNotice, KVKK_GENERIC_VARS, kvkkVarsFor } from '@/content/kvkk';

const V = '1.0';
const row = (at: string, over: Partial<ConsentRow> = {}): ConsentRow => ({
  text_version: V, consent_processing: true, consent_transfer: true, consent_photos: false, accepted_at: at, withdrawn_at: null, ...over,
});

describe('consentState', () => {
  it('hiç onay yoksa rıza yoktur', () => {
    expect(consentState([], V)).toBe('none');
  });
  it('güncel versiyona verilmiş onay geçerlidir', () => {
    expect(consentState([row('2026-12-10T10:00:00Z')], V)).toBe('valid');
  });
  it('metin versiyonu değişince yeniden onay gerekir', () => {
    expect(consentState([row('2026-12-10T10:00:00Z', { text_version: '0.9' })], V)).toBe('outdated');
    expect(consentState([row('2026-12-10T10:00:00Z', { text_version: '0.9' }), row('2026-12-11T10:00:00Z')], V)).toBe('valid');
  });
  it('geri alınan rıza hesabı kilitler', () => {
    expect(consentState([row('2026-12-10T10:00:00Z', { withdrawn_at: '2026-12-12T10:00:00Z' })], V)).toBe('withdrawn');
  });
});

describe('fotoğraf rızası', () => {
  it('en son satır geçerlidir: açılıp kapatılabilir', () => {
    const rows = [row('2026-12-10T10:00:00Z'), row('2026-12-11T10:00:00Z', { consent_photos: true })];
    expect(photosAllowed(rows, V)).toBe(true);
    expect(photosAllowed([...rows, row('2026-12-12T10:00:00Z')], V)).toBe(false);
    expect(latestConsent(rows)?.accepted_at).toBe('2026-12-11T10:00:00Z');
  });
  it('geçerli rıza yoksa fotoğraf rızası da yoktur', () => {
    expect(photosAllowed([row('2026-12-10T10:00:00Z', { consent_photos: true, text_version: '0.9' })], V)).toBe(false);
    expect(photosAllowed([row('2026-12-10T10:00:00Z', { consent_photos: true, withdrawn_at: '2026-12-11T10:00:00Z' })], V)).toBe(false);
  });
});

describe('consentSince', () => {
  it('zorunlu rızalar ilk onay tarihini, fotoğraf rızası son değişiklik tarihini gösterir', () => {
    const rows = [
      row('2026-12-10T10:00:00Z', { consent_photos: true }),
      row('2026-12-11T10:00:00Z'),
      row('2026-12-12T10:00:00Z', { consent_photos: true }),
      row('2026-12-13T10:00:00Z', { consent_photos: true }),
    ];
    expect(consentSince(rows, V, 'consent_processing')).toBe('2026-12-10T10:00:00Z');
    expect(consentSince(rows, V, 'consent_photos')).toBe('2026-12-12T10:00:00Z');
    expect(consentSince([], V, 'consent_processing')).toBeNull();
  });
});

describe('resolveConsentStatus', () => {
  const base = { ready: true, tableAvailable: true, fetched: true, fetchFailed: false, cachedOk: false, state: 'valid' as const };
  it('sabitler doldurulmadıysa ya da tablo yoksa kimse engellenmez', () => {
    expect(resolveConsentStatus({ ...base, ready: false, state: 'none' })).toBe('ok');
    expect(resolveConsentStatus({ ...base, tableAvailable: false, state: 'none' })).toBe('ok');
  });
  it('rıza yoksa ya da eskiyse rıza akışı gerekir', () => {
    expect(resolveConsentStatus({ ...base, state: 'none' })).toBe('needed');
    expect(resolveConsentStatus({ ...base, state: 'outdated' })).toBe('needed');
  });
  it('geçerli rıza geçer, geri alınmış rıza kilitler', () => {
    expect(resolveConsentStatus(base)).toBe('ok');
    expect(resolveConsentStatus({ ...base, state: 'withdrawn' })).toBe('locked');
  });
  it('yüklenirken önbellekte onay varsa beklemeden geçer, yoksa bekler', () => {
    expect(resolveConsentStatus({ ...base, fetched: false, cachedOk: true })).toBe('ok');
    expect(resolveConsentStatus({ ...base, fetched: false })).toBe('loading');
  });
  it('sunucuya ulaşılamazsa kullanıcı kilitlenmez', () => {
    expect(resolveConsentStatus({ ...base, fetched: false, fetchFailed: true, state: 'none' })).toBe('ok');
  });
});

describe('metinler', () => {
  it('diyetisyen bilgisi metne basılır; bilinmiyorsa genel ifade kullanılır', () => {
    const text = JSON.stringify(buildKvkkNotice(kvkkVarsFor({ displayName: 'Dyt. Deniz', contactInfo: 'deniz@example.com' })));
    expect(text).toContain('diyetisyeninizdir: Dyt. Deniz (deniz@example.com).');
    const generic = JSON.stringify(buildKvkkNotice(kvkkVarsFor(null)));
    expect(generic).toContain(KVKK_GENERIC_VARS.diyetisyenAd);
    expect(generic).not.toContain('{{');
  });
  it('açık rıza beyanında iki zorunlu, bir isteğe bağlı onay vardır', () => {
    const consent = buildKvkkConsent();
    expect(consent.items.map((i) => [i.key, i.required])).toEqual([['processing', true], ['transfer', true], ['photos', false]]);
  });
});
