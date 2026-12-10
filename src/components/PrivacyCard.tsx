import { Link } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { KVKK_CONFIG } from '@/config/kvkk';
import { buildKvkkConsent } from '@/content/kvkk';
import type { ConsentApi } from '@/hooks/useConsent';
import type { ConsentField } from '@/lib/consent';

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

const SHORT_LABEL: Record<string, { field: ConsentField; label: string }> = {
  processing: { field: 'consent_processing', label: 'Verilerimin işlenmesi' },
  transfer: { field: 'consent_transfer', label: 'Yurt dışındaki (Almanya) sunucularda saklanması' },
  photos: { field: 'consent_photos', label: 'Öğün fotoğraflarımın diyetisyenimle paylaşılması' },
};

interface Props {
  consent: ConsentApi;
  /** Rıza geri alındıktan sonra (veriler silindi): oturum kapatılır */
  onWithdrawn: () => void;
}

// Ayarlar > Gizlilik ve KVKK: aydınlatma metni, verilen rızalar (tarihleriyle),
// fotoğraf rızasını açıp kapatma, rızayı geri alıp verileri silme.
export const PrivacyCard = ({ consent, onWithdrawn }: Props) => {
  const showConsents = consent.active && consent.hasConsent;
  const photosOn = consent.current?.consent_photos === true;

  const withdraw = async () => {
    if (await consent.withdraw()) onWithdrawn();
  };

  return (
    <Card id="gizlilik-kvkk">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Gizlilik ve KVKK
        </CardTitle>
        <CardDescription>Verilerinizin nasıl işlendiğini okuyun, rızalarınızı yönetin.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button asChild variant="outline" size="sm"><Link to="/kvkk">Aydınlatma Metni'ni oku</Link></Button>

        {showConsents && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Verdiğiniz rızalar <span className="font-normal text-muted-foreground">(metin versiyonu {consent.current?.text_version})</span></p>
            <ul className="space-y-3">
              {buildKvkkConsent().items.map((item) => {
                const { field, label } = SHORT_LABEL[item.key];
                const date = formatDate(consent.since(field));
                const given = item.required || photosOn;
                return (
                  <li key={item.key} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">{label} <span className="text-muted-foreground">{item.tag}</span></p>
                      <p className="text-xs text-muted-foreground">
                        {given ? `${date} tarihinde verildi.` : date ? `Verilmedi (${date}).` : 'Verilmedi.'}
                      </p>
                    </div>
                    {!item.required && (
                      <Switch
                        checked={photosOn}
                        disabled={consent.working}
                        onCheckedChange={(on) => consent.setPhotos(on)}
                        aria-label="Fotoğraf rızası"
                        data-consent-switch="photos"
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {KVKK_CONFIG.iletisimEposta && (
          <p className="text-xs text-muted-foreground">
            Verilerinizle ilgili talepleriniz (bilgi alma, düzeltme, silme) için: {KVKK_CONFIG.iletisimEposta}
          </p>
        )}

        {showConsents && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={consent.working} className="gap-2 text-destructive hover:text-destructive">
                {consent.working && <Loader2 className="h-4 w-4 animate-spin" />}
                Rızamı geri al ve verilerimi sil
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Rızanız geri alınsın ve verileriniz silinsin mi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Öğünleriniz, ölçüleriniz, mesajlarınız, fotoğraflarınız ve planınız kalıcı olarak silinir; bu işlem geri alınamaz.
                  Hesabınız kilitlenir ve uygulamayı kullanmaya devam edemezsiniz. Diyetisyeninize bilgi verilir.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Vazgeç</AlertDialogCancel>
                <AlertDialogAction onClick={withdraw} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Rızamı geri al ve sil
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </CardContent>
    </Card>
  );
};
