import { useEffect, useMemo, useRef, useState } from 'react';
import { FreeTextWarning } from '@/components/KvkkText';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useConversation } from '@/hooks/useMessages';
import { todayStr } from '@/lib/dates';
import { groupByDay, lastSeenOwnMessageId, MAX_MESSAGE_LENGTH } from '@/lib/messages';
import { cn } from '@/lib/utils';

interface Props {
  me: string;
  dietitianId: string;
  clientId: string;
  /** Boş sohbette gösterilen cümle */
  emptyText: string;
  className?: string;
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

// İki tarafın da kullandığı sohbet: yalnızca metin, canlı güncellenir.
export const Conversation = ({ me, dietitianId, clientId, emptyText, className }: Props) => {
  const { messages, available, loading, sending, send } = useConversation(me, dietitianId, clientId);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => groupByDay(messages, todayStr()), [messages]);
  const seenId = useMemo(() => lastSeenOwnMessageId(messages, me), [messages, me]);

  // Yeni mesajda en alta in
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  const submit = async () => {
    if (sending || !draft.trim()) return;
    if (await send(draft)) setDraft('');
  };

  if (!available) {
    return <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">Mesajlaşma şu an kullanılamıyor. Lütfen daha sonra tekrar deneyin.</p>;
  }

  return (
    <div className={cn('flex flex-col rounded-2xl border border-border bg-card overflow-hidden', className)}>
      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3" aria-live="polite">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          groups.map((group) => (
            <div key={group.date} className="space-y-1.5">
              <p className="text-center text-[11px] text-muted-foreground">{group.label}</p>
              {group.messages.map((m) => {
                const mine = m.sender_id === me;
                return (
                  <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                    <div className={cn('max-w-[82%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words', mine ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-secondary text-foreground rounded-bl-md')}>
                      {m.body}
                    </div>
                    <span className="mt-0.5 px-1 text-[10px] text-muted-foreground">
                      {timeOf(m.created_at)}{m.id === seenId ? ' · Görüldü' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="flex items-end gap-2 border-t border-border p-2"
      >
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Masaüstünde Enter gönderir, Shift+Enter satır atlar; dokunmatik klavyede Enter satır atlar
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
              e.preventDefault();
              submit();
            }
          }}
          maxLength={MAX_MESSAGE_LENGTH}
          rows={1}
          placeholder="Mesaj yazın"
          aria-label="Mesaj"
          className="min-h-[40px] max-h-32 resize-none"
        />
        <Button type="submit" size="icon" disabled={sending || !draft.trim()} aria-label="Gönder" className="shrink-0">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
      {me === clientId && <FreeTextWarning className="px-2 pb-2" />}
    </div>
  );
};
