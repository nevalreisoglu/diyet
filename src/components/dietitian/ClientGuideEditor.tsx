import { useEffect, useState } from 'react';
import { ListChecks, Loader2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useClientGuide } from '@/hooks/useClientGuide';
import { FOOD_RULE_KINDS, FoodRule, FoodRuleKind, MAX_FOOD_RULES, MAX_GUIDE_NOTE, MAX_RULE_NAME, rulesOfKind } from '@/lib/foodRules';

interface Props {
  dietitianId: string;
  clientId: string;
}

const KIND_STYLE: Record<FoodRuleKind, string> = {
  forbidden: 'text-destructive',
  limited: 'text-amber-600 dark:text-amber-400',
  free: 'text-primary',
};

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase('tr-TR') === b.trim().toLocaleLowerCase('tr-TR');
const EMPTY_DRAFTS: Record<FoodRuleKind, string> = { forbidden: '', limited: '', free: '' };

// Diyetisyen tarafı: danışanın yasak / sınırlı / serbest besin listeleri ve genel notu.
// Şablon uygulandığında şablondaki listeler buraya eklenir; diyetisyen burada dilediği gibi değiştirir.
export const ClientGuideEditor = ({ dietitianId, clientId }: Props) => {
  const { guide, available, loading, saving, save } = useClientGuide(clientId, dietitianId);
  const [rules, setRules] = useState<FoodRule[]>([]);
  const [note, setNote] = useState('');
  const [drafts, setDrafts] = useState(EMPTY_DRAFTS);

  useEffect(() => {
    setRules(guide.rules);
    setNote(guide.note);
  }, [guide]);

  if (!available || loading) return null;

  const dirty = JSON.stringify(rules) !== JSON.stringify(guide.rules) || note.trim() !== guide.note.trim();
  const full = rules.length >= MAX_FOOD_RULES;

  // Elle eklenen besin başka bir listede yazılıysa oradan alınır: diyetisyenin son seçimi geçerlidir
  const add = (kind: FoodRuleKind) => {
    const names = drafts[kind].split(/[,;\n]+/).map((s) => s.trim().slice(0, MAX_RULE_NAME)).filter(Boolean);
    if (names.length === 0) return;
    setRules((current) => {
      const kept = current.filter((r) => !names.some((n) => sameName(n, r.name)));
      const unique = names.filter((n, i) => names.findIndex((m) => sameName(m, n)) === i);
      return [...kept, ...unique.map((name) => ({ kind, name }))].slice(0, MAX_FOOD_RULES);
    });
    setDrafts((d) => ({ ...d, [kind]: '' }));
  };

  const remove = (rule: FoodRule) => setRules((current) => current.filter((r) => r !== rule));

  return (
    <Card>
      <CardHeader className="py-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="h-4 w-4 text-primary" /> Beslenme rehberi
        </CardTitle>
        <CardDescription>
          Danışan bu listeleri ve notu ana ekranında görür. Şablon uyguladığınızda şablondaki listeler buraya eklenir.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {FOOD_RULE_KINDS.map(({ kind, label, hint }) => {
            const items = rulesOfKind(rules, kind);
            return (
              <div key={kind} className="space-y-2">
                <div>
                  <p className={`text-sm font-semibold ${KIND_STYLE[kind]}`}>{label} {items.length > 0 && <span className="font-normal text-muted-foreground">({items.length})</span>}</p>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
                {items.length > 0 && (
                  <ul className="space-y-1">
                    {items.map((rule) => (
                      <li key={rule.name} className="flex items-start gap-1 rounded-md border border-border px-2 py-1.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-foreground break-words">{rule.name}</p>
                          {rule.note && <p className="text-xs text-muted-foreground break-words">{rule.note}</p>}
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(rule)} aria-label={`${rule.name} satırını ${label} listesinden çıkar`}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={(e) => { e.preventDefault(); add(kind); }} className="flex gap-1.5">
                  <Input
                    id={`guide-add-${kind}`}
                    value={drafts[kind]}
                    onChange={(e) => setDrafts((d) => ({ ...d, [kind]: e.target.value }))}
                    placeholder="Besin ekle"
                    aria-label={`${label} listesine besin ekle`}
                    disabled={full}
                    className="h-8 text-sm"
                  />
                  <Button type="submit" size="icon" variant="outline" className="h-8 w-8 shrink-0" disabled={full || !drafts[kind].trim()} aria-label={`${label} listesine ekle`}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            );
          })}
        </div>
        {full && <p className="text-xs text-muted-foreground">Liste sınırına ulaşıldı ({MAX_FOOD_RULES} satır). Yeni besin eklemek için bazı satırları çıkarın.</p>}
        <div className="space-y-1.5">
          <Label htmlFor="guide-note">Danışana not</Label>
          <Textarea id="guide-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_GUIDE_NOTE} rows={4} placeholder="Örn. Öğün atlama; suyu öğün aralarında iç." />
        </div>
        <div className="flex items-center justify-end gap-3">
          {dirty && <span className="text-xs text-muted-foreground">Kaydedilmemiş değişiklik var</span>}
          <Button size="sm" onClick={() => save({ rules, note })} disabled={!dirty || saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Rehberi kaydet
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
