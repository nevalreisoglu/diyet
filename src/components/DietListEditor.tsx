import { useState } from 'react';
import { Loader2, Trash2, X, ListChecks, CalendarDays, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCustomFoods, CustomFood } from '@/hooks/useCustomFoods';
import { MealType, mealTypeLabels, mealTypeIcons } from '@/types/nutrition';
import { MacroText } from '@/components/MacroText';
import { selectTodayGroup, resolveDayFoods, EVERY_DAY_INDEX, DayGroup } from '@/lib/dayPlan';

const mealOrder: MealType[] = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];

const EVERY_DAY = 'Her gün';
const WEEKDAY_LABELS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

const sameLabel = (a: string, b: string) => a.trim().toLocaleLowerCase('tr-TR') === b.trim().toLocaleLowerCase('tr-TR');

// Seçilen gün için saklanacak indeks: gün zaten varsa onunki, yoksa hafta sırası (doluysa sıradaki boş indeks)
const dayIndexFor = (label: string, groups: DayGroup[]) => {
  const existing = groups.find((g) => sameLabel(g.label, label));
  if (existing) return existing.index;
  const preferred = WEEKDAY_LABELS.indexOf(label);
  if (preferred >= 0 && !groups.some((g) => g.index === preferred)) return preferred;
  return Math.max(WEEKDAY_LABELS.length - 1, ...groups.map((g) => g.index)) + 1;
};

interface DietListEditorProps {
  userId?: string;
}

