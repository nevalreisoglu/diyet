import { useState } from 'react';
import { BookmarkPlus, LayoutTemplate, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { countDaysWithPlan, usePlanTemplates } from '@/hooks/usePlanTemplates';
import { formatDateLong } from '@/lib/dates';
import { MAX_TEMPLATE_NAME, overwriteWarning, TEMPLATE_DAY_COUNTS } from '@/lib/planTemplates';

interface Props {
  dietitianId: string;
  clientId: string;
  /** Plan düzenleyicide seçili gün: kaydederken ilk gün, uygularken başlangıç tarihi */
  date: string;
  disabled?: boolean;
  onApplied: () => void;
}

// "Şablon olarak kaydet" ve "Şablon uygula": bir danışanın planını başka danışanlarda yeniden kullanmak için
export const PlanTemplateActions = ({ dietitianId, clientId, date, disabled, onApplied }: Props) => {
  const { templates, available, working, saveFromClient, targetDatesFor, apply } = usePlanTemplates(dietitianId);
  const [saveOpen, setSaveOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [name, setName] = useState('');
  const [dayCount, setDayCount] = useState<number>(7);
  const [selected, setSelected] = useState<string | null>(null);

  if (!available) return null;

  const save = async () => {
    if (await saveFromClient(clientId, date, dayCount, name)) {
      setSaveOpen(false);
      setName('');
    }
  };

  const applySelected = async () => {
    if (!selected) return;
    const targets = await targetDatesFor(selected, date);
    if (!targets) return;
    let overwrites: number;
    try {
      overwrites = await countDaysWithPlan(clientId, targets);
    } catch {
      // Denetlenemiyorsa en kötü durumu varsay: onaysız üzerine yazma olmaz
      overwrites = targets.length;
    }
    const warning = overwriteWarning(targets.length, overwrites);
    if (warning && !window.confirm(warning)) return;
    if (await apply(selected, clientId, date)) {
      setApplyOpen(false);
      setSelected(null);
      onApplied();
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2 items-center">
        <Button variant="outline" size="sm" onClick={() => setApplyOpen(true)} disabled={disabled || working} className="gap-1.5">
          <LayoutTemplate className="h-4 w-4" /> Şablon uygula
        </Button>
        <Button variant="outline" size="sm" onClick={() => setSaveOpen(true)} disabled={disabled || working} className="gap-1.5">
          <BookmarkPlus className="h-4 w-4" /> Şablon olarak kaydet
        </Button>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Şablon olarak kaydet</DialogTitle>
            <DialogDescription>
              <span className="capitalize">{formatDateLong(date)}</span> gününden başlayan plan, öğün adları ve alternatif seçenekleriyle birlikte saklanır. Notlar şablona girmez.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="template-name">Şablon adı</Label>
              <Input id="template-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_TEMPLATE_NAME} placeholder="Örn. 1600 kcal başlangıç haftası" autoFocus />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium" id="template-days">Kaç gün?</p>
              <div className="flex gap-2" role="group" aria-labelledby="template-days">
                {TEMPLATE_DAY_COUNTS.map((n) => (
                  <Button key={n} type="button" size="sm" variant={dayCount === n ? 'default' : 'outline'} aria-pressed={dayCount === n} onClick={() => setDayCount(n)}>
                    {n} gün
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={save} disabled={working || !name.trim()} className="gap-2">
              {working && <Loader2 className="h-4 w-4 animate-spin" />}
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Şablon uygula</DialogTitle>
            <DialogDescription>
              Şablon <span className="capitalize">{formatDateLong(date)}</span> gününden başlayarak yazılır. Dolu günlerin üzerine yazmadan önce onayınız istenir.
            </DialogDescription>
          </DialogHeader>
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz şablonunuz yok. Bir danışanın planını "Şablon olarak kaydet" ile saklayabilirsiniz.</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto space-y-1.5" role="listbox" aria-label="Şablonlar">
              {templates.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected === t.id}
                    onClick={() => setSelected(t.id)}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm ${selected === t.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-secondary/50'}`}
                  >
                    <span className="font-medium text-foreground truncate">{t.name}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{t.day_count} gün</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button onClick={applySelected} disabled={working || !selected} className="gap-2">
              {working && <Loader2 className="h-4 w-4 animate-spin" />}
              Uygula
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
