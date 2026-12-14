import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Droplets, Dumbbell, Check, ListChecks, Pencil, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { MealType, MealLabels, mealLabel, mealTypeIcons, FoodItem } from '@/types/nutrition';
import { fetchPlanForDate, PlanItem } from '@/hooks/usePlanDay';
import { useHistoryData } from '@/hooks/useHistoryData';
import { computePlanAdherence, matchMealOptions, normalizeFoodName } from '@/lib/planAdherence';
import { useFoodEquivalents } from '@/hooks/useFoodEquivalents';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { addDays, formatDateLong, todayStr } from '@/lib/dates';
import { splitOptions } from '@/lib/planOptions';
import { selectWithPlanItemId } from '@/lib/foodItems';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MacroProgress } from '@/components/MacroProgress';
import { MacroText } from '@/components/MacroText';
import { MacroTargetInputs, MacroTargetDraft, fromTargetDraft, toTargetDraft } from '@/components/MacroTargetInputs';
import { useMacroTargets } from '@/hooks/useMacroTargets';
import { useToast } from '@/hooks/use-toast';
import { MACROS, sumMacros } from '@/lib/macros';

const mealTypes: MealType[] = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];

interface DayDetail {
  foodsByMeal: Record<MealType, FoodItem[]>;
  waterMl: number;
  exerciseMin: number;
  coffee: number;
  tea: number;
  plan: PlanItem[];
  mealLabels: MealLabels;
  summary: { headline: string; message: string; focus: string | null } | null;
}

const fetchDayDetail = async (clientId: string, date: string): Promise<DayDetail> => {
  const [meals, water, exercise, beverages, plan, summary] = await Promise.all([
    selectWithPlanItemId((columns) => supabase.from('meals').select(`meal_type, food_items(${columns})`).eq('user_id', clientId).eq('meal_date', date)),
    supabase.from('water_intake').select('amount_ml').eq('user_id', clientId).eq('intake_date', date),
    supabase.from('exercise_log').select('duration_minutes').eq('user_id', clientId).eq('exercise_date', date),
    supabase.from('beverage_intake').select('beverage_type, cups').eq('user_id', clientId).eq('intake_date', date),
    fetchPlanForDate(clientId, date),
    supabase.from('daily_summaries').select('headline, message, focus').eq('user_id', clientId).eq('summary_date', date).maybeSingle(),
  ]);
  const foodsByMeal = Object.fromEntries(mealTypes.map((m) => [m, [] as FoodItem[]])) as Record<MealType, FoodItem[]>;
  (meals.data ?? []).forEach((m: any) => {
    const type = m.meal_type as MealType;
    if (foodsByMeal[type]) foodsByMeal[type] = (m.food_items ?? []).map((f: any) => ({ id: f.id, name: f.name, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat, plan_item_id: f.plan_item_id ?? null }));
  });
  let coffee = 0, tea = 0;
  (beverages.data ?? []).forEach((b: any) => { if (b.beverage_type === 'coffee') coffee += b.cups; else if (b.beverage_type === 'tea') tea += b.cups; });
  return {
    foodsByMeal,
    waterMl: (water.data ?? []).reduce((s: number, w: any) => s + w.amount_ml, 0),
    exerciseMin: (exercise.data ?? []).reduce((s: number, e: any) => s + e.duration_minutes, 0),
    coffee,
    tea,
    plan: plan.items,
    mealLabels: plan.day ? plan.labels : {},
    summary: (summary.data as any) ?? null,
  };
};

interface Props {
  dietitianId: string;
  clientId: string;
  targetCalories: number;
  targetWaterMl: number;
}

