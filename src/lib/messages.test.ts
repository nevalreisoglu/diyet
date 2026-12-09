import { describe, expect, it } from 'vitest';
import {
  badgeText, belongsToConversation, ChatMessage, cleanMessageBody, countUnread, dayLabel, groupByDay,
  lastSeenOwnMessageId, MAX_MESSAGE_LENGTH, mergeMessages, unreadBySender,
} from './messages';

const D = 'dietitian';
const C = 'client';
const local = (date: string, time: string) => new Date(`${date}T${time}`).toISOString();
const msg = (id: string, sender: string, at: string, read = false, body = 'x'): ChatMessage => ({
  id, dietitian_id: D, client_id: C, sender_id: sender, body, created_at: at, read_at: read ? at : null,
});

describe('cleanMessageBody', () => {
  it('boşlukları kırpar', () => expect(cleanMessageBody('  merhaba \n')).toBe('merhaba'));
  it('boş mesajı reddeder', () => {
    expect(cleanMessageBody('')).toBeNull();
    expect(cleanMessageBody('  \n ')).toBeNull();
  });
  it('sınırı aşan mesajı reddeder, sınırdakini kabul eder', () => {
    expect(cleanMessageBody('a'.repeat(MAX_MESSAGE_LENGTH))).toHaveLength(MAX_MESSAGE_LENGTH);
    expect(cleanMessageBody('a'.repeat(MAX_MESSAGE_LENGTH + 1))).toBeNull();
  });
});

describe('mergeMessages', () => {
  const a = msg('a', D, local('2026-12-09', '10:00:00'));
  const b = msg('b', C, local('2026-12-09', '10:05:00'));
  it('yeni mesajı zamana göre sıralı ekler', () => {
    expect(mergeMessages([b], [a]).map((m) => m.id)).toEqual(['a', 'b']);
  });
  it('aynı mesaj iki kez gelirse (kendi eklemem + canlı olay) tekilleştirir', () => {
    expect(mergeMessages([a, b], [b])).toHaveLength(2);
  });
  it('okundu güncellemesini mevcut mesaja işler', () => {
    const merged = mergeMessages([a], [{ ...a, read_at: local('2026-12-09', '10:01:00') }]);
    expect(merged).toHaveLength(1);
    expect(merged[0].read_at).not.toBeNull();
  });
});

describe('okunmamış sayımı', () => {
  const list = [msg('1', D, 't1'), msg('2', D, 't2', true), msg('3', C, 't3'), msg('4', 'other', 't4')];
  it('yalnızca bana gelen okunmamışları sayar', () => {
    expect(countUnread(list, C)).toBe(2);
    expect(countUnread(list, D)).toBe(2);
  });
  it('gönderene göre ayırır', () => {
    const counts = unreadBySender(list, D);
    expect(counts.get(C)).toBe(1);
    expect(counts.get('other')).toBe(1);
    expect(counts.has(D)).toBe(false);
  });
});

describe('gün ayraçları', () => {
  it('bugün, dün ve eski tarihleri adlandırır', () => {
    expect(dayLabel('2026-12-09', '2026-12-09')).toBe('Bugün');
    expect(dayLabel('2026-12-08', '2026-12-09')).toBe('Dün');
    expect(dayLabel('2026-12-01', '2026-12-09')).toBe('1 Aralık');
    expect(dayLabel('2025-12-31', '2026-01-02')).toBe('31 Aralık 2025');
  });
  it('mesajları güne göre gruplar', () => {
    const groups = groupByDay([
      msg('1', D, local('2026-12-08', '09:00:00')),
      msg('2', C, local('2026-12-08', '21:00:00')),
      msg('3', D, local('2026-12-09', '08:00:00')),
    ], '2026-12-09');
    expect(groups.map((g) => [g.label, g.messages.length])).toEqual([['Dün', 2], ['Bugün', 1]]);
  });
});

describe('lastSeenOwnMessageId', () => {
  it('karşı tarafın gördüğü son kendi mesajımı bulur', () => {
    const list = [msg('1', D, 't1', true), msg('2', C, 't2', true), msg('3', D, 't3', true), msg('4', D, 't4')];
    expect(lastSeenOwnMessageId(list, D)).toBe('3');
    expect(lastSeenOwnMessageId(list, C)).toBe('2');
    expect(lastSeenOwnMessageId([msg('1', D, 't1')], D)).toBeNull();
  });
});

describe('yardımcılar', () => {
  it('sohbete ait olmayan mesajı ayırır', () => {
    expect(belongsToConversation(msg('1', D, 't'), D, C)).toBe(true);
    expect(belongsToConversation(msg('1', D, 't'), D, 'başka')).toBe(false);
  });
  it('rozet metni 9 üstünü kısaltır', () => {
    expect(badgeText(3)).toBe('3');
    expect(badgeText(12)).toBe('9+');
  });
});
