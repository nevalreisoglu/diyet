import { useState } from 'react';
import { Leaf, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { KvkkConsentText, KvkkNoticeText } from '@/components/KvkkText';
import { KVKK_CONSENT, KVKK_NOTICE } from '@/content/kvkk';
import { ConsentKind } from '@/lib/consent';

interface Props {
  /** Bu kullanıcıdan istenen onaylar (danışan: aydınlatma + açık rıza; diyetisyen: aydınlatma) */
  required: ConsentKind[];
  working: boolean;
  onAccept: () => Promise<boolean>;
  onSignOut: () => void;
}

// Onay verilmeden uygulama kullanılamaz. Aydınlatma ve açık rıza ayrı metin, ayrı kutudur;
// kutular önceden işaretli gelmez.
export const ConsentGate = ({ required, working, onAccept, onSignOut }: Props) => {
  const needsExplicit = required.includes('explicit');
  const [notice, setNotice] = useState(false);
  const [explicit, setExplicit] = useState(false);
  const ready = notice && (!needsExplicit || explicit);

  return (
    <div className="min-h-screen bg-background gradient-hero">
      <main className="container max-w-2xl mx-auto px-4 py-6 pb-safe space-y-5">
        <header className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-glow">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-foreground">Kişisel verileriniz</h1>
            <p className="text-sm text-muted-foreground">Devam etmeden önce lütfen aşağıdaki metinleri okuyun.</p>
          </div>
        </header>

        <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <h2 className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> {KVKK_NOTICE.title}</h2>
          <div className="max-h-72 overflow-y-auto rounded-xl bg-secondary/40 p-3" tabIndex={0}>
            <KvkkNoticeText />
          </div>
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox checked={notice} onCheckedChange={(c) => setNotice(c === true)} className="mt-0.5" />
            <span className="text-sm text-foreground">Aydınlatma Metni'ni okudum.</span>
          </label>
        </section>

        {needsExplicit && (
          <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <h2 className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> {KVKK_CONSENT.title}</h2>
            <div className="max-h-72 overflow-y-auto rounded-xl bg-secondary/40 p-3" tabIndex={0}>
              <KvkkConsentText />
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <Checkbox checked={explicit} onCheckedChange={(c) => setExplicit(c === true)} className="mt-0.5" />
              <span className="text-sm text-foreground">
                Sağlık verilerimin işlenmesine, yurt dışına aktarılmasına ve bağlandığım diyetisyenle paylaşılmasına açık rıza veriyorum.
              </span>
            </label>
            <p className="text-xs text-muted-foreground">
              Uygulamanın tamamı beslenme ve ölçüm verisi işlediği için açık rıza olmadan kullanılamaz. Rızanızı sonradan Ayarlar'dan geri alabilirsiniz.
            </p>
          </section>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={onSignOut} className="gap-2 text-muted-foreground"><LogOut className="h-4 w-4" /> Onaylamadan çıkış yap</Button>
          <Button onClick={onAccept} disabled={!ready || working} className="gap-2">
            {working && <Loader2 className="h-4 w-4 animate-spin" />}
            Onaylıyorum, devam et
          </Button>
        </div>
      </main>
    </div>
  );
};
