import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { MacroProgress } from '@/components/MacroProgress';
import { useMacroTargets } from '@/hooks/useMacroTargets';
import { sumMacros } from '@/lib/macros';
import type { NewFood } from '@/hooks/useNutritionData';
import { QuickStats } from '@/components/QuickStats';
import { MealCard } from '@/components/MealCard';
import { AddFoodDialog } from '@/components/AddFoodDialog';
import { WaterTracker } from '@/components/WaterTracker';
import { BeverageTracker } from '@/components/BeverageTracker';
import { ExerciseTracker } from '@/components/ExerciseTracker';
import { useAuth } from '@/hooks/useAuth';
import { useNutritionData } from '@/hooks/useNutritionData';
import { useMealSchedules } from '@/hooks/useMealSchedules';
import { useTodayPlan } from '@/hooks/useTodayPlan';
import { StickyNote } from 'lucide-react';
import { useWaterData } from '@/hooks/useWaterData';
import { useBeverageData } from '@/hooks/useBeverageData';
import { useExerciseData } from '@/hooks/useExerciseData';
import { useBodyMeasurements } from '@/hooks/useBodyMeasurements';
import { useDailyCoach, CoachStats } from '@/hooks/useDailyCoach';
import { buildCoachMeals } from '@/lib/coachStats';
import { todayStr } from '@/lib/dates';
import { DailyCoachCard } from '@/components/DailyCoachCard';
import { NutritionGuideCard } from '@/components/NutritionGuideCard';
import { IntakeDialog } from '@/components/IntakeDialog';
import { WeeklyCheckinCard } from '@/components/WeeklyCheckinCard';
import { useMyVoice } from '@/hooks/useClientVoice';
import { useFoodEquivalents } from '@/hooks/useFoodEquivalents';
import { computePlanAdherence } from '@/lib/planAdherence';
import { MealType, mealLabel, mealTypeLabels } from '@/types/nutrition';
import { Loader2 } from 'lucide-react';
import { KvkkFooterLink } from '@/components/KvkkFooterLink';

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'snack3'];

