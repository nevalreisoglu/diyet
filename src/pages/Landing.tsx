import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Barcode,
  Camera,
  ClipboardList,
  CopyPlus,
  FileText,
  Leaf,
  ListChecks,
  MessageCircle,
  Mic,
  Radar,
  Repeat,
  ScanSearch,
  Smartphone,
  Sparkles,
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

// Yalnızca uygulamada gerçekten bulunan özellikler yazılır
const dietitianFeatures: Feature[] = [
  { icon: ScanSearch, title: 'Danışanı tanıyın', text: 'Tanı ekranı kayıtlardaki örüntüyü cümleye döker: hangi öğünü atlıyor, hafta sonu ne oluyor, plandaki neyi hiç yemiyor.' },
  { icon: Radar, title: 'Risk radarı', text: 'Paneliniz danışanları ilgi sırasına dizer. Kaydı bırakan ya da uyumu düşen danışan en üstte, nedeniyle birlikte görünür.' },
  { icon: Sparkles, title: 'Görüşme öncesi özet', text: 'Randevudan önce tek dokunuşla kısa bir özet ve sorulabilecek sorular. Sayıları uygulama hesaplar, yapay zekâ yalnızca metni yazar.' },
  { icon: Repeat, title: 'Değişimler', text: '“Bulgur yerine makarna” gibi eşdeğerleri bir kez tanımlayın; danışan değişim yaptığında plana uymuş sayılsın.' },
  { icon: CopyPlus, title: 'Plan şablonları', text: 'Yazdığınız haftayı şablon olarak saklayın, başka bir danışana birkaç dokunuşla uygulayın.' },
  { icon: FileText, title: 'İlerleme raporu', text: 'Dönemin ölçümlerini ve uyumunu tek sayfada toplayın, notunuzu ekleyip danışanla paylaşın. Yazdırılır ya da PDF olarak kaydedilir.' },
  { icon: ClipboardList, title: 'Gün gün plan', text: 'Öğünleri kendiniz adlandırın, “veya” ile alternatif verin; kalorileri isterseniz yapay zekâ hesaplasın.' },
  { icon: MessageCircle, title: 'Mesajlaşma', text: 'Danışanla uygulamanın içinden yazışın; plan, kayıt ve konuşma aynı yerde dursun.' },
];

const clientFeatures: Feature[] = [
  { icon: ListChecks, title: 'Listeden işaretle', text: 'Planınız ana sayfada. Yediğiniz yiyeceğe dokunmanız yeterli.' },
  { icon: Camera, title: 'Fotoğrafla ekle', text: 'Liste dışına çıktıysanız tabağın fotoğrafını çekin; yiyecekleri ve kalorisini yapay zekâ çıkarsın.' },
  { icon: Mic, title: 'Sesle ekle', text: '“Bir kase yoğurt, iki dilim ekmek” demeniz yeterli.' },
  { icon: Barcode, title: 'Barkod okut', text: 'Paketli ürünlerin besin değerleri barkoddan gelir.' },
];

