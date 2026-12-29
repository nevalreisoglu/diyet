import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';
import { ClientGuide, EMPTY_GUIDE, MAX_GUIDE_NOTE, parseFoodRules } from '@/lib/foodRules';

// Tablo henüz kurulmamışsa (göç uygulanmamışsa) rehber özelliği sessizce gizlenir
const isMissingTable = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === '42P01' || error.code === 'PGRST205' || (/client_guides/.test(error.message ?? '') && /does not exist|schema cache/.test(error.message ?? '')));

/** Danışanın beslenme rehberi; tablo yoksa null döner */
export const fetchClientGuide = async (clientId: string): Promise<ClientGuide | null> => {
  const { data, error } = await supabase.from('client_guides').select('food_rules, note').eq('client_id', clientId).maybeSingle();
  if (error) {
    if (isMissingTable(error)) return null;
    throw error;
  }
  return data ? { rules: parseFoodRules(data.food_rules), note: data.note ?? '' } : EMPTY_GUIDE;
};

export const saveClientGuide = async (clientId: string, dietitianId: string, guide: ClientGuide) => {
  const { error } = await supabase.from('client_guides').upsert(
    {
      client_id: clientId,
      dietitian_id: dietitianId,
      food_rules: parseFoodRules(guide.rules) as unknown as Json,
      note: guide.note.trim().slice(0, MAX_GUIDE_NOTE),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'client_id' },
  );
  if (error) throw error;
};

// Beslenme rehberi: danışan kendi rehberini okur, diyetisyen (dietitianId verilirse) düzenler
export const useClientGuide = (clientId: string | undefined, dietitianId?: string) => {
  const [guide, setGuide] = useState<ClientGuide>(EMPTY_GUIDE);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!clientId) return;
    try {
      const result = await fetchClientGuide(clientId);
      setAvailable(result !== null);
      setGuide(result ?? EMPTY_GUIDE);
    } catch (error) {
      console.error('Error fetching client guide:', error);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    setLoading(true);
    refetch();
  }, [refetch]);

  const save = async (next: ClientGuide) => {
    if (!clientId || !dietitianId) return false;
    setSaving(true);
    try {
      await saveClientGuide(clientId, dietitianId, next);
      setGuide({ rules: parseFoodRules(next.rules), note: next.note.trim() });
      toast({ title: 'Beslenme rehberi kaydedildi' });
      return true;
    } catch (error) {
      console.error('Saving client guide failed:', error);
      toast({ title: 'Hata', description: 'Beslenme rehberi kaydedilemedi.', variant: 'destructive' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { guide, available, loading, saving, save, refetch };
};
