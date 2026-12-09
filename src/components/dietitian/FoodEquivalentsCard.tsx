import { Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFoodEquivalents } from '@/hooks/useFoodEquivalents';

interface Props {
  clientNames: Map<string, string>;
}

// Diyetisyenin tanımladığı tüm eşdeğerlikler: görme ve silme. Yenileri Takip sekmesinde "Yerine say" ile eklenir.
export const FoodEquivalentsCard = ({ clientNames }: Props) => {
  const { rows, loading, remove } = useFoodEquivalents();
  if (loading) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Repeat className="h-4 w-4 text-primary" />
          Değişimlerim {rows.length > 0 && <span className="text-muted-foreground font-normal">({rows.length})</span>}
        </CardTitle>
        <CardDescription>
          Plandaki bir yiyeceğin yerine saydıklarınız. Uyum, geçmiş günler dahil buna göre hesaplanır; silerseniz eski haline döner.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Henüz değişim yok. Bir danışanın Takip sekmesinde, liste dışı bir kaydın yanındaki "Yerine say" ile ekleyebilirsiniz.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-foreground truncate">
                    <span className="font-medium">{r.planned_name_normalized}</span> yerine <span className="font-medium">{r.substitute_name_normalized}</span>
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {r.client_id === null ? 'Tüm danışanlarım' : `Yalnızca ${clientNames.get(r.client_id) ?? 'bağlantısı kaldırılmış danışan'}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    if (window.confirm(`"${r.planned_name_normalized} yerine ${r.substitute_name_normalized}" değişimi silinsin mi? Uyum eski haline döner.`)) remove(r.id);
                  }}
                  aria-label="Değişimi sil"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
