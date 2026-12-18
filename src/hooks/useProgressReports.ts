import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';
import { fetchInsightInput } from '@/hooks/useClientInsights';
import { computeClientInsights, dailyAdherence } from '@/lib/clientInsights';
import { addDays } from '@/lib/dates';
import {
  buildReportSnapshot, MAX_REPORT_GOAL, MAX_REPORT_NOTE, parseReportSnapshot, periodDayCount, ReportSnapshot,
} from '@/lib/progressReport';

export interface ProgressReport {
  id: string;
  client_id: string;
  period_start: string;
  period_end: string;
  snapshot: ReportSnapshot;
  dietitian_note: string | null;
  next_goal: string | null;
  published_at: string | null;
  created_at: string;
}

const COLUMNS = 'id, client_id, period_start, period_end, snapshot, dietitian_note, next_goal, published_at, created_at';

interface ReportRow {
  id: string;
  client_id: string;
  period_start: string;
  period_end: string;
  snapshot: unknown;
  dietitian_note: string | null;
  next_goal: string | null;
  published_at: string | null;
  created_at: string;
}

// Anlık görüntüsü okunamayan satırlar listeye alınmaz
const toReports = (rows: ReportRow[] | null): ProgressReport[] =>
  (rows ?? []).flatMap((r) => {
    const snapshot = parseReportSnapshot(r.snapshot);
    return snapshot ? [{ ...r, snapshot }] : [];
  });

// Danışanın ilk kaydının (öğün, su ya da egzersiz) tarihi; hiç kaydı yoksa null
export const fetchFirstRecordDate = async (clientId: string): Promise<string | null> => {
  const [meals, water, exercise] = await Promise.all([
    supabase.from('meals').select('meal_date').eq('user_id', clientId).order('meal_date').limit(1),
    supabase.from('water_intake').select('intake_date').eq('user_id', clientId).order('intake_date').limit(1),
    supabase.from('exercise_log').select('exercise_date').eq('user_id', clientId).order('exercise_date').limit(1),
  ]);
  const dates = [meals.data?.[0]?.meal_date, water.data?.[0]?.intake_date, exercise.data?.[0]?.exercise_date]
    .filter((d): d is string => typeof d === 'string');
  return dates.length > 0 ? dates.sort()[0] : null;
};

export const useFirstRecordDate = (clientId: string | undefined) => {
  const [date, setDate] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setLoaded(false);
    fetchFirstRecordDate(clientId)
      .then((d) => { if (!cancelled) setDate(d); })
      .catch((e) => console.error('First record date error:', e))
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [clientId]);

  return { firstRecordDate: date, loaded };
};

// Dönemin verisinden anlık görüntü üretir. Sayılar burada (kodda) hesaplanır.
const computeSnapshot = async (dietitianId: string, clientId: string, start: string, end: string): Promise<ReportSnapshot> => {
  const windowDays = periodDayCount(start, end);
  const [input, measurements, profiles] = await Promise.all([
    // Hesap "bugün"ü saymaz; dönemin son günü dahil olsun diye bir gün sonrası verilir
    fetchInsightInput(clientId, addDays(end, 1), windowDays),
    supabase
      .from('body_measurements')
      .select('measured_at, weight_kg, body_fat_pct, muscle_mass_kg')
      .eq('user_id', clientId)
      .gte('measured_at', addDays(start, -90))
      .lte('measured_at', end)
      .order('measured_at'),
    supabase.from('profiles').select('user_id, display_name').in('user_id', [clientId, dietitianId]),
  ]);
  if (measurements.error) throw measurements.error;
  const nameOf = (id: string) => (profiles.data ?? []).find((p) => p.user_id === id)?.display_name ?? null;
  // Dönemden sonraki gün (end + 1) henüz yaşanmamış olabilir; o günün kayıtları hesaba girmez
  const periodInput = { ...input, days: input.days.filter((d) => d.date <= end) };
  return buildReportSnapshot({
    clientName: nameOf(clientId),
    dietitianName: nameOf(dietitianId),
    periodStart: start,
    periodEnd: end,
    measurements: (measurements.data ?? []).map((m) => ({
      measured_at: m.measured_at,
      weight_kg: m.weight_kg === null ? null : Number(m.weight_kg),
      body_fat_pct: m.body_fat_pct === null ? null : Number(m.body_fat_pct),
      muscle_mass_kg: m.muscle_mass_kg === null ? null : Number(m.muscle_mass_kg),
    })),
    days: dailyAdherence(periodInput),
    insights: computeClientInsights(periodInput),
  });
};

