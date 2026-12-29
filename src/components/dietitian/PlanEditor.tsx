import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Plus, X, CopyPlus, Trash2, StickyNote, Calculator, Split, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MEAL_LABEL_LENGTH, MealType, mealLabel, mealTypeIcons } from '@/types/nutrition';
import { usePlanDay, PlanItem, needsEstimate } from '@/hooks/usePlanDay';
import { MacroText } from '@/components/MacroText';
import { EMPTY_RANGE, addRanges, caloriesFromMacros, formatMacroRange, hasMacros, macroRange, parseGrams, sumMacros } from '@/lib/macros';
import { usePlanSuggestions } from '@/hooks/usePlanSuggestions';
import { addDays, formatDateLong, todayStr } from '@/lib/dates';
import { MAX_MEAL_OPTIONS, calorieRange, formatRange, splitOptions } from '@/lib/planOptions';
import { countDaysWithPlan } from '@/hooks/usePlanTemplates';
import { overwriteWarning } from '@/lib/planTemplates';
import { PlanTemplateActions } from '@/components/dietitian/PlanTemplateActions';
import { MealTimeEditor } from '@/components/MealTimeEditor';

const mealTypes: MealType[] = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];

// Satır düzenleyicisindeki alanlar: makrolar önde, kalori sonda
const NUTRITION_FIELDS = [
  { key: 'protein', label: 'Protein g' },
  { key: 'carbs', label: 'Karb. g' },
  { key: 'fat', label: 'Yağ g' },
  { key: 'calories', label: 'kcal' },
] as const;
type NutritionDraft = { id: string } & Record<(typeof NUTRITION_FIELDS)[number]['key'], string>;

interface Props {
  dietitianId: string;
  clientId: string;
  date: string;
  onDateChange: (date: string) => void;
  /** Şablon uygulandıktan sonra çağrılır (ör. beslenme rehberini yenilemek için) */
  onTemplateApplied?: () => void;
}

// Eski sürümde kaldırılan kartlar yalnızca bu cihazda saklanıyordu; kayıtlı gün ayarı yoksa buradan aktarılır
const hiddenKey = (clientId: string) => `plan-hidden-meals:${clientId}`;
const readHidden = (clientId: string): MealType[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(hiddenKey(clientId)) ?? '[]');
    return Array.isArray(raw) ? mealTypes.filter((m) => raw.includes(m)) : [];
  } catch {
    return [];
  }
};

const splitEntries = (value: string) =>
  value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);

