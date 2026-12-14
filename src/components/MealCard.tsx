import { useState } from 'react';
import { Plus, X, ChevronDown, ChevronUp, ListPlus, Check } from 'lucide-react';
import { MealType, mealTypeIcons, FoodItem } from '@/types/nutrition';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { MealTimeEditor } from '@/components/MealTimeEditor';
import type { CustomFood } from '@/hooks/useCustomFoods';
import { splitOptions } from '@/lib/planOptions';
import { EquivalenceMap, matchMealOptions, normalizeFoodName } from '@/lib/planAdherence';
import { MacroText } from '@/components/MacroText';
import { sumMacros } from '@/lib/macros';

interface MealCardProps {
  mealType: MealType;
  /** Diyetisyenin verdiği öğün adı ya da varsayılan ad */
  label: string;
  foods: FoodItem[];
  plannedFoods?: CustomFood[];
  /** Diyetisyenin tanımladığı değişimler: plan satırı yerine sayılan yiyecekler */
  equivalents?: EquivalenceMap;
  scheduledTime?: string | null;
  onAddFood: () => void;
  onAddPlannedFoods?: (foods: CustomFood[]) => void;
  onRemoveFood: (foodId: string) => void;
  onUpdateTime: (time: string) => void;
  onClearTime: () => void;
  delay?: number;
}

const mealColorClasses: Record<MealType, string> = {
  breakfast: 'bg-meal-breakfast/10 border-meal-breakfast/20',
  lunch: 'bg-meal-lunch/10 border-meal-lunch/20',
  dinner: 'bg-meal-dinner/10 border-meal-dinner/20',
  snack1: 'bg-meal-snack/10 border-meal-snack/20',
  snack2: 'bg-meal-snack/10 border-meal-snack/20',
  snack3: 'bg-meal-snack/10 border-meal-snack/20',
};

const mealIconBgClasses: Record<MealType, string> = {
  breakfast: 'bg-meal-breakfast/20',
  lunch: 'bg-meal-lunch/20',
  dinner: 'bg-meal-dinner/20',
  snack1: 'bg-meal-snack/20',
  snack2: 'bg-meal-snack/20',
  snack3: 'bg-meal-snack/20',
};

const PREVIEW_COUNT = 5;

