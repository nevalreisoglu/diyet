import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  CheckinReason, HardestMeal, IntakeAnswers, MAX_CHECKIN_NOTE, WeeklyCheckin,
  checkinPromptFor, parseCheckin, parseIntakeAnswers,
} from '@/lib/clientVoice';
import { addDays, todayStr } from '@/lib/dates';

// Danışan tarafı: tanışma formu ve haftalık tek soru.
// Tablolar henüz kurulmamışsa ya da danışan bir diyetisyene bağlı değilse hiçbir şey sorulmaz.
export const useMyVoice = (userId: string | undefined) => {
  const [linked, setLinked] = useState(false);
  /** null: bilinmiyor / kullanılamıyor; false: form hiç görülmedi; true: dolduruldu ya da atlandı */
  const [intakeSeen, setIntakeSeen] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<IntakeAnswers>({});
  const [checkinDue, setCheckinDue] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const prompt = checkinPromptFor(todayStr());
  const weekStart = prompt.weekStart;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const [link, intake, checkin] = await Promise.all([
        supabase.from('dietitian_clients').select('id, created_at').eq('client_id', userId).eq('status', 'active').limit(1).maybeSingle(),
        supabase.from('client_intake').select('answers').eq('user_id', userId).maybeSingle(),
        supabase.from('weekly_checkins').select('id').eq('user_id', userId).eq('week_start', weekStart).maybeSingle(),
      ]);
      if (cancelled) return;
      const isLinked = !!link.data;
      setLinked(isLinked);
      if (!intake.error) {
        setIntakeSeen(!!intake.data);
        setAnswers(parseIntakeAnswers(intake.data?.answers));
      }
      // Sorulan hafta bitmeden bağlanmış olmalı; yoksa danışan o haftayı diyetisyeniyle geçirmemiştir
      const linkedBeforeWeekEnd = !!link.data && link.data.created_at.slice(0, 10) <= addDays(weekStart, 6);
      setCheckinDue(isLinked && linkedBeforeWeekEnd && !checkin.error && !checkin.data);
    })().catch((error) => console.error('Error loading client voice:', error));
    return () => { cancelled = true; };
  }, [userId, weekStart]);

  const writeIntake = useCallback(async (next: IntakeAnswers, notify: boolean) => {
    if (!userId) return false;
    setSaving(true);
    const clean = parseIntakeAnswers(next);
    const { error } = await supabase
      .from('client_intake')
      .upsert({ user_id: userId, answers: clean, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setSaving(false);
    // Atlama kaydedilemese bile ekran kilitlenmez; form bu oturumda tekrar çıkmaz
    setIntakeSeen(true);
    if (error) {
      console.error('Error saving intake:', error);
      if (notify) toast({ title: 'Kaydedilemedi', description: 'Yanıtların kaydedilemedi, daha sonra Ayarlar\'dan tekrar deneyebilirsin.', variant: 'destructive' });
      return false;
    }
    setAnswers(clean);
    if (notify) toast({ title: 'Kaydedildi', description: 'Yanıtların diyetisyeninle paylaşıldı.' });
    return true;
  }, [userId, toast]);

  const saveIntake = useCallback((next: IntakeAnswers) => writeIntake(next, true), [writeIntake]);
  // Atlanırsa mevcut yanıtlar korunur; satır yoksa boş yanıtla "görüldü" olarak işaretlenir
  const skipIntake = useCallback(() => writeIntake(answers, false), [writeIntake, answers]);

  const writeCheckin = useCallback(async (meal: HardestMeal | null, reason: CheckinReason | null, note: string) => {
    if (!userId) return;
    // Kart hemen kapanır; kayıt arkada yapılır
    setCheckinDue(false);
    const { error } = await supabase.from('weekly_checkins').upsert(
      { user_id: userId, week_start: weekStart, hardest_meal: meal, reason: meal ? reason : null, note: meal && note.trim() ? note.trim().slice(0, MAX_CHECKIN_NOTE) : null },
      { onConflict: 'user_id,week_start' },
    );
    if (error) console.error('Error saving weekly checkin:', error);
    else if (meal) toast({ title: 'Teşekkürler', description: 'Yanıtın diyetisyeninle paylaşıldı.' });
  }, [userId, weekStart, toast]);

  return {
    linked,
    intakeSeen,
    answers,
    saving,
    saveIntake,
    skipIntake,
    checkinDue,
    checkinQuestion: prompt.question,
    submitCheckin: writeCheckin,
    dismissCheckin: () => writeCheckin(null, null, ''),
  };
};

export interface ClientVoice {
  intakeSeen: boolean;
  answers: IntakeAnswers;
  checkins: WeeklyCheckin[];
}

const VOICE_WEEKS = 12;

// Diyetisyen tarafı: danışanın form yanıtları ve son haftaların yanıtları (yalnızca kendi danışanı, RLS)
export const fetchClientVoice = async (clientId: string): Promise<ClientVoice | null> => {
  const [intake, checkins] = await Promise.all([
    supabase.from('client_intake').select('answers').eq('user_id', clientId).maybeSingle(),
    supabase
      .from('weekly_checkins')
      .select('week_start, hardest_meal, reason, note')
      .eq('user_id', clientId)
      .gte('week_start', addDays(todayStr(), -7 * VOICE_WEEKS))
      .order('week_start', { ascending: false }),
  ]);
  // Tablolar henüz kurulmamışsa bölüm hiç gösterilmez
  if (intake.error || checkins.error) return null;
  return {
    intakeSeen: !!intake.data,
    answers: parseIntakeAnswers(intake.data?.answers),
    checkins: (checkins.data ?? []).map(parseCheckin),
  };
};

export const useClientVoice = (clientId: string | undefined) => {
  const [voice, setVoice] = useState<ClientVoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setLoading(true);
    fetchClientVoice(clientId)
      .then((v) => { if (!cancelled) setVoice(v); })
      .catch((error) => console.error('Error fetching client voice:', error))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [clientId]);

  return { voice, loading };
};
