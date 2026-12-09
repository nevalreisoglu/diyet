import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  belongsToConversation, ChatMessage, cleanMessageBody, CONVERSATION_PAGE_SIZE, countUnread, mergeMessages, unreadBySender,
} from '@/lib/messages';
import { notifyNewMessage } from '@/lib/pushClient';

const COLUMNS = 'id, dietitian_id, client_id, sender_id, body, created_at, read_at';

// messages tablosu henüz eklenmemiş veritabanında mesajlaşma sessizce kapalı kalır
const isMissingTable = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === '42P01' || error.code === 'PGRST205' || /messages/.test(error.message ?? '') && /does not exist|schema cache/.test(error.message ?? ''));

let channelSeq = 0;

/** Bir diyetisyen–danışan çiftinin sohbeti. `me` iki taraftan biridir. */
export const useConversation = (me: string | undefined, dietitianId: string | undefined, clientId: string | undefined) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const other = me && me === dietitianId ? clientId : dietitianId;
  const otherRef = useRef(other);
  otherRef.current = other;

  // Açık sohbette bana gelenler okundu sayılır; sekme arka plandayken işaretlenmez
  const markRead = useCallback(async () => {
    if (!otherRef.current || document.visibilityState !== 'visible') return;
    await supabase.rpc('mark_messages_read', { p_other: otherRef.current });
  }, []);

  const refetch = useCallback(async () => {
    if (!me || !dietitianId || !clientId) return;
    const { data, error } = await supabase
      .from('messages')
      .select(COLUMNS)
      .eq('dietitian_id', dietitianId)
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(CONVERSATION_PAGE_SIZE);
    if (error) {
      if (isMissingTable(error)) setAvailable(false);
      else console.error('Fetch messages failed:', error);
      setLoading(false);
      return;
    }
    const rows = (data ?? []) as ChatMessage[];
    setAvailable(true);
    setMessages((current) => mergeMessages(current, rows));
    setLoading(false);
    if (countUnread(rows, me) > 0) markRead();
  }, [me, dietitianId, clientId, markRead]);

  useEffect(() => {
    setMessages([]);
    setLoading(true);
    if (!me || !dietitianId || !clientId) {
      setLoading(false);
      return;
    }
    refetch();

    // Canlı güncelleme: yeni mesajlar ve okundu işaretleri. RLS yalnızca kendi sohbetlerimi gönderir.
    const channel = supabase
      .channel(`messages:${dietitianId}:${clientId}:${++channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `client_id=eq.${clientId}` }, (payload) => {
        const row = payload.new as ChatMessage | undefined;
        if (!row?.id || !belongsToConversation(row, dietitianId, clientId)) return;
        setMessages((current) => mergeMessages(current, [row]));
        if (payload.eventType === 'INSERT' && row.sender_id !== me) markRead();
      })
      .subscribe();

    // Canlı bağlantı koptuysa ya da sekme arka plandaysa, geri dönünce tazele
    const onVisible = () => { if (document.visibilityState === 'visible') refetch(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [me, dietitianId, clientId, refetch, markRead]);

  const send = useCallback(async (raw: string): Promise<boolean> => {
    const body = cleanMessageBody(raw);
    if (!body || !me || !dietitianId || !clientId || !other) return false;
    setSending(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({ dietitian_id: dietitianId, client_id: clientId, sender_id: me, body })
        .select(COLUMNS)
        .single();
      if (error) {
        // RLS reddi: aradaki bağ kaldırılmış
        const unlinked = error.code === '42501';
        toast({
          title: 'Mesaj gönderilemedi',
          description: unlinked ? 'Aranızdaki bağlantı kaldırıldığı için yeni mesaj gönderilemiyor.' : 'Lütfen tekrar deneyin.',
          variant: 'destructive',
        });
        return false;
      }
      setMessages((current) => mergeMessages(current, [data as ChatMessage]));
      notifyNewMessage(other);
      return true;
    } finally {
      setSending(false);
    }
  }, [me, dietitianId, clientId, other, toast]);

  return { messages, available, loading, sending, send };
};

/** Bana gelen okunmamış mesajlar: toplam ve gönderene göre. Rozetler için. */
export const useUnreadMessages = (userId: string | undefined) => {
  const [total, setTotal] = useState(0);
  const [bySender, setBySender] = useState<Map<string, number>>(new Map());

  const refetch = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('messages')
      .select('sender_id, read_at')
      .is('read_at', null)
      .neq('sender_id', userId)
      .limit(500);
    if (error) return;
    const counts = unreadBySender(data ?? [], userId);
    setBySender(counts);
    setTotal([...counts.values()].reduce((a, b) => a + b, 0));
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setTotal(0);
      setBySender(new Map());
      return;
    }
    refetch();
    const channel = supabase
      .channel(`messages-unread:${userId}:${++channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => { refetch(); })
      .subscribe();
    const onVisible = () => { if (document.visibilityState === 'visible') refetch(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, refetch]);

  return { total, bySender };
};
