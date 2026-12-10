import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { KVKK_READY, KVKK_VERSION } from '@/config/kvkk';
import { ConsentField, ConsentRow, consentSince, consentState, latestConsent, photosAllowed, resolveConsentStatus } from '@/lib/consent';

// consents tablosu henüz eklenmemiş veritabanında rıza akışı devreye girmez
const isMissingTable = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === '42P01' || error.code === 'PGRST205' || (/consents/.test(error.message ?? '') && /does not exist|schema cache/.test(error.message ?? '')));

const cacheKey = (userId: string) => `kvkk_riza:${userId}:${KVKK_VERSION}`;
const readCache = (userId: string) => {
  try { return localStorage.getItem(cacheKey(userId)) === '1'; } catch { return false; }
};
const writeCache = (userId: string, ok: boolean) => {
  try {
    if (ok) localStorage.setItem(cacheKey(userId), '1');
    else localStorage.removeItem(cacheKey(userId));
  } catch { /* önbellek yazılamasa da akış sürer */ }
};

/** Açık rıza yalnızca danışandan alınır; diyetisyen için akış devreye girmez. */
export const useConsent = (userId: string | undefined, role: 'client' | 'dietitian' | null) => {
  const { toast } = useToast();
  const [rows, setRows] = useState<ConsentRow[]>([]);
  const [fetched, setFetched] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [tableAvailable, setTableAvailable] = useState(true);
  const [working, setWorking] = useState(false);
  const isClient = role === 'client';

  const refetch = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('consents')
      .select('text_version, consent_processing, consent_transfer, consent_photos, accepted_at, withdrawn_at')
      .eq('client_id', userId)
      .order('accepted_at', { ascending: true });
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
    if (userId && isClient && KVKK_READY) refetch();
  }, [userId, isClient, refetch]);

  const state = useMemo(() => consentState(rows, KVKK_VERSION), [rows]);
  const active = KVKK_READY && tableAvailable && isClient;

  // Son bilinen "tamam" durumu cihazda tutulur: çevrimdışı açılışta kullanıcı kilitlenmesin
  useEffect(() => {
    if (userId && isClient && fetched) writeCache(userId, state === 'valid');
  }, [userId, isClient, fetched, state]);

  const status = !userId || !isClient
    ? 'ok' as const
    : resolveConsentStatus({ ready: KVKK_READY, tableAvailable, fetched, fetchFailed, cachedOk: readCache(userId), state });

  const insert = useCallback(async (photos: boolean): Promise<boolean> => {
    if (!userId) return false;
    setWorking(true);
    try {
      const { error } = await supabase.from('consents').insert({
        client_id: userId,
        text_version: KVKK_VERSION,
        consent_processing: true,
        consent_transfer: true,
        consent_photos: photos,
      });
      if (error) {
        toast({ title: 'Onay kaydedilemedi', description: 'Lütfen bağlantınızı kontrol edip tekrar deneyin.', variant: 'destructive' });
        return false;
      }
      await refetch();
      return true;
    } finally {
      setWorking(false);
    }
  }, [userId, refetch, toast]);

  /** Rıza akışındaki onay: iki zorunlu rıza verilmiş demektir; fotoğraf rızası isteğe bağlıdır */
  const accept = useCallback((choices: { photos: boolean }) => insert(choices.photos), [insert]);

  /** Fotoğraf rızasını açar ya da kapatır; her değişiklik yeni bir kayıttır */
  const setPhotos = useCallback(async (photos: boolean): Promise<boolean> => {
    if (state !== 'valid') return false;
    return insert(photos);
  }, [insert, state]);

  /** Rızayı geri alır ve danışanın tüm verisini siler; hesap kilitlenir */
  const withdraw = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    setWorking(true);
    try {
      const { error } = await supabase.rpc('withdraw_consent_and_delete_data');
      if (error) {
        toast({ title: 'İşlem yapılamadı', description: 'Verileriniz silinmedi. Lütfen tekrar deneyin.', variant: 'destructive' });
        return false;
      }
      writeCache(userId, false);
      // Diyetisyene "bir danışanınız rızasını geri aldı" bildirimi; beklenmeden sonuçlanır, hata yutulur
      await supabase.functions.invoke('send-push', { body: { kind: 'consent_withdrawn' } }).catch(() => undefined);
      await refetch();
      return true;
    } finally {
      setWorking(false);
    }
  }, [userId, refetch, toast]);

  const since = (field: ConsentField) => consentSince(rows, KVKK_VERSION, field);

  return {
    status,
    /** Rıza akışı bu kullanıcı için etkin mi (danışan, sabitler dolu, tablo var) */
    active,
    hasConsent: state === 'valid',
    /** Fotoğraf yükleme alanı gösterilsin mi. Akış etkin değilken mevcut davranış korunur. */
    photosAllowed: active ? photosAllowed(rows, KVKK_VERSION) : true,
    current: latestConsent(rows),
    working,
    accept,
    setPhotos,
    withdraw,
    since,
  };
};

export type ConsentApi = ReturnType<typeof useConsent>;