export const PlanEditor = ({ dietitianId, clientId, date, onDateChange, onTemplateApplied }: Props) => {
  const plan = usePlanDay(dietitianId, clientId, date);
  const [note, setNote] = useState('');
  // Taslaklar "öğün:set" anahtarıyla tutulur
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // Henüz yiyecek girilmemiş, yeni açılan alternatif setler (öğün -> set numarası)
  const [openOptions, setOpenOptions] = useState<Partial<Record<MealType, number>>>({});
  const [copyDate, setCopyDate] = useState(addDays(date, 1));
  const [editing, setEditing] = useState<NutritionDraft | null>(null);
  const [editingName, setEditingName] = useState<{ mealType: MealType; value: string } | null>(null);
  const [localHidden, setLocalHidden] = useState<MealType[]>(() => readHidden(clientId));
  const listId = useId();
  const suggestions = usePlanSuggestions(clientId, plan.items.length);

  useEffect(() => {
    setNote(plan.day?.note ?? '');
  }, [plan.day?.note, date]);

  useEffect(() => {
    setOpenOptions({});
    setDrafts({});
    setEditingName(null);
  }, [date, clientId]);

  useEffect(() => {
    setLocalHidden(readHidden(clientId));
  }, [clientId]);

  const migratedDay = useRef<string | null>(null);
  // Kaldırılan kartlar günle birlikte kaydedilir ki danışan ekranında da gizlensin
  const hidden = plan.hiddenMeals ?? localHidden;
  const { loading: planLoading, saving: planSaving, labelsSupported, day: planDay, hiddenMeals: savedHidden, setHiddenMeals } = plan;

  useEffect(() => {
    if (planLoading || planSaving || !labelsSupported || !planDay || savedHidden !== null || localHidden.length === 0) return;
    // Kayıt başarısız olursa aynı gün için tekrar tekrar denenmez
    if (migratedDay.current === planDay.id) return;
    migratedDay.current = planDay.id;
    setHiddenMeals(localHidden);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planLoading, planSaving, labelsSupported, planDay?.id, savedHidden, localHidden]);

  const updateHidden = async (next: MealType[]) => {
    setLocalHidden(next);
    if (labelsSupported) await setHiddenMeals(next);
  };

  const labelOf = (mealType: MealType) => mealLabel(mealType, plan.mealLabels);

  const saveName = async () => {
    if (!editingName) return;
    const { mealType, value } = editingName;
    setEditingName(null);
    if (value.trim() !== labelOf(mealType)) await plan.renameMeal(mealType, value);
  };

  // Geri eklenen kart, adı hemen yazılabilsin diye düzenleme kipinde açılır
  const showMeal = (mealType: MealType) => {
    updateHidden(hidden.filter((h) => h !== mealType));
    if (plan.labelsSupported) setEditingName({ mealType, value: labelOf(mealType) });
  };

  const hideMeal = async (mealType: MealType) => {
    const count = plan.items.filter((i) => i.meal_type === mealType).length;
    if (count > 0) {
      if (!window.confirm(`${labelOf(mealType)} öğünündeki ${count} satır bu günden silinsin mi?`)) return;
      await plan.removeMeal(mealType);
    }
    setOpenOptions((o) => ({ ...o, [mealType]: undefined }));
    updateHidden([...hidden.filter((m) => m !== mealType), mealType]);
  };

  // Yiyecek girilmiş öğünler gizlenmiş olsa da gösterilir
  const visibleMeals = mealTypes.filter((m) => !hidden.includes(m) || plan.items.some((i) => i.meal_type === m));
  const addableMeals = mealTypes.filter((m) => !visibleMeals.includes(m));

  const addDraft = async (mealType: MealType, group: number) => {
    const key = `${mealType}:${group}`;
    const names = splitEntries(drafts[key] ?? '');
    if (names.length === 0) return;
    await plan.addItems(names.map((name) => ({ meal_type: mealType, name, calories: 0, option_group: group })));
    setDrafts((d) => ({ ...d, [key]: '' }));
    setOpenOptions((o) => (o[mealType] === group ? { ...o, [mealType]: undefined } : o));
  };

  // Dolu güne kopyalama onaysız yapılmaz: hedef günlerden kaçının üzerine yazılacağı önce sorulur
  const copyWithConfirm = async (targets: string[]) => {
    const dates = targets.filter((d) => d !== date);
    if (dates.length === 0) return;
    let overwrites: number;
    try {
      overwrites = await countDaysWithPlan(clientId, dates);
    } catch {
      // Denetlenemiyorsa en kötü durumu varsay
      overwrites = dates.length;
    }
    const warning = overwriteWarning(dates.length, overwrites);
    if (warning && !window.confirm(warning)) return;
    await plan.copyTo(dates);
  };

  const startEditing = (it: PlanItem) => {
    const text = (v: number | null) => (v === null ? '' : String(v));
    setEditing({ id: it.id, protein: text(it.protein), carbs: text(it.carbs), fat: text(it.fat), calories: it.calories ? String(it.calories) : '' });
  };

  const saveEditing = async () => {
    if (!editing) return;
    const macros = { protein: parseGrams(editing.protein), carbs: parseGrams(editing.carbs), fat: parseGrams(editing.fat) };
    const typed = parseInt(editing.calories, 10);
    const calories = Number.isFinite(typed) && typed >= 0 ? typed : caloriesFromMacros(macros);
    setEditing(null);
    await plan.updateNutrition(editing.id, { calories, ...macros });
  };

  const missingCount = plan.items.filter(needsEstimate).length;
  // Alternatifli öğünlerde gün toplamı aralıktır
  const totalMacroRange = mealTypes.reduce(
    (acc, m) => addRanges(acc, macroRange(plan.items.filter((i) => i.meal_type === m))),
    EMPTY_RANGE,
  );
  const totalRange = mealTypes.reduce(
    (acc, m) => {
      const r = calorieRange(plan.items.filter((i) => i.meal_type === m));
      return { min: acc.min + r.min, max: acc.max + r.max };
    },
    { min: 0, max: 0 },
  );
  const isToday = date === todayStr();

  return (
    <div className="space-y-4">
      <datalist id={listId}>
        {suggestions.map((s) => <option key={s} value={s} />)}
      </datalist>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" onClick={() => onDateChange(addDays(date, -1))} aria-label="Önceki gün">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <Input type="date" value={date} onChange={(e) => e.target.value && onDateChange(e.target.value)} className="h-8 text-center w-40 mx-auto" />
          <p className="text-xs text-muted-foreground mt-1 capitalize">{formatDateLong(date)}{isToday ? ' · bugün' : ''}</p>
        </div>
        <Button variant="outline" size="icon" onClick={() => onDateChange(addDays(date, 1))} aria-label="Sonraki gün">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {missingCount > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <Button size="sm" onClick={plan.estimateMissing} disabled={plan.saving} className="gap-1.5">
            {plan.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
            Besin değerlerini hesapla ({missingCount})
          </Button>
        </div>
      )}

      {plan.loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="space-y-3">
        {visibleMeals.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">Henüz öğün yok. Aşağıdan öğün ekleyin.</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {visibleMeals.map((mealType) => {
            const items = plan.items.filter((i) => i.meal_type === mealType);
            const options: { group: number; items: PlanItem[] }[] = splitOptions(items);
            if (options.length === 0) options.push({ group: 1, items: [] });
            const pendingGroup = openOptions[mealType];
            if (pendingGroup !== undefined && !options.some((o) => o.group === pendingGroup)) options.push({ group: pendingGroup, items: [] });
            const hasAlternatives = options.length > 1;
            const range = calorieRange(items);
            const mealMacros = macroRange(items);
            const canAddOption = plan.optionsSupported && items.length > 0 && pendingGroup === undefined && options.length < MAX_MEAL_OPTIONS;
            return (
              <Card key={mealType}>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center justify-between">
                    {editingName?.mealType === mealType ? (
                      <form onSubmit={(e) => { e.preventDefault(); saveName(); }} className="flex flex-1 items-center gap-1.5 mr-2">
                        <span>{mealTypeIcons[mealType]}</span>
                        <Input
                          autoFocus
                          value={editingName.value}
                          maxLength={MAX_MEAL_LABEL_LENGTH}
                          onChange={(e) => setEditingName({ mealType, value: e.target.value })}
                          onFocus={(e) => e.target.select()}
                          onBlur={saveName}
                          onKeyDown={(e) => { if (e.key === 'Escape') setEditingName(null); }}
                          placeholder="Öğün adı"
                          aria-label="Öğün adı"
                          className="h-7 text-sm"
                        />
                      </form>
                    ) : plan.labelsSupported ? (
                      <button type="button" onClick={() => setEditingName({ mealType, value: labelOf(mealType) })} className="group flex items-center gap-1.5 min-w-0 text-left hover:text-primary" title="Öğün adını değiştir" aria-label={`${labelOf(mealType)} adını değiştir`}>
                        <span className="truncate">{mealTypeIcons[mealType]} {labelOf(mealType)}</span>
                        <Pencil className="h-3 w-3 shrink-0 text-muted-foreground group-hover:text-primary" />
                      </button>
                    ) : (
                      <span>{mealTypeIcons[mealType]} {labelOf(mealType)}</span>
                    )}
                    <span className="flex shrink-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
                      {plan.labelsSupported && (
                        <MealTimeEditor
                          scheduledTime={plan.mealTimes[mealType] ?? null}
                          onSave={(time) => plan.setMealTime(mealType, time)}
                          onClear={() => plan.setMealTime(mealType, null)}
                        />
                      )}
                      {items.some(hasMacros) && <span className="text-foreground/80 tabular-nums">{formatMacroRange(mealMacros)}</span>}
                      {range.max > 0 && <span className="text-[10px] text-muted-foreground/70 tabular-nums">{formatRange(range)} kcal</span>}
                      <button type="button" onClick={() => hideMeal(mealType)} disabled={plan.saving} className="p-1 rounded hover:text-destructive hover:bg-destructive/10" aria-label={`${labelOf(mealType)} öğününü kaldır`} title="Öğünü kaldır">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 pt-0">
                  {options.map((option, optionIndex) => {
                    const draftKey = `${mealType}:${option.group}`;
                    const optionCal = option.items.reduce((s, i) => s + i.calories, 0);
                    return (
                      <div key={option.group} className="space-y-1.5">
                        {optionIndex > 0 && (
                          <div className="flex items-center gap-2 py-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                            <span className="h-px flex-1 bg-border" />veya<span className="h-px flex-1 bg-border" />
                          </div>
                        )}
                        {hasAlternatives && (
                          <div className="flex items-center justify-between text-xs font-medium text-foreground">
                            <span>Seçenek {optionIndex + 1}</span>
                            <span className="flex items-center gap-1 font-normal text-muted-foreground">
                              <MacroText macros={option.items.some(hasMacros) ? sumMacros(option.items) : {}} calories={optionCal} layout="inline" />
                              {option.items.length === 0 && (
                                <button type="button" onClick={() => setOpenOptions((o) => ({ ...o, [mealType]: undefined }))} className="p-0.5 rounded hover:text-destructive" aria-label={`Seçenek ${optionIndex + 1} vazgeç`}>
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </span>
                          </div>
                        )}
                        {option.items.map((it) => editing?.id === it.id ? (
                          <form
                            key={it.id}
                            onSubmit={(e) => { e.preventDefault(); saveEditing(); }}
                            onKeyDown={(e) => { if (e.key === 'Escape') setEditing(null); }}
                            className="space-y-1.5 bg-secondary/50 rounded-lg px-2.5 py-2"
                          >
                            <p className="text-sm text-foreground truncate">{it.name}</p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {NUTRITION_FIELDS.map((f, index) => (
                                <label key={f.key} className="text-[10px] text-muted-foreground">
                                  {f.label}
                                  <Input
                                    autoFocus={index === 0}
                                    inputMode="decimal"
                                    value={editing[f.key]}
                                    onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}
                                    className="h-7 text-xs text-right px-1.5 mt-0.5"
                                  />
                                </label>
                              ))}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] text-muted-foreground">Kalori boşsa makrolardan hesaplanır</span>
                              <span className="flex gap-1.5">
                                <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditing(null)}>Vazgeç</Button>
                                <Button type="submit" size="sm" className="h-7 px-2 text-xs" disabled={plan.saving}>Kaydet</Button>
                              </span>
                            </div>
                          </form>
                        ) : (
                          <div key={it.id} className="flex items-center gap-2 text-sm bg-secondary/50 rounded-lg px-2.5 py-1.5">
                            <span className="flex-1 min-w-0 truncate text-foreground">{it.name}</span>
                            <button
                              type="button"
                              onClick={() => startEditing(it)}
                              className="shrink-0 rounded hover:bg-background/60 px-1"
                              title="Besin değerlerini düzenle"
                              aria-label={`${it.name} besin değerlerini düzenle`}
                            >
                              {needsEstimate(it) && !it.calories ? (
                                <span className="text-xs text-amber-600">hesaplanmadı</span>
                              ) : (
                                <>
                                  <MacroText macros={it} calories={it.calories} />
                                  {!hasMacros(it) && <span className="block text-[10px] text-amber-600 text-right">makro yok</span>}
                                </>
                              )}
                            </button>
                            <button type="button" onClick={() => plan.removeItem(it.id)} className="p-0.5 rounded hover:text-destructive" aria-label="Sil">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <form
                          onSubmit={(e) => { e.preventDefault(); addDraft(mealType, option.group); }}
                          className="flex gap-1.5"
                        >
                          <Input
                            list={listId}
                            value={drafts[draftKey] ?? ''}
                            onChange={(e) => setDrafts((d) => ({ ...d, [draftKey]: e.target.value }))}
                            placeholder="Yiyecek yaz, Enter'a bas (virgülle birden çok)"
                            aria-label={hasAlternatives ? `${labelOf(mealType)} seçenek ${optionIndex + 1} yiyecek` : `${labelOf(mealType)} yiyecek`}
                            className="h-8 text-sm"
                          />
                          <Button type="submit" size="icon" variant="outline" className="h-8 w-8 shrink-0" disabled={plan.saving || !(drafts[draftKey] ?? '').trim()} aria-label="Ekle">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </form>
                      </div>
                    );
                  })}
                  {canAddOption && (
                    <button
                      type="button"
                      onClick={() => setOpenOptions((o) => ({ ...o, [mealType]: Math.max(...options.map((x) => x.group)) + 1 }))}
                      className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline pt-1"
                    >
                      <Split className="h-3.5 w-3.5" /> Alternatif ekle
                    </button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        {addableMeals.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-2.5">
            <span className="text-xs font-medium text-muted-foreground">Öğün ekle:</span>
            {addableMeals.map((m) => (
              <Button key={m} type="button" variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={() => showMeal(m)}>
                <Plus className="h-3.5 w-3.5" /> {mealTypeIcons[m]} {labelOf(m)}
              </Button>
            ))}
          </div>
        )}
        </div>
      )}

      {plan.items.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="outline" size="sm" onClick={() => copyWithConfirm(Array.from({ length: 7 }, (_, i) => addDays(date, i + 1)))} disabled={plan.saving} className="gap-1.5">
            <CopyPlus className="h-4 w-4" /> Sonraki 7 güne kopyala
          </Button>
          <div className="flex items-center gap-1">
            <Input type="date" value={copyDate} onChange={(e) => setCopyDate(e.target.value)} className="h-8 w-36" />
            <Button variant="outline" size="sm" onClick={() => copyDate && copyWithConfirm([copyDate])} disabled={plan.saving || !copyDate}>
              Bu güne kopyala
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={() => window.confirm('Bu günün planı silinsin mi?') && plan.clearDay()} disabled={plan.saving} className="gap-1.5 text-destructive hover:text-destructive ml-auto">
            <Trash2 className="h-4 w-4" /> Günü temizle
          </Button>
        </div>
      )}

      <PlanTemplateActions dietitianId={dietitianId} clientId={clientId} date={date} disabled={plan.saving} onApplied={() => { plan.refetch(); onTemplateApplied?.(); }} />

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-1.5"><StickyNote className="h-4 w-4 text-primary" /> Güne not</span>
            <span className="text-xs font-normal text-muted-foreground text-right">
              <span className="font-medium text-foreground tabular-nums">Toplam {formatMacroRange(totalMacroRange)}</span>
              <span className="block text-[10px] text-muted-foreground/70 tabular-nums">{formatRange(totalRange)} kcal{missingCount > 0 ? ` · ${missingCount} satır hesaplanmadı` : ''}</span>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 pt-0">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Danışanın ana sayfasında görünür. Örn: Bugün su hedefini 2,5 L'ye çıkar."
            rows={2}
          />
          <Button size="sm" variant="outline" onClick={() => plan.saveNote(note)} disabled={plan.saving || note === (plan.day?.note ?? '')}>
            Notu kaydet
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
