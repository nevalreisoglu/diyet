import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Insight } from '@/lib/clientInsights';

export interface ClientBrief {
  id: string;
  brief: string;
  questions: string[];
  brief_date: string;
  created_at: string;
}

const toBrief = (row: { id: string; brief: string; questions: unknown; brief_date: string; created_at: string }): ClientBrief => ({
  id: row.id,
  brief: row.brief,
  questions: Array.isArray(row.questions) ? row.questions.filter((q): q is string => typeof q === 'string') : [],
  brief_date: row.brief_date,
  created_at: row.created_at,
});

// Görüşme öncesi özet: son üretilen özet tablodan okunur, yenisi günde en fazla bir kez üretilir
export const useClientBrief = (clientId: string | undefined) => {
  const [brief, setBrief] = useState<ClientBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setLoading(true);
    supabase
      .from('client_briefs')
      .select('id, brief, questions, brief_date, created_at')
      .eq('client_id', clientId)
      .order('brief_date', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        // Tablo henüz kurulmamışsa özet yokmuş gibi davran
        if (error) console.error('Error fetching client brief:', error);
        setBrief(data ? toBrief(data) : null);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [clientId]);

  const generate = useCallback(async (insights: Insight[], about: string[] = []) => {
    if (!clientId) return;
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('client-brief', {
        body: { clientId, insights: insights.map((i) => ({ text: i.text, severity: i.severity })), about },
      });
      if (error) throw new Error(data?.error || error.message);
      if (!data?.success || !data.brief) throw new Error(data?.error || 'Özet oluşturulamadı');
      setBrief(toBrief(data.brief));
    } catch (error) {
      console.error('Error generating client brief:', error);
      toast({
        title: 'Özet oluşturulamadı',
        description: error instanceof Error ? error.message : 'Bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  }, [clientId, toast]);

  return { brief, loading, generating, generate };
};