const Index = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType | null>(null);
  const navigate = useNavigate();
  
  const { user, loading: authLoading } = useAuth();
  
  const {
    meals,
    targetCalories,
    loading: dataLoading,
    addFood,
    addFoods,
    removeFood,
    getTotalCalories,
    getMealFoods,
  } = useNutritionData(user?.id);
  const { targets: macroTargets } = useMacroTargets(user?.id);

  const { getScheduleForMeal, updateSchedule, clearSchedule } = useMealSchedules(user?.id);
  const { plannedFoods: customFoods, note: planNote, source: planSource, dayLabel: planDayLabel, mealLabels, hiddenMeals, mealTimes: planTimes } = useTodayPlan(user?.id);

  const { waterIntake, targetWater } = useWaterData(user?.id);
  const { beverages } = useBeverageData(user?.id);
  const { duration: exerciseMinutes } = useExerciseData(user?.id);
  const { measurements } = useBodyMeasurements(user?.id);
  const coach = useDailyCoach(user?.id);
  const voice = useMyVoice(user?.id);
  // Diyetisyenin bu danışan için tanımladığı değişimler; yalnızca diyetisyen planı için geçerli
  const { map: allEquivalents } = useFoodEquivalents(user?.id, !!user);

  const totalCalories = getTotalCalories();
  const totalMacros = useMemo(() => sumMacros(meals.flatMap((m) => m.foods)), [meals]);
  const equivalents = planSource === 'dietitian' ? allEquivalents : undefined;

  const adherence = useMemo(
    () => computePlanAdherence(customFoods, getMealFoods, equivalents),
    [customFoods, getMealFoods, equivalents]
  );


  // Diyetisyenin kaldırdığı öğünler gizlenir; danışanın o öğüne kaydı varsa yine de görünür
  const visibleMealTypes = mealTypes.filter(
    (m) => !hiddenMeals.includes(m) || getMealFoods(m).length > 0 || customFoods.some((f) => f.meal_type === m),
  );

  const buildCoachStats = (): CoachStats => {
    const latest = measurements[0];
    const previous = measurements[1];
    const delta = (a: number | null | undefined, b: number | null | undefined) =>
      a != null && b != null ? Math.round((a - b) * 10) / 10 : null;
    return {
      localDate: todayStr(),
      localHour: new Date().getHours(),
      macros: { protein: totalMacros.protein, carbs: totalMacros.carbs, fat: totalMacros.fat },
      macroTargets,
      meals: buildCoachMeals(visibleMealTypes, getMealFoods, adherence, mealLabels),
      calories: totalCalories,
      targetCalories,
      waterMl: waterIntake,
      targetWaterMl: targetWater,
      exerciseMinutes,
      coffee: beverages.coffee,
      tea: beverages.tea,
      mealsLogged: meals.filter((m) => m.foods.length > 0).length,
      adherence: adherence.planned > 0
        ? { planned: adherence.planned, done: adherence.done, pct: adherence.pct, missedMeals: adherence.missedMeals.map((m) => mealTypeLabels[m]) }
        : null,
      measurement: latest
        ? {
            measuredAt: latest.measured_at,
            weightKg: latest.weight_kg,
            weightDelta: delta(latest.weight_kg, previous?.weight_kg),
            bodyFatPct: latest.body_fat_pct,
            bodyFatDelta: delta(latest.body_fat_pct, previous?.body_fat_pct),
          }
        : null,
    };
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  const handleOpenAddFood = (mealType: MealType) => {
    setSelectedMealType(mealType);
    setDialogOpen(true);
  };

  const handleAddFood = (mealType: MealType, food: NewFood) => {
    addFood(mealType, food);
  };

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background gradient-hero">
      <Header />

      <main className="container max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-safe space-y-8">
        {/* Günün makroları; kalori kartın altında küçük bir satırdır */}
        <MacroProgress
          current={totalMacros}
          targets={macroTargets}
          calories={totalCalories}
          targetCalories={targetCalories}
          missing={totalMacros.missing}
          subtitle="Bugün aldıklarınız"
          emptyHint={<Link to="/settings" className="text-primary hover:underline">Makro hedefi belirle</Link>}
        />

        {/* Quick Stats */}
        <QuickStats
          protein={totalMacros.protein}
          targetProtein={macroTargets.protein}
          mealsLogged={meals.length}
          adherence={adherence}
        />

        {/* Haftalık tek soru */}
        {voice.checkinDue && (
          <WeeklyCheckinCard
            question={voice.checkinQuestion}
            meals={visibleMealTypes.map((m) => ({ type: m, label: mealLabel(m, mealLabels) }))}
            onSubmit={voice.submitCheckin}
            onDismiss={voice.dismissCheckin}
          />
        )}

        {/* AI Daily Coach */}
        <DailyCoachCard
          summary={coach.summary}
          loading={coach.loading}
          generating={coach.generating}
          canRefresh={coach.canRefresh}
          minutesSinceUpdate={coach.minutesSinceUpdate}
          onGenerate={() => coach.generate(buildCoachStats())}
        />

        {/* Diyetisyenin besin listeleri ve notları */}
        <NutritionGuideCard userId={user?.id} />

        {/* Trackers Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Günlük Takip</h2>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <WaterTracker userId={user?.id} compact />
            <BeverageTracker userId={user?.id} />
            <ExerciseTracker userId={user?.id} />
          </div>
        </section>

        {/* Meals Section */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-foreground">Öğünler</h2>
            {planSource === 'dietitian' && <span className="text-xs text-primary font-medium">Diyetisyeninizin bugünkü planı</span>}
            {planSource === 'own' && (
              <span className="text-xs text-muted-foreground">Diyet listeniz{planDayLabel ? ` · ${planDayLabel}` : ''}</span>
            )}
          </div>
          {planNote && (
            <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5">
              <StickyNote className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-muted-foreground">Diyetisyeninizin notu</p>
                <p className="text-sm text-foreground">{planNote}</p>
              </div>
            </div>
          )}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            {visibleMealTypes.map((mealType, index) => (
              <MealCard
                key={mealType}
                mealType={mealType}
                label={mealLabel(mealType, mealLabels)}
                foods={getMealFoods(mealType)}
                plannedFoods={customFoods.filter((f) => f.meal_type === mealType)}
                equivalents={equivalents}
                scheduledTime={getScheduleForMeal(mealType) ?? planTimes[mealType] ?? null}
                onAddFood={() => handleOpenAddFood(mealType)}
                onAddPlannedFoods={(list) => addFoods(mealType, list.map((f) => ({ name: f.name, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat, plan_item_id: f.id })))}
                onRemoveFood={(foodId) => removeFood(mealType, foodId)}
                onUpdateTime={(time) => updateSchedule(mealType, time)}
                onClearTime={() => clearSchedule(mealType)}
                delay={index * 100}
              />
            ))}
          </div>
        </section>

        <KvkkFooterLink className="pt-2" />
      </main>

      {/* Tanışma formu: diyetisyene bağlandıktan sonra bir kez; kapatmak atlamaktır */}
      <IntakeDialog
        open={voice.linked && voice.intakeSeen === false}
        initial={voice.answers}
        saving={voice.saving}
        skipLabel="Şimdi değil"
        onSave={voice.saveIntake}
        onSkip={voice.skipIntake}
      />

      {/* Add Food Dialog */}
      <AddFoodDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mealType={selectedMealType}
        label={selectedMealType ? mealLabel(selectedMealType, mealLabels) : undefined}
        onAddFood={handleAddFood}
        userId={user?.id}
      />
    </div>
  );
};

export default Index;
