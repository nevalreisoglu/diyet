import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MACROS, MacroKey, MacroTargets, caloriesFromMacros } from '@/lib/macros';

export type MacroTargetDraft = Record<MacroKey, string>;

export const toTargetDraft = (t: MacroTargets): MacroTargetDraft => ({
  protein: t.protein ? String(t.protein) : '',
  carbs: t.carbs ? String(t.carbs) : '',
  fat: t.fat ? String(t.fat) : '',
});

export const fromTargetDraft = (d: MacroTargetDraft): MacroTargets => {
  const parse = (text: string) => {
    const n = parseInt(text, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return { protein: parse(d.protein), carbs: parse(d.carbs), fat: parse(d.fat) };
};

interface Props {
  idPrefix: string;
  value: MacroTargetDraft;
  onChange: (next: MacroTargetDraft) => void;
}

/** Günlük makro hedefleri (gram); boş bırakılan makro hedefsiz kalır */
export const MacroTargetInputs = ({ idPrefix, value, onChange }: Props) => {
  const targets = fromTargetDraft(value);
  const kcal = caloriesFromMacros(targets);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 items-end gap-3">
        {MACROS.map((m) => (
          <div key={m.key} className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-${m.key}`} className="flex items-center gap-1.5 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
              {m.label} (g)
            </Label>
            <Input
              id={`${idPrefix}-${m.key}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={2000}
              placeholder="hedef yok"
              value={value[m.key]}
              onChange={(e) => onChange({ ...value, [m.key]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {kcal > 0 ? `Bu hedefler yaklaşık ${kcal} kcal eder. ` : ''}Boş bıraktığınız makro için hedef gösterilmez.
      </p>
    </div>
  );
};
