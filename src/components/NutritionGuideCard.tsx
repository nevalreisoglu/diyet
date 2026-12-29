import { ListChecks } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useClientGuide } from '@/hooks/useClientGuide';
import { FOOD_RULE_KINDS, FoodRuleKind, isEmptyGuide, rulesOfKind } from '@/lib/foodRules';

const KIND_STYLE: Record<FoodRuleKind, string> = {
  forbidden: 'text-destructive',
  limited: 'text-amber-600 dark:text-amber-400',
  free: 'text-primary',
};

// Danışan tarafı: diyetisyenin hazırladığı besin listeleri ve not. Rehber boşsa kart hiç gösterilmez.
export const NutritionGuideCard = ({ userId }: { userId?: string }) => {
  const { guide, available, loading } = useClientGuide(userId);
  if (!userId || !available || loading || isEmptyGuide(guide)) return null;
  const noteLines = guide.note.split('\n').map((l) => l.trim()).filter(Boolean);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="h-5 w-5 text-primary" /> Beslenme rehberim
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {guide.rules.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {FOOD_RULE_KINDS.map(({ kind, label }) => {
              const items = rulesOfKind(guide.rules, kind);
              if (items.length === 0) return null;
              return (
                <div key={kind} className="space-y-1.5">
                  <p className={`text-sm font-semibold ${KIND_STYLE[kind]}`}>{label}</p>
                  <ul className="space-y-1.5">
                    {items.map((rule) => (
                      <li key={rule.name} className="text-sm text-foreground">
                        {rule.name}
                        {rule.note && <span className="block text-xs text-muted-foreground">{rule.note}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
        {noteLines.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-foreground">Diyetisyenimin notları</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {noteLines.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
