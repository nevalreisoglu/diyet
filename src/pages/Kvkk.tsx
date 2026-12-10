import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KvkkConsentText, KvkkNoticeText } from '@/components/KvkkText';
import { KVKK_READY } from '@/config/kvkk';
import { buildKvkkConsent, buildKvkkNotice, kvkkVarsFor } from '@/content/kvkk';
import { useAuth } from '@/hooks/useAuth';
import { useMyDietitian } from '@/hooks/useDietitianLink';

// Herkese açık sayfa: aydınlatma metni ve açık rıza beyanı. Giriş yapmadan da okunur;
// o durumda (ya da danışan henüz bir diyetisyene bağlı değilse) diyetisyen alanları genel ifadeyle gösterilir.
const Kvkk = () => {
  const { user } = useAuth();
  const { dietitian } = useMyDietitian(user?.id);
  const vars = kvkkVarsFor(user ? dietitian : null);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="container max-w-2xl mx-auto px-4 py-6 pb-safe space-y-6">
        <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
          <Link to="/"><ArrowLeft className="h-4 w-4" /> Geri</Link>
        </Button>
        {!KVKK_READY && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
            Taslak: uygulama sahibinin adı ve başvuru e-postası henüz girilmedi; metin bu bilgiler eklendiğinde yürürlüğe girer.
          </p>
        )}
        <article className="space-y-3">
          <h1 className="text-2xl font-bold">{buildKvkkNotice(vars).title}</h1>
          <KvkkNoticeText vars={vars} />
        </article>
        <article className="space-y-3 border-t border-border pt-6">
          <h2 className="text-xl font-bold">{buildKvkkConsent().title}</h2>
          <KvkkConsentText />
        </article>
      </main>
    </div>
  );
};

export default Kvkk;
