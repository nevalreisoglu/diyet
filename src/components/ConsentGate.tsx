import { ReactNode, useState } from 'react';
import { Leaf, Loader2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { KvkkNoticeText } from '@/components/KvkkText';
import { buildKvkkConsent, buildKvkkNotice, ConsentKey, KvkkVars } from '@/content/kvkk';

const Shell = ({ subtitle, children }: { subtitle: string; children: ReactNode }) => (
  <div className="min-h-screen bg-background gradient-hero">
    <main className="container max-w-2xl mx-auto px-4 py-6 pb-safe space-y-5">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-glow">
          <Leaf className="h-5 w-5 text-primary-foreground" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-foreground">Beslenme Günlüğü</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      {children}
    </main>
  </div>
);

interface Props {
  vars: KvkkVars;
  working: boolean;
  onAccept: (choices: { photos: boolean }) => Promise<boolean>;
  /** "Kabul etmiyorum": oturum kapatılır ve bilgi gösterilir */
  onDecline: () => void;
}

// İlk giriş akışı: önce Aydınlatma Metni, ardından Açık Rıza. Rıza verilmeden hiçbir ekrana geçilmez.
// Onay kutuları işaretsiz gelir; ilk ikisi işaretlenmeden "Onaylıyorum" pasif kalır.
export const ConsentGate = ({ vars, working, onAccept, onDecline }: Props) => {
  const [step, setStep] = useState<'notice' | 'consent'>('notice');
  const [checked, setChecked] = useState<Record<ConsentKey, boolean>>({ processing: false, transfer: false, photos: false });
  const notice = buildKvkkNotice(vars);
  const consent = buildKvkkConsent();
  const ready = consent.items.every((item) => !item.required || checked[item.key]);

  if (step === 'notice') {
    return (
      <Shell subtitle="Devam etmeden önce lütfen aydınlatma metnini okuyun.">
        <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <h2 className="flex items-start gap-2 font-semibold text-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {notice.title}</h2>
          <KvkkNoticeText vars={vars} />
        </section>
        <Button onClick={() => { setStep('consent'); window.scrollTo(0, 0); }} className="w-full sm:w-auto">Okudum, devam et</Button>
      </Shell>
    );
  }

  return (
    <Shell subtitle="Uygulamayı kullanabilmeniz için açık rızanız gerekir.">
      <section className="rounded-2xl border border-border bg-card p-4 space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> {consent.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{consent.versionLine}</p>
        </div>
        <p className="text-sm text-foreground">{consent.intro}</p>
        <div className="space-y-3">
          {consent.items.map((item) => (
            <label key={item.key} className="flex items-start gap-3 cursor-pointer">
              <Checkbox
                checked={checked[item.key]}
                onCheckedChange={(c) => setChecked((prev) => ({ ...prev, [item.key]: c === true }))}
                className="mt-0.5"
                data-consent={item.key}
              />
              <span className="text-sm text-foreground"><strong>{item.tag}</strong> {item.text}</span>
            </label>
          ))}
        </div>
        {consent.closing.map((p) => <p key={p} className="text-sm text-muted-foreground">{p}</p>)}
        <button type="button" onClick={() => { setStep('notice'); window.scrollTo(0, 0); }} className="text-xs text-muted-foreground underline hover:text-foreground">
          Aydınlatma Metni'ni yeniden oku
        </button>
      </section>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={onDecline} disabled={working} className="gap-2 text-muted-foreground"><LogOut className="h-4 w-4" /> Kabul etmiyorum</Button>
        <Button onClick={() => onAccept({ photos: checked.photos })} disabled={!ready || working} className="gap-2">
          {working && <Loader2 className="h-4 w-4 animate-spin" />}
          Onaylıyorum
        </Button>
      </div>
    </Shell>
  );
};

// Rızasını geri almış danışan: veriler silinmiştir, hesap kilitlidir.
export const ConsentLocked = ({ contactEmail, onSignOut }: { contactEmail: string; onSignOut: () => void }) => (
  <Shell subtitle="Hesabınız kilitli.">
    <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <h2 className="flex items-center gap-2 font-semibold text-foreground"><Lock className="h-4 w-4 text-primary" /> Rızanızı geri aldınız</h2>
      <p className="text-sm text-muted-foreground">
        Açık rızanızı geri aldığınız için hesabınız kilitlendi ve uygulamadaki verileriniz silindi. Uygulamayı yeniden kullanmak isterseniz diyetisyeninizle iletişime geçebilirsiniz.
      </p>
      {contactEmail && <p className="text-sm text-muted-foreground">Verilerinizle ilgili talepleriniz için: {contactEmail}</p>}
    </section>
    <Button variant="outline" onClick={onSignOut} className="gap-2"><LogOut className="h-4 w-4" /> Çıkış yap</Button>
  </Shell>
);
