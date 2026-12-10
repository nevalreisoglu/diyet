import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FreeTextWarning } from '@/components/KvkkText';
import { CHECKIN_REASONS, CheckinReason, HardestMeal, MAX_CHECKIN_NOTE, NO_HARD_MEAL } from '@/lib/clientVoice';
import { MealType } from '@/types/nutrition';

interface Props {
  question: string;
  meals: { type: MealType; label: string }[];
  onSubmit: (meal: HardestMeal, reason: CheckinReason | null, note: string) => void;
  onDismiss: () => void;
}

// Haftada bir çıkan tek soru. Kapatılırsa o hafta tekrar sorulmaz.
export const WeeklyCheckinCard = ({ question, meals, onSubmit, onDismiss }: Props) => {
  const [meal, setMeal] = useState<MealType | null>(null);
  const [reason, setReason] = useState<CheckinReason | null>(null);
  const [note, setNote] = useState('');

  return (
    <Card className="border-primary/30">
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-foreground">{question}</p>
            <p className="text-xs text-muted-foreground">Yanıtını diyetisyenin görür.</p>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 -mt-1 -mr-2 text-muted-foreground" onClick={onDismiss} aria-label="Bu hafta sorma">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {meals.map((m) => (
            <Button key={m.type} type="button" size="sm" variant={meal === m.type ? 'default' : 'outline'} aria-pressed={meal === m.type} onClick={() => setMeal(m.type)}>
              {m.label}
            </Button>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => onSubmit(NO_HARD_MEAL, null, '')}>Zorlanmadım</Button>
        </div>
        {meal && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Neden? (isteğe bağlı)</p>
              <div className="flex flex-wrap gap-2">
                {CHECKIN_REASONS.map((r) => (
                  <Button key={r.value} type="button" size="sm" variant={reason === r.value ? 'secondary' : 'outline'} aria-pressed={reason === r.value} onClick={() => setReason(reason === r.value ? null : r.value)}>
                    {r.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kısa not (isteğe bağlı)" maxLength={MAX_CHECKIN_NOTE} aria-label="Kısa not" />
              <Button type="button" onClick={() => onSubmit(meal, reason, note)}>Gönder</Button>
            </div>
            <FreeTextWarning />
          </div>
        )}
      </CardContent>
    </Card>
  );
};
