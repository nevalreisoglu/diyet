// Mesajlaşmanın saf mantığı: metin temizliği, sıralama, gün ayraçları, okunmamış sayımı.
import { toDateStr } from '@/lib/dates';

export const MAX_MESSAGE_LENGTH = 2000;
export const CONVERSATION_PAGE_SIZE = 200;

export interface ChatMessage {
  id: string;
  dietitian_id: string;
  client_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

/** Gönderilecek metin: baştaki/sondaki boşluk atılır; boşsa ya da çok uzunsa null */
export const cleanMessageBody = (raw: string): string | null => {
  const body = raw.trim();
  if (!body || body.length > MAX_MESSAGE_LENGTH) return null;
  return body;
};

/** Listeye mesaj ekler ya da (aynı id varsa) günceller; zamana göre sıralı tutar */
export const mergeMessages = (list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, { ...byId.get(m.id), ...m });
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
};

export const belongsToConversation = (m: Pick<ChatMessage, 'dietitian_id' | 'client_id'>, dietitianId: string, clientId: string) =>
  m.dietitian_id === dietitianId && m.client_id === clientId;

/** Bana gelen ve henüz okunmamış mesaj sayısı */
export const countUnread = (messages: Pick<ChatMessage, 'sender_id' | 'read_at'>[], me: string): number =>
  messages.filter((m) => m.sender_id !== me && m.read_at === null).length;

/** Okunmamışları gönderene göre sayar (diyetisyen panelinde danışan başına rozet) */
export const unreadBySender = (messages: Pick<ChatMessage, 'sender_id' | 'read_at'>[], me: string): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const m of messages) {
    if (m.sender_id === me || m.read_at !== null) continue;
    counts.set(m.sender_id, (counts.get(m.sender_id) ?? 0) + 1);
  }
  return counts;
};

export const dayLabel = (date: string, today: string): string => {
  if (date === today) return 'Bugün';
  const d = new Date(`${date}T00:00:00`);
  const t = new Date(`${today}T00:00:00`);
  if (Math.round((t.getTime() - d.getTime()) / 86400000) === 1) return 'Dün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(d.getFullYear() !== t.getFullYear() ? { year: 'numeric' } : {}) });
};

export interface MessageDayGroup {
  date: string;
  label: string;
  messages: ChatMessage[];
}

/** Mesajları yerel güne göre gruplar (sohbette gün ayraçları) */
export const groupByDay = (messages: ChatMessage[], today: string): MessageDayGroup[] => {
  const groups: MessageDayGroup[] = [];
  for (const m of messages) {
    const date = toDateStr(new Date(m.created_at));
    const last = groups[groups.length - 1];
    if (last && last.date === date) last.messages.push(m);
    else groups.push({ date, label: dayLabel(date, today), messages: [m] });
  }
  return groups;
};

/** Karşı tarafın gördüğü son kendi mesajım ("Görüldü" yalnızca onun altında gösterilir) */
export const lastSeenOwnMessageId = (messages: ChatMessage[], me: string): string | null => {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].sender_id === me && messages[i].read_at !== null) return messages[i].id;
  }
  return null;
};

export const badgeText = (count: number): string => (count > 9 ? '9+' : String(count));
