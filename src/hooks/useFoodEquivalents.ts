import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { buildEquivalenceMap, normalizeFoodName } from '@/lib/planAdherence';

export interface FoodEquivalent {
  id: string;
  dietitian_id: string;
  /** Boşsa diyetisyenin tüm danışanları için geçerli */
  client_id: string | null;
  planned_name_normalized: string;
  substitute_name_normalized: string;
  created_at: string;
}

export type EquivalentScope = 'client' | 'all';

// Oturumdaki kullanıcının görebildiği eşdeğerlikler (RLS): diyetisyen kendi tanımladıklarını,
// danışan diyetisyeninin kendisi için geçerli olanlarını görür. Tablo henüz kurulmamışsa boş döner.
export const fetchFoodEquivalents = async (): Promise<FoodEquivalent[]> => {
  const { data, error } = await supabase
    .from('food_equivalents')
    .select('id, dietitian_id, client_id, planned_name_normalized, substitute_name_normalized, created_at')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching food equivalents:', error);
    return [];
  }
  return data ?? [];
};

/** Bir danışan için geçerli olanlar: ona özel ve "tüm danışanlarım" kapsamındakiler */
export const equivalentsFor = (rows: FoodEquivalent[], clientId: string) =>
  rows.filter((r) => r.client_id === null || r.client_id === clientId);

// clientId verilirse harita yalnızca o danışan için geçerli eşdeğerliklerden kurulur.
// enabled=false iken (oturum yokken) sorgu atılmaz.
export const useFoodEquivalents = (clientId?: string, enabled = true) => {
  const [rows, setRows] = useState<FoodEquivalent[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setRows(await fetchFoodEquivalents());
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const applicable = useMemo(() => (clientId ? equivalentsFor(rows, clientId) : rows), [rows, clientId]);
  const map = useMemo(() => buildEquivalenceMap(applicable), [applicable]);

  const add = useCallback(async (dietitianId: string, planned: string, substitute: string, scope: EquivalentScope) => {
    const row = {
      dietitian_id: dietitianId,
      client_id: scope === 'client' ? clientId ?? null : null,
      planned_name_normalized: normalizeFoodName(planned),
      substitute_name_normalized: normalizeFoodName(substitute),
    };
    const { error } = await supabase.from('food_equivalents').insert(row);
    // 23505: aynı eşdeğerlik zaten tanımlı; hata sayılmaz
    if (error && error.code !== '23505') {
      console.error('Error adding food equivalent:', error);
      toast({ title: 'Kaydedilemedi', description: 'Değişim kaydedilemedi.', variant: 'destructive' });
      return false;
    }
    toast({
      title: 'Değişim kaydedildi',
      description: `${substitute.trim()} artık ${planned.trim()} yerine sayılıyor (${scope === 'client' ? 'yalnızca bu danışan' : 'tüm danışanlarınız'}). Geçmiş günler de buna göre hesaplanır.`,
    });
    await refetch();
    return true;
  }, [clientId, refetch, toast]);

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.from('food_equivalents').delete().eq('id', id);
    if (error) {
      console.error('Error deleting food equivalent:', error);
      toast({ title: 'Silinemedi', description: 'Değişim silinemedi.', variant: 'destructive' });
      return;
    }
    await refetch();
  }, [refetch, toast]);

  return { rows, applicable, map, loading, add, remove, refetch };
};