const steps = [
  { title: 'Diyetisyen hesabı açın', text: 'E-posta ile bir dakikada. Kayıtta “Diyetisyenim” seçeneğini işaretleyin.' },
  { title: 'Danışanınızı bağlayın', text: 'Davet kodunuzu paylaşın; danışan kendi hesabından kodu girer ve planını sizden almaya başlar.' },
  { title: 'Planı yazın, gerisini izleyin', text: 'Danışan yediğini işaretledikçe uyum, atlanan öğünler ve örüntüler panelinizde birikir.' },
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

const previewInsights = [
  { dot: 'bg-red-500', label: 'Öncelikli', text: 'Hafta sonu uyumu %48, hafta içi %82.' },
  { dot: 'bg-amber-500', label: 'Dikkat', text: 'Son 4 haftada ikindi ara öğününü 11 kez atladı.' },
  { dot: 'bg-green-500', label: 'Güçlü yön', text: '28 günün 25 gününde kayıt tuttu.' },
];

// Diyetisyenin "Tanı" ekranının temsili önizlemesi (örnek danışan, örnek veriler)
const PhonePreview = () => (
  <div aria-hidden="true" className="relative mx-auto w-[280px] sm:w-[300px]">
    <div className="absolute -inset-8 rounded-full bg-primary/15 blur-3xl" />
    <div className="relative rounded-[2.5rem] border border-border bg-foreground/90 p-2.5 shadow-[var(--shadow-lg)]">
      <div className="space-y-3 overflow-hidden rounded-[2rem] bg-background p-4">
        <div>
          <p className="text-base font-bold text-foreground">Elif K.</p>
          <p className="text-[11px] text-muted-foreground">68,4 kg → hedef 62 kg · 1500 kcal/gün</p>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-xl bg-secondary/70 p-1 text-center text-[10px] font-medium text-muted-foreground">
          <span className="rounded-lg bg-card py-1.5 text-foreground shadow-sm">Tanı</span>
          <span className="py-1.5">Plan</span>
          <span className="py-1.5">Takip</span>
          <span className="py-1.5">Rapor</span>
        </div>

        <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3.5">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Görüşme öncesi özet
          </p>
          <p className="text-[11px] leading-relaxed text-foreground">
            Hafta içi düzenli, hafta sonu plandan uzaklaşıyor. İkindi ara öğünü çoğu gün boş kalıyor.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Sorulabilir: Cumartesi günleri öğle yemeğini nerede yiyor?</p>
        </div>

        {previewInsights.map(({ dot, label, text }) => (
          <div key={text} className="rounded-2xl border border-border bg-card p-3">
            <p className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${dot}`} /> {label}
            </p>
            <p className="text-xs leading-relaxed text-foreground">{text}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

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
            <Link to={DIETITIAN_SIGNUP}>Diyetisyen hesabı aç</Link>
          </Button>
        </nav>
      </div>
    </header>

    <main>
      <section className="gradient-hero">
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div className="animate-slide-up">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Leaf className="h-3.5 w-3.5" /> Diyetisyenler için
            </p>
            <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              Danışanınızı iki görüşme arasında da tanıyın.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Beslenme Günlüğü, danışanınızın günlük kayıtlarını sizin için okur. Kim planın gerisinde kalıyor, hangi öğün
              atlanıyor, hafta sonu ne değişiyor: görüşmeye bunları bilerek girersiniz.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="gap-2">
                <Link to={DIETITIAN_SIGNUP}>Diyetisyen hesabı aç <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={SIGNUP}>Danışanım, kayıt ol</Link>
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
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Diyetisyenler için</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Veri değil, örüntü görün</h2>
          <p className="mt-3 text-muted-foreground">
            Tablolara bakıp anlam çıkarmanız gerekmez. Uygulama kayıtları okur ve otuz saniyede okunacak cümlelere çevirir.
          </p>
        </div>
        <FeatureGrid features={dietitianFeatures} />
        <Button asChild className="mt-10 gap-2">
          <Link to={DIETITIAN_SIGNUP}>Diyetisyen hesabı aç <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </section>

      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Danışanlar için</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Kayıt tutmak, yemek yemekten uzun sürmesin</h2>
            <p className="mt-3 text-muted-foreground">
              Sizin göreceğiniz her şey danışanın tuttuğu kayda dayanır; bu yüzden kayıt birkaç saniye sürer.
            </p>
          </div>
          <FeatureGrid features={clientFeatures} />
          <Button asChild variant="outline" className="mt-10 gap-2">
            <Link to={SIGNUP}>Danışan olarak kayıt ol <ArrowRight className="h-4 w-4" /></Link>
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
        <p className="mt-8 text-sm text-muted-foreground">
          Tanı ekranındaki örüntüler, danışanın en az 14 günlük kaydı biriktiğinde görünmeye başlar.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="rounded-3xl gradient-primary px-6 py-12 text-center shadow-[var(--shadow-lg)] sm:px-12">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-primary-foreground">İlk danışanınızı bugün bağlayın</h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-foreground/90">
            Hesap açmak bir dakika sürer. Davet kodunuzu paylaşın, planı yazın; danışanınız kaydettikçe siz tanıyın.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary" className="gap-2">
              <Link to={DIETITIAN_SIGNUP}>Diyetisyen hesabı aç <ArrowRight className="h-4 w-4" /></Link>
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
          <Link to="/kvkk" className="hover:text-foreground">KVKK</Link>
          <Link to="/install" className="hover:text-foreground">Telefona kur</Link>
          <Link to="/auth" className="hover:text-foreground">Giriş yap</Link>
          <span>© {new Date().getFullYear()} Beslenme Günlüğü</span>
        </div>
      </div>
    </footer>
  </div>
);

export default Landing;
