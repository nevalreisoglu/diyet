import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ConsentRow, consentState, ConsentState, latestConsent } from '@/lib/consent';

export interface ClientConsentSummary {
  state: ConsentState;
  /** Geçerli (en son) onayın tarihi ve versiyonu */
  acceptedAt: string | null;
  version: string | null;
}

const RECENT_DAYS = 30;

/**
 * Diyetisyen paneli: her danışanın rıza durumu ve son 30 günde rızasını geri alan danışanlar.
 * RLS gereği yalnızca diyetisyenin kendi danışanlarının kayıtları gelir.
 */
export const useClientConsents = (dietitianId: string | undefined, version: string) => {
  const [byClient, setByClient] = useState<Map<string, ClientConsentSummary>>(new Map());
  const [withdrawals, setWithdrawals] = useState<string[]>([]);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!dietitianId) return;
    let cancelled = false;
    supabase
      .from('consents')
      .select('client_id, text_version, consent_processing, consent_transfer, consent_photos, accepted_at, withdrawn_at')
      .then(({ data, error }) => {
        // Tablo henüz eklenmemiş veritabanında rıza durumu gösterilmez
        if (cancelled || error || !data) return;
        const grouped = new Map<string, ConsentRow[]>();
        data.forEach((row) => grouped.set(row.client_id, [...(grouped.get(row.client_id) ?? []), row]));
        const summaries = new Map<string, ClientConsentSummary>();
        const withdrawn: string[] = [];
        const since = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000;
        grouped.forEach((rows, clientId) => {
          const latest = latestConsent(rows);
          summaries.set(clientId, { state: consentState(rows, version), acceptedAt: latest?.accepted_at ?? null, version: latest?.text_version ?? null });
          const at = rows.map((r) => r.withdrawn_at).filter((v): v is string => !!v).sort().pop();
          if (at && Date.parse(at) >= since) withdrawn.push(at);
        });
        setByClient(summaries);
        setWithdrawals(withdrawn.sort().reverse());
        setAvailable(true);
      });
    return () => { cancelled = true; };
  }, [dietitianId, version]);

  return { available, byClient, withdrawals };
};

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Danışan satırında gösterilen rıza durumu: onay tarihi ve versiyon */
export const consentSummaryText = (summary: ClientConsentSummary | undefined): string => {
  if (!summary || summary.state === 'none' || !summary.acceptedAt) return 'KVKK rızası: henüz verilmedi';
  const detail = `${formatDate(summary.acceptedAt)} · v${summary.version}`;
  if (summary.state === 'outdated') return `KVKK rızası: eski versiyon (${detail})`;
  if (summary.state === 'withdrawn') return 'KVKK rızası: geri alındı';
  return `KVKK rızası: ${detail}`;
};

export const formatConsentDate = formatDate;
