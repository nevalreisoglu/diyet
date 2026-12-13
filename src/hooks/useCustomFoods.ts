import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CustomFood {
  id: string;
  name: string;
  calories: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  meal_type: string | null;
  day_label?: string | null;
  day_index?: number | null;
  // Diyetisyen planından gelen satırlarda öğün içi alternatif set numarası
  option_group?: number | null;
  created_at?: string;
}

export interface NewCustomFood {
  name: string;
  calories: number;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  meal_type: string;
  day_label: string | null;
  day_index: number | null;
}

export const useCustomFoods = (userId: string | undefined) => {
  const [customFoods, setCustomFoods] = useState<CustomFood[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchCustomFoods = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('custom_foods')
        .select('*')
        .eq('user_id', userId)
        .order('name');

      if (error) throw error;
      setCustomFoods(data || []);
    } catch (error) {
      console.error('Error fetching custom foods:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchCustomFoods();
  }, [fetchCustomFoods]);

  const addCustomFood = useCallback(async (food: NewCustomFood) => {
    if (!userId) return false;

    setSaving(true);
    try {
      const { error } = await supabase.from('custom_foods').insert({ ...food, user_id: userId });
      if (error) throw error;
      await fetchCustomFoods();
      return true;
    } catch (error) {
      console.error('Error adding custom food:', error);
      toast({
        title: 'Hata',
        description: 'Yiyecek eklenirken bir hata oluştu.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [userId, toast, fetchCustomFoods]);

  const deleteCustomFood = useCallback(async (foodId: string) => {
    try {
      const { error } = await supabase
        .from('custom_foods')
        .delete()
        .eq('id', foodId);

      if (error) throw error;

      toast({
        title: 'Silindi',
        description: 'Yiyecek listeden kaldırıldı.',
      });
      fetchCustomFoods();
    } catch (error) {
      console.error('Error deleting custom food:', error);
      toast({
        title: 'Hata',
        description: 'Yiyecek silinirken bir hata oluştu.',
        variant: 'destructive',
      });
    }
  }, [toast, fetchCustomFoods]);

  const deleteAllCustomFoods = useCallback(async () => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('custom_foods')
        .delete()
        .eq('user_id', userId);

      if (error) throw error;

      toast({
        title: 'Tümü Silindi',
        description: 'Tüm yiyecekler listeden kaldırıldı.',
      });
      fetchCustomFoods();
    } catch (error) {
      console.error('Error deleting all custom foods:', error);
      toast({
        title: 'Hata',
        description: 'Yiyecekler silinirken bir hata oluştu.',
        variant: 'destructive',
      });
    }
  }, [userId, toast, fetchCustomFoods]);

  return {
    customFoods,
    loading,
    saving,
    addCustomFood,
    deleteCustomFood,
    deleteAllCustomFoods,
    refetch: fetchCustomFoods,
  };
};

