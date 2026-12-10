import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { FreeTextWarning } from '@/components/KvkkText';
import { INTAKE_QUESTIONS, IntakeAnswers, MAX_INTAKE_TEXT } from '@/lib/clientVoice';

interface Props {
  open: boolean;
  initial: IntakeAnswers;
  saving: boolean;
  /** İlk gösterimde "Şimdi değil", düzenlemede "Vazgeç" */
  skipLabel: string;
  onSave: (answers: IntakeAnswers) => void;
  onSkip: () => void;
}

// Tanışma formu: en fazla altı soru, hepsi isteğe bağlı. Kapatmak atlamaktır.
export const IntakeDialog = ({ open, initial, saving, skipLabel, onSave, onSkip }: Props) => {
  const [answers, setAnswers] = useState<IntakeAnswers>(initial);

  useEffect(() => {
    if (open) setAnswers(initial);
  }, [open, initial]);

  const set = (id: keyof IntakeAnswers, value: string | undefined) =>
    setAnswers((prev) => {
      const next = { ...prev };
      if (value) next[id] = value;
      else delete next[id];
      return next;
    });

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onSkip(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Diyetisyenin seni tanısın</DialogTitle>
          <DialogDescription>
            Altı kısa soru. Hepsi isteğe bağlı; boş bırakabilir, sonra Ayarlar'dan değiştirebilirsin. Yanıtlarını yalnızca diyetisyenin görür.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {INTAKE_QUESTIONS.map((q) => (
            <div key={q.id} className="space-y-2">
              <p className="text-sm font-medium text-foreground" id={`intake-${q.id}`}>{q.prompt}</p>
              {q.options ? (
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`intake-${q.id}`}>
                  {q.options.map((o) => {
                    const selected = answers[q.id] === o.value;
                    return (
                      <Button
                        key={o.value}
                        type="button"
                        size="sm"
                        variant={selected ? 'default' : 'outline'}
                        aria-pressed={selected}
                        onClick={() => set(q.id, selected ? undefined : o.value)}
                      >
                        {o.label}
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <>
                <Textarea
                  value={answers[q.id] ?? ''}
                  onChange={(e) => set(q.id, e.target.value)}
                  placeholder={q.placeholder}
                  maxLength={MAX_INTAKE_TEXT}
                  rows={2}
                  aria-labelledby={`intake-${q.id}`}
                />
                <FreeTextWarning className="mt-1" />
                </>
              )}
            </div>
          ))}
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="ghost" onClick={onSkip} disabled={saving}>{skipLabel}</Button>
          <Button type="button" onClick={() => onSave(answers)} disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Kaydet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
