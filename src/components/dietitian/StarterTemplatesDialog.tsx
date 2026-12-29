import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { STARTER_TEMPLATES } from '@/content/starterTemplates';
import { STARTER_DAY_COUNT, STARTER_MEALS, StarterTemplate, groupStarters, starterDayMeals, starterGuide, starterTemplateName } from '@/lib/starterTemplates';
import { FOOD_RULE_KINDS, rulesOfKind } from '@/lib/foodRules';
import { mealTypeLabels } from '@/types/nutrition';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Diyetisyenin mevcut şablon adları: eklenmiş hazır şablonlar "Eklendi" olarak gösterilir */
  ownedNames: Set<string>;
  working: boolean;
  onAdd: (starter: StarterTemplate) => void;
}

// Uygulamayla gelen hazır şablonlar: önizleme ve diyetisyenin kendi şablonlarına kopyalama
export const StarterTemplatesDialog = ({ open, onOpenChange, ownedNames, working, onAdd }: Props) => {
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [addingKey, setAddingKey] = useState<string | null>(null);

  const add = async (starter: StarterTemplate) => {
    setAddingKey(starter.key);
    await onAdd(starter);
    setAddingKey(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Hazır şablonlar</DialogTitle>
          <DialogDescription>
            {STARTER_DAY_COUNT} günlük, günde {STARTER_MEALS.length} öğünlü başlangıç planları; besin listeleri ve danışan notlarıyla birlikte. Şablonlarınıza ekleyin, danışana uygulayın ve plan ekranında dilediğiniz gibi değiştirin.
            Besin değerleri uygulandıktan sonra plan ekranında hesaplanır.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {groupStarters(STARTER_TEMPLATES).map((group) => (
            <section key={group.category} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.category}</h3>
              <ul className="space-y-2">
                {group.items.map((starter) => {
                  const owned = ownedNames.has(starterTemplateName(starter));
                  const previewing = previewKey === starter.key;
                  return (
                    <li key={starter.key} className="rounded-lg border border-border p-3 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{starter.name}</p>
                          <p className="text-xs text-muted-foreground">{starter.description}</p>
                        </div>
                        {owned ? (
                          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary"><Check className="h-4 w-4" /> Eklendi</span>
                        ) : (
                          <Button size="sm" className="shrink-0 gap-1.5" disabled={working} onClick={() => add(starter)}>
                            {addingKey === starter.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                            Ekle
                          </Button>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                        aria-expanded={previewing}
                        onClick={() => setPreviewKey(previewing ? null : starter.key)}
                      >
                        {previewing ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {previewing ? 'Önizlemeyi kapat' : 'Önizle'}
                      </Button>
                      {previewing && (
                        <dl className="space-y-1.5 rounded-md bg-secondary/50 p-2.5 text-xs">
                          {starterDayMeals(starter, 0).map(({ mealType, foods }) => (
                            <div key={mealType}>
                              <dt className="font-medium text-foreground">1. gün · {mealTypeLabels[mealType]}</dt>
                              <dd className="text-muted-foreground">{foods.join(' · ')}</dd>
                            </div>
                          ))}
                          {FOOD_RULE_KINDS.map(({ kind, label }) => {
                            const items = rulesOfKind(starterGuide(starter).rules, kind);
                            if (items.length === 0) return null;
                            return (
                              <div key={kind}>
                                <dt className="font-medium text-foreground">{label}</dt>
                                <dd className="text-muted-foreground">{items.map((r) => r.name).join(' · ')}</dd>
                              </div>
                            );
                          })}
                          <div>
                            <dt className="font-medium text-foreground">Danışan notları</dt>
                            <dd className="text-muted-foreground">{starter.notes.join(' ')}</dd>
                          </div>
                        </dl>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
