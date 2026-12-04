import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Barcode,
  BellRing,
  Camera,
  Check,
  ClipboardList,
  Droplets,
  Leaf,
  LineChart,
  ListChecks,
  Mic,
  Ruler,
  Smartphone,
  Sparkles,
  Split,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const SIGNUP = '/auth?mode=signup';
const DIETITIAN_SIGNUP = '/auth?mode=signup&role=dietitian';

interface Feature {
  icon: LucideIcon;
  title: string;
  text: string;
}

const clientFeatures: Feature[] = [
  { icon: Camera, title: 'Fotoğrafla ekle', text: 'Tabağınızın fotoğrafını çekin, yapay zekâ yiyecekleri ve kalorisini çıkarsın.' },
  { icon: Mic, title: 'Sesle ekle', text: '“Bir kase yoğurt, iki dilim ekmek” demeniz yeterli.' },
  { icon: Barcode, title: 'Barkod okut', text: 'Paketli ürünlerin besin değerleri barkoddan gelir.' },
  { icon: Droplets, title: 'Su, çay, kahve, egzersiz', text: 'Günün geri kalanı da aynı ekranda, tek dokunuşla.' },
  { icon: Sparkles, title: 'Günlük yapay zekâ koçu', text: 'Gününüzü özetler, yarın için tek bir net öneri verir.' },
  { icon: LineChart, title: 'Kilo tahmini ve grafikler', text: 'Gidişatınıza göre hedef kilonuza ne zaman varacağınızı görün.' },
];

const dietitianFeatures: Feature[] = [
  { icon: UserPlus, title: 'Danışanı kodla bağlayın', text: 'Davet kodunu paylaşın, danışan uygulamadan size bağlansın.' },
  { icon: ClipboardList, title: 'Gün gün plan yazın', text: 'Öğünleri kendiniz adlandırın, yiyecekleri yazın; kalorileri yapay zekâ hesaplasın.' },
  { icon: Split, title: 'Alternatifli öğünler', text: 'Bir öğüne “veya” ile üç seçenek verin; danışan hepsini görsün.' },
  { icon: ListChecks, title: 'Uyum takibi', text: 'Danışan listenin ne kadarına uydu, neyi atladı, ne ekledi — gün gün.' },
  { icon: Ruler, title: 'Ölçümler', text: 'Kilo, yağ oranı ve çevre ölçülerinin seyrini tek yerde izleyin.' },
  { icon: BellRing, title: 'Güne not', text: 'Yazdığınız not danışanın ana sayfasında görünür.' },
];

const steps = [
  { title: 'Hesabınızı açın', text: 'E-posta ile bir dakikada. Danışan mısınız, diyetisyen mi, kayıtta seçersiniz.' },
  { title: 'Listenizi alın ya da yazın', text: 'Diyetisyeninizin planı ana sayfanıza düşer; diyetisyeniniz yoksa kendi listenizi girersiniz.' },
  { title: 'Yediğinizi işaretleyin', text: 'Listeden tek dokunuşla işaretleyin, liste dışını fotoğraf, ses ya da barkodla ekleyin.' },
];

const Logo = () => (
  <span className="flex items-center gap-2.5">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary shadow-glow">
      <Leaf className="h-5 w-5 text-primary-foreground" />
    </span>
    <span className="text-lg font-bold text-foreground">Beslenme Günlüğü</span>
  </span>
);

const FeatureGrid = ({ features }: { features: Feature[] }) => (
  <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
    {features.map(({ icon: Icon, title, text }) => (
      <li key={title} className="flex gap-3.5">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </li>
    ))}
  </ul>
);

