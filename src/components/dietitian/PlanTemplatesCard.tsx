import { useState } from 'react';
import { Check, LayoutTemplate, Pencil, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { usePlanTemplates } from '@/hooks/usePlanTemplates';
import { formatDateShort } from '@/lib/dates';
import { MAX_TEMPLATE_NAME } from '@/lib/planTemplates';
import { StarterTemplatesDialog } from '@/components/dietitian/StarterTemplatesDialog';

// Diyetisyen paneli: şablonları listeleme, yeniden adlandırma ve silme
export const PlanTemplatesCard = ({ dietitianId }: { dietitianId: string }) => {
  const { templates, available, loading, working, rename, remove, addStarter } = usePlanTemplates(dietitianId);
  const [startersOpen, setStartersOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);
  if (!available || loading) return null;

  const saveName = async () => {
    if (!editing) return;
    const current = templates.find((t) => t.id === editing.id);
    if (editing.value.trim() && editing.value.trim() !== current?.name) await rename(editing.id, editing.value);
    setEditing(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <LayoutTemplate className="h-4 w-4 text-primary" />
          Şablonlarım {templates.length > 0 && <span className="text-muted-foreground font-normal">({templates.length})</span>}
        </CardTitle>
        <CardDescription>Bir danışan için hazırladığınız planı saklayın ya da hazır şablonlardan ekleyin; danışanlara tek adımda uygulayın.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setStartersOpen(true)}>
          <Sparkles className="h-4 w-4" /> Hazır şablonlar
        </Button>
        <StarterTemplatesDialog
          open={startersOpen}
          onOpenChange={setStartersOpen}
          ownedNames={new Set(templates.map((t) => t.name))}
          working={working}
          onAdd={addStarter}
        />
        {templates.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Henüz şablon yok. Hazır şablonlardan ekleyebilir ya da bir danışanın Plan sekmesinde "Şablon olarak kaydet" ile oluşturabilirsiniz.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {templates.map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-2.5">
                {editing?.id === t.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); saveName(); }} className="flex flex-1 items-center gap-1.5">
                    <Input
                      autoFocus
                      value={editing.value}
                      maxLength={MAX_TEMPLATE_NAME}
                      onChange={(e) => setEditing({ id: t.id, value: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Escape') setEditing(null); }}
                      aria-label="Şablon adı"
                      className="h-8 text-sm"
                    />
                    <Button type="submit" size="icon" variant="ghost" className="h-8 w-8 shrink-0" disabled={working} aria-label="Adı kaydet"><Check className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => setEditing(null)} aria-label="Vazgeç"><X className="h-4 w-4" /></Button>
                  </form>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.day_count} gün · {formatDateShort(t.created_at.slice(0, 10))}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" onClick={() => setEditing({ id: t.id, value: t.name })} aria-label={`${t.name} şablonunu yeniden adlandır`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      disabled={working}
                      onClick={() => { if (window.confirm(`"${t.name}" şablonu silinsin mi? Daha önce uygulandığı planlar etkilenmez.`)) remove(t.id); }}
                      aria-label={`${t.name} şablonunu sil`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