export const ClientTracking = ({ dietitianId, clientId, targetCalories, targetWaterMl }: Props) => {
  const equivalents = useFoodEquivalents(clientId);
  const [date, setDate] = useState(todayStr());
  const [detail, setDetail] = useState<DayDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const { history, loading: weekLoading } = useHistoryData(clientId, 7);
  const macroTargets = useMacroTargets(clientId);
  const [targetDraft, setTargetDraft] = useState<MacroTargetDraft | null>(null);
  const [savingTargets, setSavingTargets] = useState(false);
  const { toast } = useToast();

  const saveTargets = async () => {
    if (!targetDraft) return;
    setSavingTargets(true);
    const ok = await macroTargets.save(fromTargetDraft(targetDraft));
    setSavingTargets(false);
    if (ok) {
      setTargetDraft(null);
      toast({ title: 'Makro hedefleri kaydedildi', description: 'Danışan yeni hedefleri ana sayfasında görür.' });
    } else {
      toast({ title: 'Hedefler kaydedilemedi', description: 'Lütfen tekrar deneyin.', variant: 'destructive' });
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchDayDetail(clientId, date)
      .then((d) => { if (!cancelled) setDetail(d); })
      .catch((e) => console.error('Day detail error:', e))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [clientId, date]);

  const adherence = useMemo(() => {
    if (!detail) return null;
    const planned = detail.plan.map((p) => ({ id: p.id, name: p.name, calories: p.calories, protein: p.protein, carbs: p.carbs, fat: p.fat, meal_type: p.meal_type, option_group: p.option_group }));
    return computePlanAdherence(planned, (m) => detail.foodsByMeal[m], equivalents.map);
  }, [detail, equivalents.map]);

  const totalCalories = detail ? mealTypes.reduce((s, m) => s + detail.foodsByMeal[m].reduce((a, f) => a + f.calories, 0), 0) : 0;
  const totalMacros = useMemo(() => sumMacros(detail ? mealTypes.flatMap((m) => detail.foodsByMeal[m]) : []), [detail]);
  const weekAvg = useMemo(() => {
    const days = history.filter((d) => d.totalCalories > 0 || d.totalWater > 0 || d.totalExercise > 0);
    const n = Math.max(days.length, 1);
    // Makro ortalaması yalnızca yemek kaydı olan günler üzerinden alınır
    const foodDays = history.filter((d) => d.meals.length > 0);
    const f = Math.max(foodDays.length, 1);
    return {
      protein: Math.round(foodDays.reduce((s, d) => s + d.macros.protein, 0) / f),
      carbs: Math.round(foodDays.reduce((s, d) => s + d.macros.carbs, 0) / f),
      fat: Math.round(foodDays.reduce((s, d) => s + d.macros.fat, 0) / f),
      tracked: days.length,
      calories: Math.round(foodDays.reduce((s, d) => s + d.totalCalories, 0) / f),
      water: Math.round(days.reduce((s, d) => s + d.totalWater, 0) / n),
      exercise: Math.round(days.reduce((s, d) => s + d.totalExercise, 0) / n),
    };
  }, [history]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, -1))} aria-label="Önceki gün"><ChevronLeft className="h-4 w-4" /></Button>
        <div className="text-center">
          <Input type="date" value={date} max={todayStr()} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-8 text-center w-40 mx-auto" />
          <p className="text-xs text-muted-foreground mt-1 capitalize">{formatDateLong(date)}</p>
        </div>
        <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, 1))} disabled={date >= todayStr()} aria-label="Sonraki gün"><ChevronRight className="h-4 w-4" /></Button>
      </div>

      {loading || !detail ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <>
          <MacroProgress
            current={totalMacros}
            targets={macroTargets.targets}
            calories={totalCalories}
            targetCalories={targetCalories}
            missing={totalMacros.missing}
            title="Makrolar"
            subtitle="Danışanın bu gün aldıkları"
            action={macroTargets.supported ? (
              <Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={() => setTargetDraft(toTargetDraft(macroTargets.targets))}>
                <Pencil className="h-3.5 w-3.5" /> Hedefler
              </Button>
            ) : undefined}
            emptyHint={macroTargets.supported ? <span>Makro hedefi verilmemiş</span> : undefined}
          />

          <div className="grid grid-cols-3 gap-3">
            <Stat icon={ListChecks} label="Liste uyumu" value={adherence && adherence.planned > 0 ? `%${adherence.pct}` : '—'} sub={adherence && adherence.planned > 0 ? `${adherence.done}/${adherence.planned}${adherence.swapped > 0 ? ` · ${adherence.swapped} uygun sayılan` : ''}` : 'plan yok'} />
            <Stat icon={Droplets} label="Su" value={`${detail.waterMl} ml`} sub={`hedef ${targetWaterMl}`} />
            <Stat icon={Dumbbell} label="Egzersiz" value={`${detail.exerciseMin} dk`} sub={`${detail.coffee} kahve · ${detail.tea} çay`} />
          </div>

          {detail.summary && (
            <Card className="border-primary/30">
              <CardContent className="pt-4 space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Danışanın koç özeti</p>
                <p className="text-sm font-medium text-foreground">{detail.summary.headline}</p>
                <p className="text-sm text-muted-foreground">{detail.summary.message}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {mealTypes.map((mealType) => {
              const eaten = detail.foodsByMeal[mealType];
              const planned = detail.plan.filter((p) => p.meal_type === mealType);
              if (eaten.length === 0 && planned.length === 0) return null;
              // Her kayıt en fazla bir plan satırına sayılır; hiçbir setle eşleşmeyenler liste dışıdır
              const options = matchMealOptions(splitOptions(planned), eaten, equivalents.map);
              const matchedIds = new Set(options.flatMap((o) => o.rows.flatMap((r) => (r.logged ? [r.logged.id] : []))));
              const extras = eaten.filter((f) => !matchedIds.has(f.id));
              // "Plana uygun say" için adaylar: bu öğünde yenmemiş plan satırları (ad başına bir kez)
              const pendingNames = [...new Map(
                options.flatMap((o) => o.rows.filter((r) => !r.logged).map((r) => [normalizeFoodName(r.planned.name), r.planned.name.trim()] as const)),
              ).values()];
              return (
                <Card key={mealType}>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm">{mealTypeIcons[mealType]} {mealLabel(mealType, detail.mealLabels)}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-1">
                    {options.map((option, optionIndex, all) => (
                      <div key={option.group} className="space-y-1">
                        {all.length > 1 && (
                          <p className="text-[11px] font-medium text-muted-foreground pt-1">{optionIndex > 0 ? 'veya · ' : ''}Seçenek {optionIndex + 1}</p>
                        )}
                        {option.rows.map(({ planned: p, logged, swapped }) => (
                          <div key={p.id} className={`flex items-center justify-between gap-2 text-sm px-2 py-1 rounded ${swapped ? 'bg-sky-500/10' : logged ? 'bg-green-500/10' : 'bg-secondary/40'}`}>
                            <span className={`min-w-0 ${logged ? 'text-foreground' : 'text-muted-foreground'}`}>
                              {swapped ? '⇄' : logged ? '✓' : '○'} {p.name}
                              {swapped && logged && <span className="ml-1 text-[10px] text-sky-700 dark:text-sky-400">{logged.name} yendi, uygun sayıldı</span>}
                            </span>
                            <MacroText macros={p} calories={p.calories} />
                          </div>
                        ))}
                      </div>
                    ))}
                    {extras.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-2 text-sm px-2 py-1 rounded bg-amber-500/10">
                        <span className="text-foreground min-w-0">+ {f.name} <span className="text-[10px] text-amber-700 dark:text-amber-400">liste dışı</span></span>
                        <span className="flex items-center gap-1 shrink-0">
                          {pendingNames.length === 1 && (
                            <Button variant="ghost" size="sm" className="h-6 px-1.5 gap-1 text-[11px] text-primary" onClick={() => equivalents.add(dietitianId, pendingNames[0], f.name)}>
                              <Check className="h-3 w-3" /> Plana uygun say
                            </Button>
                          )}
                          {pendingNames.length > 1 && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-6 px-1.5 gap-1 text-[11px] text-primary">
                                  <Check className="h-3 w-3" /> Plana uygun say
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="max-w-[18rem]">
                                <DropdownMenuLabel className="text-xs font-medium">Hangisinin yerine yendi?</DropdownMenuLabel>
                                {pendingNames.map((name) => (
                                  <DropdownMenuItem key={name} onSelect={() => equivalents.add(dietitianId, name, f.name)}>{name}</DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          <MacroText macros={f} calories={f.calories} />
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {equivalents.applicable.length > 0 && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm">Plana uygun saydıklarınız</CardTitle>
                <p className="text-xs text-muted-foreground">Bu danışan bunları yediğinde plana uymuş sayılır, her gün için geçerlidir. Kaldırırsanız uyum eski haline döner.</p>
              </CardHeader>
              <CardContent className="pt-0 space-y-1">
                {equivalents.applicable.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 text-sm px-2 py-1 rounded bg-sky-500/10">
                    <span className="min-w-0 truncate">
                      <span className="font-medium">{r.planned_name_normalized}</span> yerine <span className="font-medium">{r.substitute_name_normalized}</span>
                      {r.client_id === null && <span className="ml-1 text-[10px] text-muted-foreground">tüm danışanlarınız için</span>}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Kaldır"
                      onClick={() => {
                        const all = r.client_id === null ? ' Bu, tüm danışanlarınız için kaldırılır.' : '';
                        if (window.confirm(`"${r.planned_name_normalized} yerine ${r.substitute_name_normalized}" artık plana uygun sayılmasın mı?${all}`)) equivalents.remove(r.id);
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Dialog open={targetDraft !== null} onOpenChange={(open) => { if (!open) setTargetDraft(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Günlük makro hedefleri</DialogTitle>
            <DialogDescription>Danışan bu hedefleri ana sayfasındaki makro kartında görür.</DialogDescription>
          </DialogHeader>
          {targetDraft && <MacroTargetInputs idPrefix="client-target" value={targetDraft} onChange={setTargetDraft} />}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTargetDraft(null)}>Vazgeç</Button>
            <Button onClick={saveTargets} disabled={savingTargets} className="gap-1.5">
              {savingTargets && <Loader2 className="h-4 w-4 animate-spin" />} Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="py-3"><CardTitle className="text-sm">Son 7 gün</CardTitle></CardHeader>
        <CardContent className="pt-0">
          {weekLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            <div className="grid grid-cols-3 gap-3 text-center">
              {MACROS.map((m) => (
                <div key={m.key}><p className="text-lg font-semibold text-foreground">{weekAvg[m.key]} g</p><p className="text-xs text-muted-foreground">{m.label.toLocaleLowerCase('tr-TR')}/gün</p></div>
              ))}
              <div><p className="text-lg font-semibold text-foreground">{weekAvg.water}</p><p className="text-xs text-muted-foreground">ml su/gün</p></div>
              <div><p className="text-lg font-semibold text-foreground">{weekAvg.exercise}</p><p className="text-xs text-muted-foreground">dk spor/gün</p></div>
              <div><p className="text-sm font-medium text-muted-foreground">{weekAvg.calories}</p><p className="text-[11px] text-muted-foreground/70">kcal/gün</p></div>
              <p className="col-span-3 text-[11px] text-muted-foreground">{weekAvg.tracked} günde kayıt var</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const Stat = ({ icon: Icon, label, value, sub }: { icon: typeof Droplets; label: string; value: string; sub: string }) => (
  <div className="bg-card rounded-xl p-3 shadow-card">
    <div className="flex items-center gap-1.5 text-muted-foreground mb-1"><Icon className="h-3.5 w-3.5" /><span className="text-xs">{label}</span></div>
    <p className="text-lg font-bold text-foreground leading-tight">{value}</p>
    <p className="text-[11px] text-muted-foreground">{sub}</p>
  </div>
);
