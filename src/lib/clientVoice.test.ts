import { describe, expect, it } from 'vitest';
import type { Insight } from '@/lib/clientInsights';
import {
  checkinPromptFor, describeCheckin, describeIntake, isIntakeEmpty, parseCheckin, parseIntakeAnswers,
  selfReportInsight, voiceLinesForBrief, weekStartOf, WeeklyCheckin,
} from '@/lib/clientVoice';

const skipped = (meal: Insight['meal']): Insight => ({ kind: 'skipped_meal', text: 'x', severity: 'high', evidence: [], meal });
const checkin = (week_start: string, hardest_meal: WeeklyCheckin['hardest_meal'], reason: WeeklyCheckin['reason'] = null, note: string | null = null): WeeklyCheckin =>
  ({ week_start, hardest_meal, reason, note });

describe('tanışma formu', () => {
  it('bilinmeyen soru ve seçenekleri atar, serbest metni kırpar', () => {
    const answers = parseIntakeAnswers({ work: 'desk', cook: 'robot', dislikes: '  balık  ', goal: 'a'.repeat(500), illness: 'x' });
    expect(answers).toEqual({ work: 'desk', dislikes: 'balık', goal: 'a'.repeat(300) });
  });

  it('bozuk veride boş döner', () => {
    expect(isIntakeEmpty(parseIntakeAnswers(null))).toBe(true);
    expect(isIntakeEmpty(parseIntakeAnswers('metin'))).toBe(true);
    expect(isIntakeEmpty(parseIntakeAnswers({ work: 5 }))).toBe(true);
  });

  it('yanıtları diyetisyen için etiketleriyle sıralar', () => {
    expect(describeIntake({ goal: 'Daha enerjik olmak', work: 'shift', eating_out: '3-5' })).toEqual([
      { id: 'work', label: 'Çalışma düzeni', value: 'Vardiyalı' },
      { id: 'eating_out', label: 'Dışarıda öğün (haftalık)', value: '3–5' },
      { id: 'goal', label: 'Hedefi (kendi cümlesiyle)', value: 'Daha enerjik olmak' },
    ]);
  });
});

describe('haftalık soru', () => {
  it('haftanın pazartesisini bulur', () => {
    expect(weekStartOf('2026-12-09')).toBe('2026-12-07'); // çarşamba
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07'); // pazartesi
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // pazar
  });

  it('hafta başında geçen haftayı, perşembeden itibaren bu haftayı sorar', () => {
    expect(checkinPromptFor('2026-12-09')).toEqual({ weekStart: '2026-11-30', question: 'Geçen hafta en zorlandığın öğün hangisiydi?' });
    expect(checkinPromptFor('2026-12-10')).toEqual({ weekStart: '2026-12-07', question: 'Bu hafta en zorlandığın öğün hangisiydi?' });
    expect(checkinPromptFor('2026-12-13').weekStart).toBe('2026-12-07');
  });

  it('geçersiz öğün ve nedeni boş sayar', () => {
    expect(parseCheckin({ week_start: '2026-12-07', hardest_meal: 'brunch', reason: 'lazy', note: '  ' }))
      .toEqual({ week_start: '2026-12-07', hardest_meal: null, reason: null, note: null });
    expect(parseCheckin({ week_start: '2026-12-07', hardest_meal: 'none', reason: 'no_time', note: 'yoğundum' }).hardest_meal).toBe('none');
  });

  it('yanıtı tek satırda anlatır', () => {
    expect(describeCheckin(checkin('2026-12-07', 'snack2', 'no_time', 'toplantılar'))).toBe('Ara Öğün 2 — zaman yoktu · "toplantılar"');
    expect(describeCheckin(checkin('2026-12-07', 'none'))).toBe('Zorlandığı öğün olmadı');
    expect(describeCheckin(checkin('2026-12-07', null))).toBe('Yanıtlamadı');
    expect(describeCheckin(checkin('2026-12-07', 'snack2'), { snack2: 'İkindi' })).toBe('İkindi');
  });
});

describe('selfReportInsight', () => {
  const TODAY = '2026-12-09';
  const checkins = [
    checkin('2026-11-30', 'snack2', 'no_time'),
    checkin('2026-11-23', 'snack2', 'no_time'),
    checkin('2026-11-16', 'dinner', 'outside'),
    checkin('2026-11-09', 'snack2', 'hungry'),
  ];

  it('atlanan öğün ile zorlandım denen öğün aynıysa tek cümlede söyler', () => {
    const insight = selfReportInsight([skipped('snack2')], checkins, TODAY)!;
    expect(insight.text).toBe('En çok atlanan öğün ile danışanın "en zorlandım" dediği öğün aynı: Ara Öğün 2 (yanıtladığı 4 haftanın 3 haftasında; en sık neden: zaman yoktu).');
    expect(insight.severity).toBe('high');
    expect(insight.evidence.map((e) => e.date)).toEqual(['2026-11-09', '2026-11-23', '2026-11-30']);
  });

  it('farklıysa ikisini yan yana verir', () => {
    const insight = selfReportInsight([skipped('breakfast')], checkins, TODAY)!;
    expect(insight.text).toContain('Danışan en çok Ara Öğün 2 öğününde zorlandığını söylüyor');
    expect(insight.text).toContain('kayıtlarda en çok atlanan öğün ise Kahvaltı');
    expect(insight.severity).toBe('medium');
  });

  it('atlanan öğün örüntüsü yokken yalnızca danışanın söylediğini verir', () => {
    expect(selfReportInsight([], checkins, TODAY)!.text).toMatch(/^Danışan en çok Ara Öğün 2 öğününde zorlandığını söylüyor \(.*\)\.$/);
  });

  it('eski, kapatılmış ya da "zorlanmadım" yanıtlarını saymaz', () => {
    expect(selfReportInsight([skipped('snack2')], [checkin('2026-10-05', 'snack2'), checkin('2026-11-30', null), checkin('2026-11-23', 'none')], TODAY)).toBeNull();
    expect(selfReportInsight([skipped('snack2')], [], TODAY)).toBeNull();
  });
});

describe('voiceLinesForBrief', () => {
  it('form ve son dört haftanın yanıtlarını hazır cümlelere çevirir', () => {
    const lines = voiceLinesForBrief(
      { work: 'desk', dislikes: 'balık' },
      [checkin('2026-11-30', 'dinner', 'outside'), checkin('2026-09-07', 'lunch'), checkin('2026-11-23', null)],
      '2026-12-09',
    );
    expect(lines).toEqual([
      'Çalışma düzeni: Masa başı',
      'Sevmediği / yemediği: balık',
      '2026-11-30 haftası, en zorlandığı öğün: Akşam Yemeği — dışarıdaydım',
    ]);
  });
});