// Diyetisyen tarafı: bir danışanın raporları (taslak ve yayımlanmış)
export const useProgressReports = (dietitianId: string | undefined, clientId: string | undefined) => {
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!dietitianId || !clientId) return;
    const { data, error } = await supabase
      .from('progress_reports')
      .select(COLUMNS)
      .eq('dietitian_id', dietitianId)
      .eq('client_id', clientId)
      .order('period_end', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) {
      // Tablo henüz kurulmamışsa sekme açıklama gösterir
      console.error('Error fetching progress reports:', error);
      setAvailable(false);
    } else {
      setAvailable(true);
      setReports(toReports(data));
    }
    setLoading(false);
  }, [dietitianId, clientId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const run = async <T,>(label: string, fn: () => Promise<T>): Promise<T | null> => {
    setWorking(true);
    try {
      return await fn();
    } catch (error) {
      console.error(`${label} failed:`, error);
      toast({ title: 'Hata', description: `${label} başarısız oldu.`, variant: 'destructive' });
      return null;
    } finally {
      setWorking(false);
    }
  };

  const createDraft = (start: string, end: string) => run('Taslak oluşturma', async () => {
    if (!dietitianId || !clientId) throw new Error('Oturum gerekli');
    const snapshot = await computeSnapshot(dietitianId, clientId, start, end);
    const { data, error } = await supabase
      .from('progress_reports')
      .insert({ client_id: clientId, dietitian_id: dietitianId, period_start: start, period_end: end, snapshot: snapshot as unknown as Json })
      .select(COLUMNS)
      .single();
    if (error) throw error;
    await refetch();
    return toReports([data])[0] ?? null;
  });

  // Taslağın notunu, hedefini ve (satır çıkarıldıysa) anlık görüntüsünü kaydeder
  const saveDraft = (id: string, changes: { note: string; goal: string; snapshot: ReportSnapshot }) => run('Taslağı kaydetme', async () => {
    const { error } = await supabase
      .from('progress_reports')
      .update({
        dietitian_note: changes.note.trim().slice(0, MAX_REPORT_NOTE) || null,
        next_goal: changes.goal.trim().slice(0, MAX_REPORT_GOAL) || null,
        snapshot: changes.snapshot as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .is('published_at', null);
    if (error) throw error;
    await refetch();
    return true;
  });

  // Yayımlanınca rapor dondurulur ve danışana görünür olur
  const publish = (id: string) => run('Yayımlama', async () => {
    const { error } = await supabase
      .from('progress_reports')
      .update({ published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', id)
      .is('published_at', null);
    if (error) throw error;
    toast({ title: 'Rapor yayımlandı', description: 'Danışanınız raporu Geçmiş sayfasında görebilir.' });
    await refetch();
    return true;
  });

  const remove = (id: string) => run('Rapor silme', async () => {
    const { error } = await supabase.from('progress_reports').delete().eq('id', id);
    if (error) throw error;
    await refetch();
    return true;
  });

  return { reports, available, loading, working, createDraft, saveDraft, publish, remove, refetch };
};

// Danışan tarafı: yalnızca yayımlanmış raporlar (RLS). Tablo yoksa boş liste döner.
export const useMyReports = (userId: string | undefined) => {
  const [reports, setReports] = useState<ProgressReport[]>([]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from('progress_reports')
      .select(COLUMNS)
      .eq('client_id', userId)
      .not('published_at', 'is', null)
      .order('period_end', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.error('Error fetching my reports:', error);
        else setReports(toReports(data));
      });
    return () => { cancelled = true; };
  }, [userId]);

  return { reports };
};