export const DietListEditor = ({ userId }: DietListEditorProps) => {
  const { customFoods, loading, saving, addCustomFood, deleteCustomFood, deleteAllCustomFoods } = useCustomFoods(userId);
  const { toast } = useToast();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [day, setDay] = useState(EVERY_DAY);
  const [lookingUp, setLookingUp] = useState(false);

  const today = selectTodayGroup(customFoods);
  const hasDays = today.groups.length > 0;
  const activeGroup = hasDays
    ? today.groups.find((g) => g.index === selectedDay) ?? today.groups.find((g) => g.label === today.label) ?? today.groups[0]
    : null;
  const visibleFoods = activeGroup ? resolveDayFoods(customFoods, today.groups, activeGroup) : customFoods;

  // Hafta günleri + daha önce kaydedilmiş başka adlı günler (örn. "1. Gün")
  const dayOptions = [
    EVERY_DAY,
    ...WEEKDAY_LABELS,
    ...today.groups.map((g) => g.label).filter((l) => !WEEKDAY_LABELS.some((w) => sameLabel(w, l))),
  ];

  // Yiyeceğin makrolarını ve kalorisini AI ile tahmin eder
  const estimateNutrition = async (foodName: string): Promise<{ calories: number; protein: number | null; carbs: number | null; fat: number | null } | null> => {
    setLookingUp(true);
    try {
      const { data, error } = await supabase.functions.invoke('lookup-calories', { body: { foodName } });
      if (error || data?.error || !data?.calories) return null;
      const grams = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : null);
      return { calories: Math.round(data.calories), protein: grams(data.protein), carbs: grams(data.carbs), fat: grams(data.fat) };
    } catch {
      return null;
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    let cal = calories === '' ? null : Math.round(Number(calories));
    if (cal !== null && (!Number.isFinite(cal) || cal < 0)) {
      toast({ title: 'Geçersiz kalori', description: 'Kalori için 0 veya daha büyük bir sayı girin.', variant: 'destructive' });
      return;
    }
    // Makrolar her zaman tahmin edilir; kullanıcının yazdığı kalori korunur
    const estimate = await estimateNutrition(trimmed);
    if (cal === null) {
      if (!estimate) {
        toast({ title: 'Besin değerleri tahmin edilemedi', description: 'Lütfen kaloriyi kendiniz girin.', variant: 'destructive' });
        return;
      }
      cal = estimate.calories;
    }

    const everyDay = day === EVERY_DAY;
    const dayIndex = everyDay ? EVERY_DAY_INDEX : dayIndexFor(day, today.groups);
    const ok = await addCustomFood({
      name: trimmed,
      calories: cal,
      protein: estimate?.protein ?? null,
      carbs: estimate?.carbs ?? null,
      fat: estimate?.fat ?? null,
      meal_type: mealType,
      day_label: everyDay ? EVERY_DAY : day,
      day_index: dayIndex,
    });
    if (ok) {
      setName('');
      setCalories('');
      if (!everyDay) setSelectedDay(dayIndex);
    }
  };

  const busy = saving || lookingUp;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          Diyet Listem
        </CardTitle>
        <CardDescription>
          Diyetisyeninizin verdiği listeyi buraya girin; yiyecekler ana sayfada ilgili öğünün üstünde tek dokunuşla eklenebilir hale gelir.
          "Her gün" olarak girdikleriniz tüm günlerde, bir hafta gününe girdikleriniz yalnızca o gün görünür.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="diet-food-name">Yiyecek</Label>
            <Input
              id="diet-food-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn. 2 dilim tam buğday ekmeği"
              maxLength={120}
              disabled={!userId}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="diet-food-meal">Öğün</Label>
              <Select value={mealType} onValueChange={(v) => setMealType(v as MealType)}>
                <SelectTrigger id="diet-food-meal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {mealOrder.map((m) => (
                    <SelectItem key={m} value={m}>{mealTypeIcons[m]} {mealTypeLabels[m]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="diet-food-day">Gün</Label>
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger id="diet-food-day"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {dayOptions.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <Label htmlFor="diet-food-calories">Kalori (kcal)</Label>
              <Input
                id="diet-food-calories"
                type="number"
                inputMode="numeric"
                min={0}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="Boşsa tahmin edilir"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || !userId || !name.trim()} className="gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {lookingUp ? 'Besin değerleri tahmin ediliyor...' : 'Listeye Ekle'}
            </Button>
            {customFoods.length > 0 && (
              <Button type="button" variant="outline" onClick={deleteAllCustomFoods} disabled={busy} className="gap-2 text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" />
                Listeyi Temizle
              </Button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : customFoods.length === 0 ? (
          <p className="text-sm text-muted-foreground">Listeniz henüz boş.</p>
        ) : (
          <div className="space-y-4">
            {hasDays && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {today.groups.length} günlük liste
                  {today.label && <> · bugün: <span className="font-medium text-foreground">{today.label}</span></>}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {today.groups.map((g) => {
                    const active = activeGroup?.index === g.index;
                    return (
                      <button
                        key={g.index}
                        type="button"
                        onClick={() => setSelectedDay(g.index)}
                        className={`px-2.5 py-1 text-xs rounded-full transition-colors ${
                          active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                        }`}
                      >
                        {g.label}{g.label === today.label ? ' ·' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <MealGroups foods={visibleFoods} onDelete={deleteCustomFood} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const MealGroups = ({ foods, onDelete }: { foods: CustomFood[]; onDelete: (id: string) => void }) => {
  const grouped = mealOrder
    .map((mealType) => ({ mealType, foods: foods.filter((f) => f.meal_type === mealType) }))
    .filter((g) => g.foods.length > 0);
  const unassigned = foods.filter((f) => !f.meal_type || !(f.meal_type in mealTypeLabels));
  return (
    <div className="space-y-4">
      {grouped.map(({ mealType, foods: mealFoods }) => (
        <div key={mealType}>
          <p className="text-sm font-medium text-foreground mb-2">
            {mealTypeIcons[mealType]} {mealTypeLabels[mealType]}
          </p>
          <FoodChips foods={mealFoods} onDelete={onDelete} />
        </div>
      ))}
      {unassigned.length > 0 && (
        <div>
          <p className="text-sm font-medium text-foreground mb-2">Öğünü belirsiz</p>
          <FoodChips foods={unassigned} onDelete={onDelete} />
        </div>
      )}
    </div>
  );
};

const FoodChips = ({ foods, onDelete }: { foods: CustomFood[]; onDelete: (id: string) => void }) => (
  <div className="flex flex-wrap gap-2">
    {foods.map((food) => (
      <span key={food.id} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 text-sm bg-secondary text-secondary-foreground rounded-full">
        {food.name}
        <MacroText macros={food} calories={food.calories} layout="inline" className="text-xs" />
        <button
          type="button"
          onClick={() => onDelete(food.id)}
          className="p-0.5 rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
          aria-label={`${food.name} sil`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </span>
    ))}
  </div>
);
