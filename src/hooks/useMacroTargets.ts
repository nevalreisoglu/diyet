import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { EMPTY_TARGETS, MacroTargets } from '@/lib/macros';

const COLUMNS = 'target_protein_g, target_carbs_g, target_fat_g';

const toTarget = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);

/**
 * Bir kullanıcının günlük makro hedefleri (gram). Danışan kendi hedefini, diyetisyen danışanınınkini okur ve yazar.
 * Hedef sütunları henüz eklenmemiş veritabanında `supported` false olur ve uygulama hedefsiz çalışır.
 */
export const useMacroTargets = (userId: string | undefined) => {
  const [targets, setTargets] = useState<MacroTargets>(EMPTY_TARGETS);
  const [supported, setSupported] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchTargets = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('user_id', userId).maybeSingle();
    if (error) {
      setSupported(false);
    } else {
      setSupported(true);
      setTargets({
        protein: toTarget(data?.target_protein_g),
        carbs: toTarget(data?.target_carbs_g),
        fat: toTarget(data?.target_fat_g),
      });
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchTargets();
  }, [fetchTargets]);

  /** Kaydeder; başarılıysa true döner */
  const save = useCallback(async (next: MacroTargets) => {
    if (!userId) return false;
    const clean = (v: number | null) => (v !== null && v > 0 ? Math.round(v) : null);
    const { error } = await supabase.from('profiles')
      .update({ target_protein_g: clean(next.protein), target_carbs_g: clean(next.carbs), target_fat_g: clean(next.fat) })
      .eq('user_id', userId);
    if (error) {
      console.error('Macro targets save error:', error);
      return false;
    }
    setTargets({ protein: clean(next.protein), carbs: clean(next.carbs), fat: clean(next.fat) });
    return true;
  }, [userId]);

  return { targets, supported, loading, save, refetch: fetchTargets };
};
