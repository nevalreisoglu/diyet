import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { ClientOverview } from '@/lib/clientRisk';
import { todayStr } from '@/lib/dates';

export interface LinkedDietitian {
  linkId: string;
  dietitianId: string;
  displayName: string | null;
  /** Diyetisyenin aydınlatma metninde gösterilen iletişim bilgisi (e-posta ya da telefon) */
  contactInfo: string | null;
}

// Danışan tarafı: bağlı diyetisyen, kodla bağlanma ve bağı koparma
export const useMyDietitian = (userId: string | undefined) => {
  const [dietitian, setDietitian] = useState<LinkedDietitian | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!userId) return;
    try {
      const { data: link } = await supabase
        .from('dietitian_clients')
        .select('id, dietitian_id')
        .eq('client_id', userId)
        .eq('status', 'active')
        // Birden fazla diyetisyen bağlıysa en son bağlanan esas alınır (rıza kayıtlarıyla aynı kural)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!link) {
        setDietitian(null);
        return;
      }
      const withContact = await supabase
        .from('profiles')
        .select('display_name, contact_info')
        .eq('user_id', link.dietitian_id)
        .maybeSingle();
      // contact_info sütunu henüz eklenmemiş veritabanında yalnızca ad okunur
      const profile: { display_name: string | null; contact_info?: string | null } | null = withContact.error
        ? (await supabase.from('profiles').select('display_name').eq('user_id', link.dietitian_id).maybeSingle()).data
        : withContact.data;
      setDietitian({ linkId: link.id, dietitianId: link.dietitian_id, displayName: profile?.display_name ?? null, contactInfo: profile?.contact_info ?? null });
    } catch (error) {
      console.error('Error fetching dietitian link:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const linkWithCode = useCallback(async (code: string) => {
    setWorking(true);
    try {
      const { data, error } = await supabase.rpc('link_dietitian', { p_code: code.trim() });
      if (error) throw error;
      const result = data as { dietitian_id: string; display_name: string | null };
      toast({ title: 'Bağlandı', description: `${result.display_name ?? 'Diyetisyeniniz'} artık planınızı yönetebilir.` });
      await refetch();
      return true;
    } catch (error) {
      toast({
        title: 'Bağlanamadı',
        description: error instanceof Error ? error.message : 'Kod geçersiz.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setWorking(false);
    }
  }, [refetch, toast]);

  const unlink = useCallback(async () => {
    if (!dietitian) return;
    setWorking(true);
    try {
      const { error } = await supabase.from('dietitian_clients').delete().eq('id', dietitian.linkId);
      if (error) throw error;
      toast({ title: 'Bağlantı kaldırıldı' });
      setDietitian(null);
    } catch (error) {
      toast({ title: 'Hata', description: 'Bağlantı kaldırılamadı.', variant: 'destructive' });
    } finally {
      setWorking(false);
    }
  }, [dietitian, toast]);

  return { dietitian, loading, working, linkWithCode, unlink, refetch };
};

const isMissingFunction = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === 'PGRST202' || error.code === '42883' || /dietitian_client_overview/.test(error.message ?? ''));

const toNum = (v: unknown) => (v === null || v === undefined ? null : Number(v));

// Diyetisyen tarafı: danışan listesi (risk sinyalleriyle) ve davet kodu
export const useDietitianClients = (dietitianId: string | undefined) => {
  const [clients, setClients] = useState<ClientOverview[]>([]);
  // dietitian_client_overview() henüz kurulmamış veritabanında liste risk bilgisi olmadan açılır
  const [riskAvailable, setRiskAvailable] = useState(true);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchLegacy = useCallback(async (id: string): Promise<ClientOverview[]> => {
    const { data: links } = await supabase.from('dietitian_clients').select('id, client_id, created_at').eq('dietitian_id', id).eq('status', 'active').order('created_at');
    const ids = (links ?? []).map((l) => l.client_id);
    const { data: profiles } = ids.length
      ? await supabase.from('profiles').select('user_id, display_name, current_weight_kg, target_weight_kg, target_calories').in('user_id', ids)
      : { data: [] };
    const byId = new Map((profiles ?? []).map((p) => [p.user_id, p]));
    return (links ?? []).map((l) => {
      const p = byId.get(l.client_id);
      return {
        linkId: l.id,
        clientId: l.client_id,
        displayName: p?.display_name ?? null,
        linkedAt: l.created_at,
        currentWeightKg: toNum(p?.current_weight_kg),
        targetWeightKg: toNum(p?.target_weight_kg),
        targetCalories: p?.target_calories ?? null,
        lastLogDate: null,
        adherenceLast7: null,
        adherenceLast7Days: 0,
        adherencePrev7: null,
        adherencePrev7Days: 0,
        latestWeightKg: null,
        latestWeightDate: null,
        previousWeightKg: null,
        previousWeightDate: null,
        hasPlanTomorrow: true,
      };
    });
  }, []);

  const refetch = useCallback(async () => {
    if (!dietitianId) return;
    try {
      const [overview, { data: invite }] = await Promise.all([
        supabase.rpc('dietitian_client_overview', { p_today: todayStr() }),
        supabase.from('dietitian_invites').select('code').eq('dietitian_id', dietitianId).maybeSingle(),
      ]);
      setInviteCode(invite?.code ?? null);
      if (isMissingFunction(overview.error)) {
        setRiskAvailable(false);
        setClients(await fetchLegacy(dietitianId));
        return;
      }
      if (overview.error) throw overview.error;
      setRiskAvailable(true);
      setClients((overview.data ?? []).map((r) => ({
        linkId: r.link_id,
        clientId: r.client_id,
        displayName: r.display_name,
        linkedAt: r.linked_at,
        currentWeightKg: toNum(r.current_weight_kg),
        targetWeightKg: toNum(r.target_weight_kg),
        targetCalories: r.target_calories,
        lastLogDate: r.last_log_date,
        adherenceLast7: toNum(r.adherence_last7),
        adherenceLast7Days: r.adherence_last7_days ?? 0,
        adherencePrev7: toNum(r.adherence_prev7),
        adherencePrev7Days: r.adherence_prev7_days ?? 0,
        latestWeightKg: toNum(r.latest_weight_kg),
        latestWeightDate: r.latest_weight_date,
        previousWeightKg: toNum(r.previous_weight_kg),
        previousWeightDate: r.previous_weight_date,
        hasPlanTomorrow: !!r.has_plan_tomorrow,
      })));
    } catch (error) {
      console.error('Error fetching clients:', error);
    } finally {
      setLoading(false);
    }
  }, [dietitianId, fetchLegacy]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const createInvite = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('create_dietitian_invite');
      if (error) throw error;
      setInviteCode(data as string);
    } catch (error) {
      toast({ title: 'Hata', description: error instanceof Error ? error.message : 'Kod oluşturulamadı.', variant: 'destructive' });
    }
  }, [toast]);

  const removeClient = useCallback(async (linkId: string) => {
    try {
      const { error } = await supabase.from('dietitian_clients').delete().eq('id', linkId);
      if (error) throw error;
      toast({ title: 'Danışan kaldırıldı' });
      await refetch();
    } catch {
      toast({ title: 'Hata', description: 'Danışan kaldırılamadı.', variant: 'destructive' });
    }
  }, [refetch, toast]);

  return { clients, riskAvailable, inviteCode, loading, createInvite, removeClient, refetch };
};
