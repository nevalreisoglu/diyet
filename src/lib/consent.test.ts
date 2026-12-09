import { describe, expect, it } from 'vitest';
import { consentDate, ConsentRow, hasConsent, missingConsents, requiredConsents, resolveConsentStatus } from './consent';

const V = '2026-12-1';
const row = (kind: string, version = V, withdrawn: string | null = null, at = '2026-12-09T10:00:00Z'): ConsentRow => ({ kind, version, accepted_at: at, withdrawn_at: withdrawn });

describe('requiredConsents', () => {
  it('danışandan aydınlatma ve açık rıza, diyetisyenden yalnızca aydınlatma istenir', () => {
    expect(requiredConsents('client')).toEqual(['notice', 'explicit']);
    expect(requiredConsents('dietitian')).toEqual(['notice']);
  });
});

describe('missingConsents', () => {
  it('hiç onay yoksa hepsi eksiktir', () => {
    expect(missingConsents([], 'client', V)).toEqual(['notice', 'explicit']);
  });
  it('ikisi de verilmişse eksik yoktur', () => {
    expect(missingConsents([row('notice'), row('explicit')], 'client', V)).toEqual([]);
  });
  it('yalnızca aydınlatma onaylanmışsa danışanda açık rıza eksiktir, diyetisyende eksik yoktur', () => {
    expect(missingConsents([row('notice')], 'client', V)).toEqual(['explicit']);
    expect(missingConsents([row('notice')], 'dietitian', V)).toEqual([]);
  });
  it('eski sürüme verilen onay yeni sürüm için sayılmaz', () => {
    expect(missingConsents([row('notice', '2026-01-1'), row('explicit', '2026-01-1')], 'client', V)).toEqual(['notice', 'explicit']);
  });
  it('geri alınan rıza sayılmaz; sonradan yeniden verilirse sayılır', () => {
    const withdrawn = row('explicit', V, '2026-12-10T08:00:00Z');
    expect(missingConsents([row('notice'), withdrawn], 'client', V)).toEqual(['explicit']);
    expect(missingConsents([row('notice'), withdrawn, row('explicit', V, null, '2026-12-11T08:00:00Z')], 'client', V)).toEqual([]);
  });
});

describe('hasConsent / consentDate', () => {
  it('geçerli onayın en son tarihini verir', () => {
    const rows = [row('explicit', V, '2026-12-10T00:00:00Z', '2026-12-09T00:00:00Z'), row('explicit', V, null, '2026-12-11T00:00:00Z')];
    expect(hasConsent(rows, 'explicit', V)).toBe(true);
    expect(consentDate(rows, 'explicit', V)).toBe('2026-12-11T00:00:00Z');
    expect(consentDate(rows, 'notice', V)).toBeNull();
  });
});

describe('resolveConsentStatus', () => {
  const base = { published: true, tableAvailable: true, fetched: true, fetchFailed: false, cachedOk: false, missing: [] as ('notice' | 'explicit')[] };
  it('metinler taslakken kimse engellenmez', () => {
    expect(resolveConsentStatus({ ...base, published: false, missing: ['notice', 'explicit'] })).toBe('ok');
  });
  it('tablo henüz yokken kimse engellenmez', () => {
    expect(resolveConsentStatus({ ...base, tableAvailable: false, missing: ['explicit'] })).toBe('ok');
  });
  it('eksik onay varsa onay ekranı gerekir', () => {
    expect(resolveConsentStatus({ ...base, missing: ['explicit'] })).toBe('needed');
  });
  it('onaylar tamamsa geçer', () => {
    expect(resolveConsentStatus(base)).toBe('ok');
  });
  it('yüklenirken önbellekte onay varsa beklemeden geçer, yoksa bekler', () => {
    expect(resolveConsentStatus({ ...base, fetched: false, cachedOk: true })).toBe('ok');
    expect(resolveConsentStatus({ ...base, fetched: false })).toBe('loading');
  });
  it('sunucuya ulaşılamazsa kullanıcı kilitlenmez', () => {
    expect(resolveConsentStatus({ ...base, fetched: false, fetchFailed: true })).toBe('ok');
  });
});