export const MealCard = ({
  mealType,
  label,
  foods,
  plannedFoods = [],
  equivalents,
  scheduledTime,
  onAddFood,
  onAddPlannedFoods,
  onRemoveFood,
  onUpdateTime,
  onClearTime,
  delay = 0,
}: MealCardProps) => {
  const [expanded, setExpanded] = useState(false);

  // Her kayıt, bütün seçenekler içinde en fazla bir plan satırına sayılır: aynı yiyecek iki seçenekte de
  // geçse bile yalnızca işaretlenen satır işaretli görünür. Hiçbir satırla eşleşmeyenler "ekstra".
  // Birebir eşleşmeyen satır, aynı öğünde eşdeğeri yenmişse "değişimle uyuldu" sayılır.
  const matchedIds = new Set<string>();
  const options = matchMealOptions(splitOptions(plannedFoods), foods, equivalents).map((option) => {
    const { rows } = option;
    rows.forEach((r) => { if (r.logged) matchedIds.add(r.logged.id); });
    const items = rows.map((r) => r.planned);
    return {
      group: option.group,
      rows,
      pending: rows.filter((r) => !r.logged).map((r) => r.planned),
      calories: items.reduce((sum, f) => sum + f.calories, 0),
      macros: sumMacros(items),
    };
  });
  type PlanRow = (typeof options)[number]['rows'][number];
  const substitutesOf = (name: string) => {
    const names = equivalents?.get(normalizeFoodName(name));
    return names && names.size > 0 ? [...names].join(', ') : null;
  };
  const extras = foods.filter((f) => !matchedIds.has(f.id));
  const hasPlan = plannedFoods.length > 0;
  // Başlıkta öğünde yenenlerin toplamı görünür
  const eatenCalories = foods.reduce((sum, f) => sum + f.calories, 0);
  const eatenMacros = sumMacros(foods);
  const hasAlternatives = options.length > 1;
  // Tek setli öğünde uzun liste kısaltılır; alternatifli öğünde setlerin tamamı görünür
  const collapsible = !hasAlternatives && !expanded;
  const hiddenCount = collapsible && options[0] ? Math.max(0, options[0].rows.length - PREVIEW_COUNT) : 0;

  const toggleRow = (row: PlanRow) => {
    if (row.logged) onRemoveFood(row.logged.id);
    else onAddPlannedFoods?.([row.planned]);
  };

  return (
    <div
      className={`rounded-2xl border p-4 transition-all duration-300 hover:shadow-card animate-slide-up ${mealColorClasses[mealType]}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${mealIconBgClasses[mealType]}`}
          >
            {mealTypeIcons[mealType]}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              {label}
            </h3>
            <div className="flex flex-wrap items-center gap-x-2">
              {foods.length > 0 && (
                <MacroText macros={eatenMacros} calories={eatenCalories} layout="inline" className="text-sm" />
              )}
              <MealTimeEditor
                scheduledTime={scheduledTime || null}
                onSave={onUpdateTime}
                onClear={onClearTime}
              />
            </div>
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary"
          onClick={onAddFood}
          title="Yiyecek ekle"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      {hasPlan && (
        <div className="space-y-1.5 pt-3 border-t border-border/50">
          {options.map((option, optionIndex) => {
            const visibleRows = collapsible ? option.rows.slice(0, PREVIEW_COUNT) : option.rows;
            return (
              <div key={option.group} className="space-y-1.5">
                {optionIndex > 0 && (
                  <div className="flex items-center gap-2 py-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />veya<span className="h-px flex-1 bg-border" />
                  </div>
                )}
                {hasAlternatives && (
                  <p className="flex items-center justify-between px-1 text-xs font-semibold text-foreground">
                    <span>Seçenek {optionIndex + 1}</span>
                    <MacroText macros={option.macros} calories={option.calories} layout="inline" className="font-normal" />
                  </p>
                )}
                {option.pending.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onAddPlannedFoods?.(option.pending)}
                    className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline mb-1"
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                    {hasAlternatives ? `Bu seçeneğin tümünü ekle (${option.pending.length})` : `Listedekilerin tümünü ekle (${option.pending.length})`}
                  </button>
                )}

                {visibleRows.map((row) => (
                  <div
                    key={row.planned.id}
                    onClick={() => toggleRow(row)}
                    className={`flex items-center gap-3 py-2 px-3 rounded-xl cursor-pointer transition-colors ${
                      row.swapped ? 'bg-sky-500/10' : row.logged ? 'bg-primary/10' : 'bg-background/50 hover:bg-background/80'
                    }`}
                  >
                    <Checkbox
                      checked={!!row.logged}
                      onCheckedChange={() => toggleRow(row)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={row.planned.name}
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-foreground truncate">{row.planned.name}</span>
                      {row.swapped && row.logged ? (
                        <span className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-400 truncate">
                          <Check className="h-3 w-3 shrink-0" /> {row.logged.name} yendi, plana uygun
                        </span>
                      ) : !row.logged && substitutesOf(row.planned.name) ? (
                        <span className="block text-[11px] text-muted-foreground truncate">yerine {substitutesOf(row.planned.name)} de olur</span>
                      ) : null}
                    </span>
                    <MacroText macros={row.logged ?? row.planned} calories={(row.logged ?? row.planned).calories} />
                  </div>
                ))}
              </div>
            );
          })}

          {!hasAlternatives && (hiddenCount > 0 || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-3 py-1"
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {expanded ? 'Daha az göster' : `${hiddenCount} tane daha göster`}
            </button>
          )}
        </div>
      )}

      {extras.length > 0 && (
        <div className="space-y-1.5 mt-3 pt-3 border-t border-border/50">
          {hasPlan && (
            <p className="text-xs font-medium text-muted-foreground px-1 mb-1">Liste dışı</p>
          )}
          {extras.map((food) => (
            <div
              key={food.id}
              className="flex items-center justify-between py-2 px-3 bg-background/50 rounded-xl group animate-scale-in"
            >
              <p className="flex-1 min-w-0 text-sm font-medium text-foreground truncate">{food.name}</p>
              <MacroText macros={food} calories={food.calories} />
              <button
                onClick={() => onRemoveFood(food.id)}
                className="ml-2 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                aria-label={`${food.name} sil`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!hasPlan && foods.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          Henüz yiyecek eklenmedi
        </p>
      )}
    </div>
  );
};
