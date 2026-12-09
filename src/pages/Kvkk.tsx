import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KvkkConsentText, KvkkNoticeText } from '@/components/KvkkText';
import { KVKK_CONSENT, KVKK_NOTICE, KVKK_PUBLISHED, KVKK_VERSION } from '@/content/kvkk';

// Herkese açık sayfa: aydınlatma metni ve açık rıza metni (giriş yapmadan okunabilir)
const Kvkk = () => (
  <div className="min-h-screen bg-background text-foreground">
    <main className="container max-w-2xl mx-auto px-4 py-6 pb-safe space-y-6">
      <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
        <Link to="/"><ArrowLeft className="h-4 w-4" /> Geri</Link>
      </Button>
      {!KVKK_PUBLISHED && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
          Taslak: bu metinler henüz yürürlükte değildir; hukuki inceleme sonrasında yayımlanacaktır.
        </p>
      )}
      <article className="space-y-3">
        <h1 className="text-2xl font-bold">{KVKK_NOTICE.title}</h1>
        <KvkkNoticeText />
      </article>
      <article className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xl font-bold">{KVKK_CONSENT.title}</h2>
        <KvkkConsentText />
      </article>
      <p className="text-xs text-muted-foreground">Metin sürümü: {KVKK_VERSION}</p>
    </main>
  </div>
);

export default Kvkk;
