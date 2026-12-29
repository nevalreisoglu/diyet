import { notifyClient } from '@/lib/pushClient';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';
import { addDays } from '@/lib/dates';
import { buildTemplate, countOverwrites, MAX_TEMPLATE_NAME, placeTemplate, SourcePlanDay, TemplateRow } from '@/lib/planTemplates';
import { expandStarter, STARTER_DAY_COUNT, StarterTemplate, starterTemplateName } from '@/lib/starterTemplates';

export interface PlanTemplate {
  id: string;
  name: string;
  day_count: number;
  created_at: string;
}

// Hedef günlerden kaçında zaten plan satırı var (kopyalama ve şablon uygulamadan önceki uyarı için)
export const countDaysWithPlan = async (clientId: string, dates: string[]): Promise<number> => {
  if (dates.length === 0) return 0;
  const { data, error } = await supabase
    .from('plan_days')
    .select('plan_date, plan_items(id)')
    .eq('client_id', clientId)
    .in('plan_date', dates);
  if (error) throw error;
  const rows = (data ?? []) as unknown as { plan_date: string; plan_items: { id: string }[] | null }[];
  return countOverwrites(dates, rows.filter((d) => (d.plan_items ?? []).length > 0).map((d) => d.plan_date));
};

// Diyetisyenin plan şablonları. Tablolar henüz kurulmamışsa available=false döner ve şablon eylemleri gizlenir.
export const usePlanTemplates = (dietitianId: string | undefined) => {
  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const { toast } = useToast();

  const refetch = useCallback(async () => {
    if (!dietitianId) return;
    const { data, error } = await supabase
      .from('plan_templates')
      .select('id, name, day_count, created_at')
      .eq('dietitian_id', dietitianId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching plan templates:', error);
      setAvailable(false);
    } else {
      setAvailable(true);
      setTemplates(data ?? []);
    }
    setLoading(false);
  }, [dietitianId]);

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

  // Şablonu satırlarıyla birlikte yazar ve kimliğini döner
  const insertTemplate = async (name: string, dayCount: number, rows: TemplateRow[], mealLabels: Record<string, Record<string, unknown>>) => {
    if (!dietitianId) throw new Error('Oturum gerekli');
    const { data: template, error: templateError } = await supabase
      .from('plan_templates')
      .insert({ dietitian_id: dietitianId, name: name.trim().slice(0, MAX_TEMPLATE_NAME), day_count: dayCount, meal_labels: mealLabels as Json })
      .select('id')
      .single();
    if (templateError) throw templateError;
    const { error: itemsError } = await supabase.from('plan_template_items').insert(rows.map((r) => ({ ...r, template_id: template.id })));
    if (itemsError) {
      // Satırları yazılamayan boş şablon bırakılmaz
      await supabase.from('plan_templates').delete().eq('id', template.id);
      throw itemsError;
    }
    return template.id as string;
  };

  // Danışanın startDate'ten başlayan dayCount günlük planını şablon olarak kaydeder
  const saveFromClient = (clientId: string, startDate: string, dayCount: number, name: string) => run('Şablon kaydetme', async () => {
    if (!dietitianId) throw new Error('Oturum gerekli');
    const { data, error } = await supabase
      .from('plan_days')
      .select('plan_date, meal_labels, plan_items(meal_type, name, calories, protein, carbs, fat, option_group, sort_order)')
      .eq('client_id', clientId)
      .gte('plan_date', startDate)
      .lte('plan_date', addDays(startDate, dayCount - 1));
    if (error) throw error;
    const days = ((data ?? []) as unknown as (Omit<SourcePlanDay, 'items'> & { plan_items: SourcePlanDay['items'] | null })[])
      .map((d) => ({ plan_date: d.plan_date, meal_labels: d.meal_labels, items: d.plan_items ?? [] }));
    const { rows, mealLabels } = buildTemplate(startDate, dayCount, days);
    if (rows.length === 0) {
      toast({ title: 'Kaydedilecek plan yok', description: 'Seçilen günlerde plan satırı bulunmuyor.', variant: 'destructive' });
      return false;
    }
    await insertTemplate(name, dayCount, rows, mealLabels);
    const plannedDays = new Set(rows.map((r) => r.day_offset)).size;
    toast({ title: 'Şablon kaydedildi', description: `"${name.trim()}" — ${dayCount} günün ${plannedDays} gününde plan var, ${rows.length} satır.` });
    await refetch();
    return true;
  });

  // Hazır şablonu diyetisyenin kendi şablonlarına kopyalar ve kimliğini döner.
  // Aynı hazır şablon daha önce eklendiyse yenisi oluşturulmaz, mevcut olanın kimliği döner.
  const addStarter = (starter: StarterTemplate) => run('Hazır şablon ekleme', async () => {
    if (!dietitianId) throw new Error('Oturum gerekli');
    const name = starterTemplateName(starter);
    const { data: existing, error } = await supabase.from('plan_templates').select('id').eq('dietitian_id', dietitianId).eq('name', name).limit(1);
    if (error) throw error;
    if (existing && existing.length > 0) return existing[0].id as string;
    const { rows, mealLabels } = expandStarter(starter);
    const id = await insertTemplate(name, STARTER_DAY_COUNT, rows, mealLabels);
    toast({ title: 'Şablonlarınıza eklendi', description: `"${name}" — ${STARTER_DAY_COUNT} günlük plan. Danışana uyguladıktan sonra dilediğiniz gibi düzenleyebilirsiniz.` });
    await refetch();
    return id;
  });

  const fetchTemplate = async (templateId: string) => {
    const [{ data: template, error }, { data: items, error: itemsError }] = await Promise.all([
      supabase.from('plan_templates').select('meal_labels').eq('id', templateId).single(),
      supabase
        .from('plan_template_items')
        .select('day_offset, meal_type, name, calories, protein, carbs, fat, option_group, sort_order')
        .eq('template_id', templateId),
    ]);
    if (error) throw error;
    if (itemsError) throw itemsError;
    const rows: TemplateRow[] = (items ?? []).map((i) => ({
      ...i,
      protein: i.protein === null ? null : Number(i.protein),
      carbs: i.carbs === null ? null : Number(i.carbs),
      fat: i.fat === null ? null : Number(i.fat),
    }));
    return { rows, mealLabels: template.meal_labels };
  };

  /** Şablonun, startDate'ten başlayarak plan yazacağı günler */
  const targetDatesFor = (templateId: string, startDate: string) => run('Şablonu okuma', async () => {
    const { rows, mealLabels } = await fetchTemplate(templateId);
    return placeTemplate(startDate, rows, mealLabels).map((d) => d.date);
  });

  // Şablonu danışanın günlerine yazar: hedef günlerin mevcut satırları silinir, notlara dokunulmaz
  const apply = (templateId: string, clientId: string, startDate: string) => run('Şablon uygulama', async () => {
    if (!dietitianId) throw new Error('Oturum gerekli');
    const { rows, mealLabels } = await fetchTemplate(templateId);
    const days = placeTemplate(startDate, rows, mealLabels);
    if (days.length === 0) return false;
    const { data: planDays, error } = await supabase
      .from('plan_days')
      .upsert(
        days.map((d) => ({ client_id: clientId, dietitian_id: dietitianId, plan_date: d.date, meal_labels: (d.mealLabels ?? {}) as Json, updated_at: new Date().toISOString() })),
        { onConflict: 'client_id,plan_date' },
      )
      .select('id, plan_date');
    if (error) throw error;
    const idByDate = new Map((planDays ?? []).map((d) => [d.plan_date, d.id]));
    const { error: deleteError } = await supabase.from('plan_items').delete().in('plan_day_id', [...idByDate.values()]);
    if (deleteError) throw deleteError;
    const { error: insertError } = await supabase.from('plan_items').insert(
      days.flatMap((d) => d.rows.map((r) => ({
        plan_day_id: idByDate.get(d.date)!,
        client_id: clientId,
        meal_type: r.meal_type,
        name: r.name,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        option_group: r.option_group,
        sort_order: r.sort_order,
      }))),
    );
    if (insertError) throw insertError;
    toast({ title: 'Şablon uygulandı', description: `${days.length} güne plan yazıldı.` });
    // Çok günlü yazım için tek bildirim
    notifyClient(clientId, 'plan', days.map((d) => d.date));
    return true;
  });

  const rename = (templateId: string, name: string) => run('Yeniden adlandırma', async () => {
    const clean = name.trim().slice(0, MAX_TEMPLATE_NAME);
    if (!clean) return false;
    const { error } = await supabase.from('plan_templates').update({ name: clean }).eq('id', templateId);
    if (error) throw error;
    await refetch();
    return true;
  });

  const remove = (templateId: string) => run('Şablon silme', async () => {
    const { error } = await supabase.from('plan_templates').delete().eq('id', templateId);
    if (error) throw error;
    await refetch();
    return true;
  });

  return { templates, available, loading, working, saveFromClient, addStarter, targetDatesFor, apply, rename, remove, refetch };
};
