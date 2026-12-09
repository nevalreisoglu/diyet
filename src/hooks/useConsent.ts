import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { KVKK_PUBLISHED, KVKK_VERSION } from '@/content/kvkk';
import { consentDate, ConsentKind, ConsentRole, ConsentRow, missingConsents, requiredConsents, resolveConsentStatus } from '@/lib/consent';

// user_consents tablosu henüz eklenmemiş veritabanında onay ekranı devreye girmez
const isMissingTable = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === '42P01' || error.code === 'PGRST205' || (/user_consents/.test(error.message ?? '') && /does not exist|schema cache/.test(error.message ?? '')));

const cacheKey = (userId: string) => `kvkk_ok:${userId}:${KVKK_VERSION}`;
const readCache = (userId: string) => {
  try { return localStorage.getItem(cacheKey(userId)) === '1'; } catch { return false; }
};
const writeCache = (userId: string, ok: boolean) => {
  try {
    if (ok) localStorage.setItem(cacheKey(userId), '1');
    else localStorage.removeItem(cacheKey(userId));
  } catch { /* önbellek yazılamasa da akış sürer */ }
};

export const useConsent = (userId: string | undefined, role: ConsentRole | null) => {
  const { toast } = useToast();
  const [rows, setRows] = useState<ConsentRow[]>([]);
  const [fetched, setFetched] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [tableAvailable, setTableAvailable] = useState(true);
  const [working, setWorking] = useState(false);

  const refetch = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('user_consents')
      .select('kind, version, accepted_at, withdrawn_at')
      .eq('user_id', userId);
    if (error) {
      if (isMissingTable(error)) setTableAvailable(false);
      else setFetchFailed(true);
      return;
    }
    setTableAvailable(true);
    setFetchFailed(false);
    setRows(data ?? []);
    setFetched(true);
  }, [userId]);

  useEffect(() => {
    setRows([]);
    setFetched(false);
    setFetchFailed(false);
    if (userId && KVKK_PUBLISHED) refetch();
  }, [userId, refetch]);

  const missing = useMemo(() => (role ? missingConsents(rows, role, KVKK_VERSION) : []), [rows, role]);

  // Son bilinen "tamam" durumu cihazda tutulur: çevrimdışı açılışta kullanıcı kilitlenmesin
  useEffect(() => {
    if (userId && role && fetched) writeCache(userId, missing.length === 0);
  }, [userId, role, fetched, missing]);

  const status = !userId || !role
    ? 'ok' as const
    : resolveConsentStatus({ published: KVKK_PUBLISHED, tableAvailable, fetched, fetchFailed, cachedOk: readCache(userId), missing });

  /** Eksik onayları kaydeder */
  const accept = useCallback(async (): Promise<boolean> => {
    if (!userId || !role) return false;
    setWorking(true);
    try {
      const kinds = missingConsents(rows, role, KVKK_VERSION);
      if (kinds.length > 0) {
        const { error } = await supabase.from('user_consents').insert(kinds.map((kind) => ({ user_id: userId, kind, version: KVKK_VERSION })));
        if (error) {
          toast({ title: 'Onay kaydedilemedi', description: 'Lütfen bağlantınızı kontrol edip tekrar deneyin.', variant: 'destructive' });
          return false;
        }
      }
      await refetch();
      return true;
    } finally {
      setWorking(false);
    }
  }, [userId, role, rows, refetch, toast]);

  /** Açık rızayı geri alır; uygulama yeniden onay ekranına döner */
  const withdraw = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    setWorking(true);
    try {
      const { error } = await supabase.rpc('withdraw_explicit_consent');
      if (error) {
        toast({ title: 'İşlem yapılamadı', description: 'Lütfen tekrar deneyin.', variant: 'destructive' });
        return false;
      }
      writeCache(userId, false);
      await refetch();
      return true;
    } finally {
      setWorking(false);
    }
  }, [userId, refetch, toast]);

  const dateOf = (kind: ConsentKind) => consentDate(rows, kind, KVKK_VERSION);

  return { status, required: role ? requiredConsents(role) : [], missing, working, accept, withdraw, dateOf, available: KVKK_PUBLISHED && tableAvailable };
};
