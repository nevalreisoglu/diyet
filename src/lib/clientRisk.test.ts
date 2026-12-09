import { describe, expect, it } from 'vitest';
import { ClientOverview, computeClientRisk, rankClients } from '@/lib/clientRisk';

const TODAY = '2026-12-09';

const base: ClientOverview = {
  linkId: 'l1',
  clientId: 'c1',
  displayName: 'Ayşe',
  linkedAt: '2026-10-01T09:00:00Z',
  currentWeightKg: 70,
  targetWeightKg: 62,
  targetCalories: 1600,
  lastLogDate: '2026-12-08',
  adherenceLast7: 80,
  adherenceLast7Days: 6,
  adherencePrev7: 82,
  adherencePrev7Days: 7,
  latestWeightKg: 69,
  latestWeightDate: '2026-12-01',
  previousWeightKg: 70,
  previousWeightDate: '2026-11-10',
  hasPlanTomorrow: true,
};

describe('computeClientRisk', () => {
  it('düzenli ilerleyen danışan düşük risklidir', () => {
    expect(computeClientRisk(base, TODAY)).toEqual({ level: 'low', score: 0, signals: [], reason: 'Düzenli ilerliyor' });
  });

  it('3 gündür kayıt yoksa yüksek risk', () => {
    const risk = computeClientRisk({ ...base, lastLogDate: '2026-12-06' }, TODAY);
    expect(risk.level).toBe('high');
    expect(risk.reason).toBe('3 gündür kayıt yok');
  });

  it('2 gün kayıtsızlık sinyal değildir', () => {
    expect(computeClientRisk({ ...base, lastLogDate: '2026-12-07' }, TODAY).level).toBe('low');
  });

  it('uyum 15 puandan fazla düşünce sinyal verir, tam 15 puanda vermez', () => {
    const dropped = computeClientRisk({ ...base, adherenceLast7: 60, adherencePrev7: 82 }, TODAY);
    expect(dropped.level).toBe('medium');
    expect(dropped.reason).toBe('Uyum 22 puan düştü (%82 → %60)');
    expect(computeClientRisk({ ...base, adherenceLast7: 67, adherencePrev7: 82 }, TODAY).level).toBe('low');
  });

  it('yetersiz günle uyum düşüşü yorumlamaz', () => {
    expect(computeClientRisk({ ...base, adherenceLast7: 20, adherenceLast7Days: 1 }, TODAY).level).toBe('low');
  });

  it('kilo hedefin tersine gidiyorsa söyler', () => {
    const risk = computeClientRisk({ ...base, latestWeightKg: 71.2 }, TODAY);
    expect(risk.signals[0].kind).toBe('weight_reverse');
    expect(risk.reason).toBe('Kilo hedefin tersine gidiyor (+1,2 kg)');
    // Kilo almak isteyen danışanda kayıp ters yöndür
    const gain = computeClientRisk({ ...base, targetWeightKg: 75, latestWeightKg: 69 }, TODAY);
    expect(gain.reason).toBe('Kilo hedefin tersine gidiyor (−1 kg)');
  });

  it('kilo 3 haftadır değişmediyse söyler, kısa aralıkta söylemez', () => {
    const stalled = computeClientRisk({ ...base, latestWeightKg: 70.2 }, TODAY);
    expect(stalled.reason).toBe('Kilo 3 haftadır değişmedi');
    expect(stalled.level).toBe('medium');
    expect(computeClientRisk({ ...base, latestWeightKg: 70.2, previousWeightDate: '2026-11-20' }, TODAY).level).toBe('low');
  });

  it('hedefe ulaşmış danışanda sabit kilo sinyal değildir', () => {
    expect(computeClientRisk({ ...base, targetWeightKg: 70, latestWeightKg: 70.1 }, TODAY).level).toBe('low');
  });

  it('yarın için plan yoksa orta risk', () => {
    const risk = computeClientRisk({ ...base, hasPlanTomorrow: false }, TODAY);
    expect(risk.level).toBe('medium');
    expect(risk.reason).toBe('Yarın için plan yok');
  });

  it('gerekçeleri ağırlık sırasıyla tek satırda birleştirir', () => {
    const risk = computeClientRisk({ ...base, hasPlanTomorrow: false, lastLogDate: '2026-11-30', adherenceLast7: 40 }, TODAY);
    expect(risk.level).toBe('high');
    expect(risk.reason).toBe('9 gündür kayıt yok · Uyum 42 puan düştü (%82 → %40) · Yarın için plan yok');
  });

  it('hiç kaydı olmayan yeni danışanı hemen yüksek riskli saymaz', () => {
    const fresh = { ...base, lastLogDate: null, adherenceLast7: null, adherencePrev7: null, latestWeightKg: null, previousWeightKg: null };
    expect(computeClientRisk({ ...fresh, linkedAt: '2026-12-08T10:00:00Z' }, TODAY).level).toBe('medium');
    expect(computeClientRisk({ ...fresh, linkedAt: '2026-11-20T10:00:00Z' }, TODAY).level).toBe('high');
  });
});

describe('rankClients', () => {
  it('riskli danışanı üste alır', () => {
    const ranked = rankClients([
      { ...base, clientId: 'ok', displayName: 'Zeynep' },
      { ...base, clientId: 'plan', displayName: 'Berk', hasPlanTomorrow: false },
      { ...base, clientId: 'gone', displayName: 'Can', lastLogDate: '2026-11-25' },
      { ...base, clientId: 'quiet', displayName: 'Deniz', lastLogDate: '2026-12-05' },
    ], TODAY);
    expect(ranked.map((r) => r.overview.clientId)).toEqual(['gone', 'quiet', 'plan', 'ok']);
    expect(ranked.map((r) => r.risk.level)).toEqual(['high', 'high', 'medium', 'low']);
  });
});
