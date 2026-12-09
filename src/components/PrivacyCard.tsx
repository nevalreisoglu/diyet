import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { KVKK_CONTROLLER } from '@/content/kvkk';
import { ConsentKind } from '@/lib/consent';

interface Props {
  /** Onay kaydı etkin mi (metinler yayımlandı ve tablo var) */
  available: boolean;
  required: ConsentKind[];
  working: boolean;
  dateOf: (kind: ConsentKind) => string | null;
  onWithdraw: () => Promise<boolean>;
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

// Ayarlar: metinleri okuma, onay tarihi, açık rızayı geri alma
export const PrivacyCard = ({ available, required, working, dateOf, onWithdraw }: Props) => {
  const noticeDate = formatDate(dateOf('notice'));
  const explicitDate = formatDate(dateOf('explicit'));
  const canWithdraw = available && required.includes('explicit') && !!explicitDate;

  const withdraw = () => {
    if (!window.confirm('Açık rızanızı geri alırsanız uygulamayı kullanmaya devam edemezsiniz. Kayıtlarınız kendiliğinden silinmez; silinmesini ayrıca talep edebilirsiniz. Rızanız geri alınsın mı?')) return;
    onWithdraw();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Kişisel veriler (KVKK)
        </CardTitle>
        <CardDescription>Verilerinizin nasıl işlendiğini okuyun, onayınızı yönetin.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {available && (
          <ul className="space-y-1 text-sm text-muted-foreground">
            {noticeDate && <li>Aydınlatma Metni: {noticeDate} tarihinde okundu.</li>}
            {explicitDate && <li>Açık rıza: {explicitDate} tarihinde verildi.</li>}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Verilerinizle ilgili talepleriniz (bilgi alma, düzeltme, silme) için: {KVKK_CONTROLLER.email}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link to="/kvkk">Metinleri oku</Link></Button>
          {canWithdraw && (
            <Button variant="outline" size="sm" onClick={withdraw} disabled={working} className="text-destructive hover:text-destructive">
              Açık rızamı geri al
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