// Danışan ana sayfasının temsili önizlemesi
const PhonePreview = () => {
  const eaten = 1120;
  const target = 1600;
  const circumference = 2 * Math.PI * 42;
  return (
    <div aria-hidden="true" className="relative mx-auto w-[280px] sm:w-[300px]">
      <div className="absolute -inset-8 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative rounded-[2.5rem] border border-border bg-foreground/90 p-2.5 shadow-[var(--shadow-lg)]">
        <div className="space-y-3 overflow-hidden rounded-[2rem] bg-background p-4">
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
            <svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" className="stroke-secondary" />
              <circle
                cx="50" cy="50" r="42" fill="none" strokeWidth="10" strokeLinecap="round"
                className="stroke-primary"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - eaten / target)}
              />
            </svg>
            <div>
              <p className="text-xs text-muted-foreground">Günlük kalori</p>
              <p className="text-2xl font-bold tabular-nums text-foreground">{eaten}</p>
              <p className="text-xs text-muted-foreground">/ {target} kcal</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">☀️ Öğle Yemeği</p>
              <p className="text-xs tabular-nums text-muted-foreground">420 kcal</p>
            </div>
            <p className="mb-1.5 text-[11px] font-medium text-foreground">Seçenek 1</p>
            {['Izgara köfte', 'Bulgur pilavı'].map((name) => (
              <div key={name} className="mb-1.5 flex items-center gap-2 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs text-foreground">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3 w-3" />
                </span>
                {name}
              </div>
            ))}
            <div className="my-2 flex items-center gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
              <span className="h-px flex-1 bg-border" />veya<span className="h-px flex-1 bg-border" />
            </div>
            <p className="mb-1.5 text-[11px] font-medium text-foreground">Seçenek 2</p>
            <div className="flex items-center gap-2 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-xs text-muted-foreground">
              <span className="h-4 w-4 rounded-full border border-border" />
              Tavuk salata, ayran
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-foreground">
              Listenin %80’ine uydun. Akşam için suyu biraz artır, hedefe 2 bardak kaldı.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Landing = () => (
  <div className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-1.5">
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">Giriş yap</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to={SIGNUP}>Kayıt ol</Link>
          </Button>
        </nav>
      </div>
    </header>

    <main>
      <section className="gradient-hero">
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div className="animate-slide-up">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Leaf className="h-3.5 w-3.5" /> Danışanlar ve diyetisyenler için
            </p>
            <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              Diyet listeniz cebinizde, yediğiniz her şey kayıtta.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Beslenme Günlüğü, diyetisyeninizin yazdığı planı ana sayfanıza getirir. Siz yediğinizi işaretlersiniz;
              kalori, su ve kilo takibini uygulama tutar.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="gap-2">
                <Link to={SIGNUP}>Hemen başla <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={DIETITIAN_SIGNUP}>Diyetisyenim</Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Smartphone className="h-4 w-4" /> Mağaza gerekmez; tarayıcıdan açılır, telefona uygulama gibi kurulur.
            </p>
          </div>
          <PhonePreview />
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Danışanlar için</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Kayıt tutmak, yemek yemekten uzun sürmesin</h2>
          <p className="mt-3 text-muted-foreground">
            Listenizdeki yiyeceği tek dokunuşla işaretleyin. Liste dışına çıktıysanız yazmak zorunda değilsiniz.
          </p>
        </div>
        <FeatureGrid features={clientFeatures} />
      </section>

      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Diyetisyenler için</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Planı yazın, uyumu görün</h2>
            <p className="mt-3 text-muted-foreground">
              Listeyi kâğıda ya da mesaja değil, danışanın her gün açtığı ekrana yazın. Ne yediğini sormanıza gerek kalmasın.
            </p>
          </div>
          <FeatureGrid features={dietitianFeatures} />
          <Button asChild className="mt-10 gap-2">
            <Link to={DIETITIAN_SIGNUP}>Diyetisyen hesabı aç <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Nasıl çalışır?</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full gradient-primary text-base font-bold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="rounded-3xl gradient-primary px-6 py-12 text-center shadow-[var(--shadow-lg)] sm:px-12">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-primary-foreground">Bugünkü ilk öğününüzle başlayın</h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-foreground/90">
            Hesap açmak bir dakika sürer. Diyetisyeniniz varsa kodunu girin, yoksa kendi listenizle devam edin.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary" className="gap-2">
              <Link to={SIGNUP}>Kayıt ol <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground">
              <Link to="/auth">Zaten hesabım var</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>

    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
        <Logo />
        <div className="flex items-center gap-5">
          <Link to="/install" className="hover:text-foreground">Telefona kur</Link>
          <Link to="/auth" className="hover:text-foreground">Giriş yap</Link>
          <span>© {new Date().getFullYear()} Beslenme Günlüğü</span>
        </div>
      </div>
    </footer>
  </div>
);

export default Landing;
