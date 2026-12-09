import { useState } from 'react';
import { ClipboardList, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { IntakeDialog } from '@/components/IntakeDialog';
import { useMyVoice } from '@/hooks/useClientVoice';
import { describeIntake } from '@/lib/clientVoice';

// Ayarlar: tanışma formu yanıtlarını görme ve düzenleme. Yalnızca bir diyetisyene bağlı danışana görünür.
export const IntakeSettingsCard = ({ userId }: { userId: string }) => {
  const { linked, intakeSeen, answers, saving, saveIntake } = useMyVoice(userId);
  const [open, setOpen] = useState(false);
  if (!linked || intakeSeen === null) return null;
  const lines = describeIntake(answers);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" />
          Tanışma formu
        </CardTitle>
        <CardDescription>Diyetisyeninin seni daha iyi tanıması için kısa yanıtların. Hepsi isteğe bağlı.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz yanıt yok.</p>
        ) : (
          <dl className="space-y-1.5">
            {lines.map((l) => (
              <div key={l.id} className="text-sm">
                <dt className="inline text-muted-foreground">{l.label}: </dt>
                <dd className="inline text-foreground">{l.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2">
          <Pencil className="h-4 w-4" />
          {lines.length === 0 ? 'Formu doldur' : 'Düzenle'}
        </Button>
        <IntakeDialog
          open={open}
          initial={answers}
          saving={saving}
          skipLabel="Vazgeç"
          onSkip={() => setOpen(false)}
          onSave={async (next) => { if (await saveIntake(next)) setOpen(false); }}
        />
      </CardContent>
    </Card>
  );
};
