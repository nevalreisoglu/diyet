import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/hooks/useRole';
import { PAYMENTS_ENABLED } from '@/config/features';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Utensils,
  Droplets,
  Camera,
  History,
  BarChart2,
  Dna,
  Settings,
  Smartphone,
  Crown,
  BookOpen,
  Star,
  Stethoscope,
  PieChart,
  ShieldCheck,
  KeyRound,
  CalendarDays,
  ListChecks,
  Lightbulb,
  Scale,
  FileText,
  MessageCircle,
  Users,
  Loader2,
  type LucideIcon,
} from 'lucide-react';

// ─── Veri ────────────────────────────────────────────────────────────────────
// İki ayrı rehber vardır: danışan yalnızca kendi ekranlarını, diyetisyen yalnızca kendi ekranlarını okur.
// Uygulamada bir ekran ya da düğme adı değiştiğinde buradaki metin de güncellenmelidir.

interface GuideItem {
  name: string;
  desc: string;
  /** Yalnızca ödeme sistemi açıkken "Premium" rozeti gösterilir */
  premium?: boolean;
}

interface GuideSection {
  value: string;
  icon: LucideIcon;
  title: string;
  description: string;
  items: GuideItem[];
}

interface Guide {
  subtitle: string;
  highlights: { icon: LucideIcon; label: string; color: string }[];
  sections: GuideSection[];
  footer: string;
}

const installSection: GuideSection = {
  value: 'install',
  icon: Smartphone,
  title: 'Telefona Kurma',
  description: 'Ana ekrana ekleyip uygulama gibi kullanın',
  items: [
    {
      name: 'Android',
      desc: 'Uygulamayı Chrome\'da açın, tarayıcı menüsünden "Ana ekrana ekle" ya da "Uygulamayı yükle" seçeneğine dokunun.',
    },
    {
      name: 'iPhone / iPad',
      desc: 'Uygulamayı Safari\'de açın, Paylaş simgesine, ardından "Ana Ekrana Ekle" ve "Ekle"ye dokunun. iPhone\'da bildirim alabilmek için uygulamayı ana ekrandaki simgesinden açmanız gerekir.',
    },
  ],
};

const clientGuide: Guide = {
  subtitle: 'Günlüğünüzü nasıl tutacağınız ve diyetisyeninizle nasıl çalışacağınız',
  highlights: [
    { icon: Stethoscope, label: 'Diyetisyen planı', color: 'text-emerald-500' },
    { icon: PieChart, label: 'Makro takibi', color: 'text-blue-500' },
    { icon: Camera, label: 'Fotoğraf, ses, barkod', color: 'text-violet-500' },
    { icon: BarChart2, label: 'Haftalık grafikler', color: 'text-amber-500' },
  ],
  sections: [
    {
      value: 'dietitian',
      icon: Stethoscope,
      title: 'Diyetisyeninizle Çalışma',
      description: 'Bağlanma, günlük plan, mesajlar ve raporlar',
      items: [
        {
          name: 'Diyetisyene Bağlanma',
          desc: 'Diyetisyeninizin verdiği davet kodunu Ayarlar → Diyetisyenim bölümüne yazıp "Bağlan"a dokunun. Bundan sonra diyetisyeniniz planınızı hazırlar; yemek kayıtlarınızı, su ve egzersizinizi, ölçümlerinizi görebilir.',
        },
        {
          name: 'Tanışma Formu',
          desc: 'Bağlandıktan sonra bir kez kısa bir form açılır (çalışma düzeniniz, sevmedikleriniz, hedefiniz gibi). Tüm sorular isteğe bağlıdır; "Şimdi değil" diyerek geçebilir, sonra Ayarlar → Tanışma formu bölümünden doldurabilir ya da düzeltebilirsiniz.',
        },
        {
          name: 'Bugünkü Planınız',
          desc: 'Diyetisyeniniz bugün için plan hazırladıysa ana sayfadaki Öğünler başlığının yanında "Diyetisyeninizin bugünkü planı" yazar ve her öğün kartında yemeniz gerekenler onay kutulu satırlar olarak görünür. Yediğiniz satıra dokunup işaretleyin; işareti kaldırmak için tekrar dokunun. Diyetisyeniniz öğünlerin adını değiştirebilir ya da bazı öğünleri kaldırabilir; ekranınız buna göre düzenlenir.',
        },
        {
          name: 'Öğün Seçenekleri',
          desc: 'Diyetisyeniniz bir öğün için birden fazla seçenek verdiyse hepsi kartta "Seçenek 1 veya Seçenek 2" şeklinde alt alta görünür. Birini seçip onun satırlarını işaretlemeniz yeterlidir. Her satır ayrı işaretlenir: aynı yiyecek iki seçenekte de geçse bile yalnızca dokunduğunuz satır işaretlenir. Uyumunuz en çok tuttuğunuz seçeneğe göre hesaplanır; diğer seçenekler eksik sayılmaz.',
        },
        {
          name: 'Plandaki Yiyecek Yerine Başka Bir Şey Yediyseniz',
          desc: 'Öğüne "+" ile ne yediğinizi ekleyin. Diyetisyeniniz bu yiyeceği sizin için plana uygun saydıysa plan satırının altında "yerine … de olur" notunu görürsünüz; onu yediğinizde satır "plana uygun" olarak işaretlenir ve uyumunuz düşmez.',
        },
        {
          name: 'Günün Notu',
          desc: 'Diyetisyeniniz o gün için bir not yazdıysa Öğünler başlığının altında "Diyetisyeninizin notu" olarak görünür.',
        },
        {
          name: 'Mesajlaşma',
          desc: 'Ayarlar → Diyetisyenim bölümündeki "Mesaj yaz" ile diyetisyeninize yazabilirsiniz. Okunmamış mesajınız olduğunda alt menüdeki Ayarlar simgesinde kırmızı bir sayı belirir.',
        },
        {
          name: 'Haftalık Soru',
          desc: 'Haftada bir ana sayfada "En zorlandığın öğün hangisiydi?" sorusu çıkar. Yanıtınızı diyetisyeniniz görür. Çarpıya dokunursanız o hafta tekrar sorulmaz.',
        },
        {
          name: 'Raporlarım',
          desc: 'Diyetisyeniniz sizin için bir gelişim raporu yayımladığında Geçmiş sayfasının en üstünde "Raporlarım" bölümü belirir. Rapora dokunarak ölçümlerinizi, uyumunuzu, diyetisyeninizin notunu ve gelecek dönem hedefinizi okuyabilirsiniz.',
        },
        {
          name: 'Birden Fazla Diyetisyen',
          desc: 'Verilerinizi birden fazla diyetisyen görebiliyorsa hepsi aynı planı ve kayıtları görür. Ayarlar → Diyetisyenim bölümünde en son bağlanan diyetisyen görünür ve mesajlarınız ona gider.',
        },
        {
          name: 'Bağlantıyı Kaldırma',
          desc: 'Ayarlar → Diyetisyenim bölümündeki "Bağlantıyı kaldır" ile istediğiniz zaman diyetisyeninizin erişimini sonlandırabilirsiniz.',
        },
      ],
    },
    {
      value: 'macros',
      icon: PieChart,
      title: 'Makrolar ve Günlük Özet',
      description: 'Ana sayfanın üst bölümü',
      items: [
        {
          name: 'Günlük Makrolar',
          desc: 'Ana sayfanın en üstündeki kart bugün aldığınız protein, karbonhidrat ve yağı gram olarak gösterir. Hedefiniz varsa her birinin hedefe ne kadar yaklaştığını da görürsünüz. Kalori, kartın altında küçük bir bilgi satırı olarak yer alır.',
        },
        {
          name: 'Makro Hedefleri',
          desc: 'Hedeflerinizi diyetisyeniniz belirleyebilir; siz de Ayarlar → Günlük Hedefler bölümünden girebilirsiniz. Boş bıraktığınız makro için hedef gösterilmez.',
        },
        {
          name: 'Özet Kartları',
          desc: 'Makro kartının altındaki küçük kartlar bugünkü proteininizi, kayıt girdiğiniz öğün sayısını ve bir planınız varsa liste uyumunuzu (işaretlediğiniz satır / plandaki satır) gösterir.',
        },
        {
          name: 'Günün Koç Özeti',
          desc: '"Özet oluştur"a dokununca bugünkü kayıtlarınıza göre kısa bir değerlendirme ve tek bir odak önerisi hazırlanır. Gün içinde kayıt ekledikçe "Yenile" ile güncelleyebilirsiniz. Bir diyetisyene bağlıysanız bu özeti o da görebilir.',
        },
      ],
    },
    {
      value: 'input',
      icon: Utensils,
      title: 'Yemek Kaydı',
      description: 'Yazarak, fotoğrafla, sesle veya barkodla',
      items: [
        {
          name: 'Yiyecek Ekleme',
          desc: 'Öğün kartının sağ üstündeki "+" simgesine dokunun ve yiyeceği miktarıyla birlikte yazın (örneğin "2 dilim tam buğday ekmeği"). "Bul"a dokununca protein, karbonhidrat, yağ ve kalori değerleri tahmin edilir; isterseniz düzeltip "Ekle"ye dokunun. Eklediğiniz bir kaydı yanındaki çarpıyla silebilirsiniz.',
        },
        {
          name: 'Sık Kullandıklarınız',
          desc: 'Ekleme penceresi açıldığında daha önce sık eklediğiniz yiyecekler küçük düğmeler olarak çıkar; dokunarak tek adımda ekleyebilirsiniz.',
        },
        {
          name: 'Fotoğraftan Tanıma',
          premium: true,
          desc: 'Ekleme penceresindeki kamera simgesine dokunup tabağınızın fotoğrafını çekin ya da galeriden seçin; yiyecekler ve besin değerleri tahmin edilir. Bu simge yalnızca fotoğraf rızanız açıkken görünür (Ayarlar → Gizlilik ve KVKK).',
        },
        {
          name: 'Sesle Ekleme',
          desc: 'Mikrofon simgesine dokunun ve "200 gram tavuk göğsü" gibi söyleyin; bitince tekrar dokunun. Bazı tarayıcılar ses tanımayı desteklemez; Chrome ya da Safari kullanın.',
        },
        {
          name: 'Barkodla Ekleme',
          desc: 'Barkod simgesine dokunup paketin barkodunu kamerayla okutun ya da numarasını yazın. Gram miktarını girince besin değerleri hesaplanır.',
        },
        {
          name: 'Öğün Saati',
          desc: 'Öğün adının altındaki "Saat ekle"ye dokunarak o öğün için bir saat belirleyin. Hatırlatıcılar bu saatlere göre gelir.',
        },
        {
          name: 'Kendi Diyet Listeniz',
          desc: 'Diyetisyeniniz uygulamayı kullanmıyorsa elinizdeki listeyi Ayarlar → Diyet Listem bölümünden kendiniz girebilirsiniz: yiyeceği, öğününü ve gününü (her gün ya da belirli bir hafta günü) seçin. Girdikleriniz ana sayfada onay kutulu satırlar olarak görünür. Diyetisyeniniz bir gün için plan hazırladıysa o gün onun planı gösterilir.',
        },
      ],
    },
    {
      value: 'trackers',
      icon: Droplets,
      title: 'Su, İçecek ve Egzersiz',
      description: 'Ana sayfadaki Günlük Takip bölümü',
      items: [
        {
          name: 'Su',
          desc: 'Her dokunuşta 250 ml (bir bardak) su eklenir; yanlış eklediyseniz eksi düğmesiyle geri alın. Hedefiniz başlangıçta 2000 ml\'dir, Ayarlar → Günlük Hedefler bölümünden değiştirebilirsiniz.',
        },
        {
          name: 'Kahve ve Çay',
          desc: 'İçtiğiniz kahve ve çay bardaklarını artı ve eksi düğmeleriyle kaydedin.',
        },
        {
          name: 'Egzersiz',
          desc: 'Yaptığınız egzersizin süresini dakika olarak girin; gün içinde girdikleriniz toplanır.',
        },
      ],
    },
    {
      value: 'history',
      icon: History,
      title: 'Geçmiş',
      description: 'Son 14 gün, grafikler ve raporlar',
      items: [
        {
          name: 'Günlük Kartlar',
          desc: 'Her gün için aldığınız makrolar, su ve egzersiz özetlenir. Karta dokununca o günün öğünleri açılır.',
        },
        {
          name: 'Geçmiş Günü Düzeltme',
          desc: 'Açtığınız günde öğünün yanındaki "+" ile unuttuğunuz yiyeceği ekleyebilir, bir kaydı çarpıyla silebilir, suyu artı ve eksi düğmeleriyle düzeltebilirsiniz.',
        },
        {
          name: 'Haftalık Grafikler',
          premium: true,
          desc: 'Sayfanın üstündeki grafikler son 7 günün makrolarını ve egzersizini gösterir.',
        },
        {
          name: 'Excel\'e Aktarma',
          desc: 'Sağ üstteki indirme düğmesiyle son 14 günün kayıtlarını Excel dosyası olarak indirebilirsiniz.',
        },
      ],
    },
    {
      value: 'metabolic',
      icon: Dna,
      title: 'Metabolik İkiz ve Ölçümler',
      description: 'Ölçüm yükleme, enerji hesabı ve kilo tahmini',
      items: [
        {
          name: 'Ölçüm Yükleme',
          desc: 'Ayarlar → Ölçüm Sonuçlarım bölümünden InBody ya da Tanita çıktınızı, tartı raporunuzu veya ölçüm formunuzu (fotoğraf, PDF, Excel, Word) yükleyin. Kilo, yağ oranı, kas, bel gibi değerler okunup kaydedilir ve profilinizdeki kilo güncellenir. Diyetisyeniniz de sizin adınıza ölçüm girebilir.',
        },
        {
          name: 'Metabolik İkiz',
          premium: true,
          desc: 'Alt menüdeki Metabolik sayfasında altı sekme vardır: Profil (günlük enerji ihtiyacınız), Ölçümler (ölçüm geçmişiniz), Skor (son günlerin genel puanı), What-If ("şunu değiştirsem ne olur" denemeleri), Analiz (size özel gözlemler) ve Tahmin (önümüzdeki haftalar için kilo tahmini). Bu sayfa kalori ve enerji hesabıyla çalışır; doğru sonuç için Ayarlar\'daki boy, yaş, cinsiyet, aktivite düzeyi ve kilo bilgilerinizi doldurun.',
        },
      ],
    },
    {
      value: 'settings',
      icon: Settings,
      title: 'Ayarlar ve Hatırlatıcılar',
      description: 'Hedefler, kişisel bilgiler ve bildirimler',
      items: [
        {
          name: 'Günlük Hedefler',
          desc: 'Makro hedeflerinizi (protein, karbonhidrat, yağ), su hedefinizi ve kalori hedefinizi buradan girin. Kalori hedefi ana sayfada küçük bir bilgi olarak görünür ve kilo tahmininde kullanılır.',
        },
        {
          name: 'Kilo ve Fiziksel Bilgiler',
          desc: 'Mevcut ve hedef kilonuzu, hedef sürenizi, boyunuzu, yaşınızı, cinsiyetinizi ve aktivite düzeyinizi girin. Bu bilgiler Metabolik İkiz ve kilo tahmini için kullanılır.',
        },
        {
          name: 'Hatırlatıcılar',
          desc: 'Öğün hatırlatıcıları, öğünlere eklediğiniz saatlerde gelir ve o öğün için listenizdeki yiyecekleri gösterir. Su hatırlatıcısı için aralığı ve başlangıç-bitiş saatlerini siz seçersiniz. Tarayıcıda hatırlatıcılar yalnızca uygulama açıkken çalışır.',
        },
        {
          name: 'Takma Ad',
          desc: 'Uygulamada ve diyetisyeninizin listesinde görünen adınızdır. Gerçek adınızı yazmanız gerekmez.',
        },
        {
          name: 'Giriş ve Şifre',
          desc: 'Kayıt olurken kendi e-posta adresinizi kullanın; geçici adresler kabul edilmez. Şifreniz en az 8 karakter olmalı, içinde en az bir harf ve bir rakam bulunmalıdır. Şifrenizi unutursanız giriş ekranındaki "Şifremi Unuttum" ile e-postanıza sıfırlama bağlantısı isteyin. Şifrenizi değiştirdiğinizde diğer cihazlardaki oturumlarınız kapanır. Art arda hatalı şifre girilirse giriş kısa bir süre bekletilir.',
        },
        {
          name: 'Kaydetmeyi Unutmayın',
          desc: 'Hedefler, kilo, fiziksel bilgiler ve takma ad, sayfanın en altındaki "Kaydet" düğmesine dokununca kaydedilir.',
        },
      ],
    },
    {
      value: 'privacy',
      icon: ShieldCheck,
      title: 'Gizlilik ve KVKK',
      description: 'Rızalarınız ve verileriniz',
      items: [
        {
          name: 'Aydınlatma Metni ve Rızalarınız',
          desc: 'Ayarlar → Gizlilik ve KVKK bölümünde Aydınlatma Metni\'ni okuyabilir, verdiğiniz rızaları tarihleriyle görebilirsiniz.',
        },
        {
          name: 'Fotoğraf Rızası',
          desc: 'Öğün fotoğraflarıyla ilgili rıza isteğe bağlıdır; aynı bölümdeki anahtarla istediğiniz zaman açıp kapatabilirsiniz. Kapalıyken fotoğraftan tanıma kullanılamaz.',
        },
        {
          name: 'Rızayı Geri Alma',
          desc: '"Rızamı geri al ve verilerimi sil" seçeneği öğünlerinizi, ölçümlerinizi, mesajlarınızı ve planınızı kalıcı olarak siler, hesabınızı kilitler ve diyetisyeninize bilgi verir. Bu işlem geri alınamaz.',
        },
      ],
    },
    installSection,
  ],
  footer: 'Planınızla ilgili sorularınızı Ayarlar → Diyetisyenim bölümündeki "Mesaj yaz" ile diyetisyeninize iletebilirsiniz.',
};

const dietitianGuide: Guide = {
  subtitle: 'Danışanlarınızın planını hazırlama ve takibini yapma',
  highlights: [
    { icon: Users, label: 'Danışan listesi', color: 'text-emerald-500' },
    { icon: CalendarDays, label: 'Gün gün plan', color: 'text-blue-500' },
    { icon: PieChart, label: 'Makro takibi', color: 'text-violet-500' },
    { icon: FileText, label: 'Gelişim raporu', color: 'text-amber-500' },
  ],
  sections: [
    {
      value: 'clients',
      icon: KeyRound,
      title: 'Danışanlarınız',
      description: 'Davet etme ve danışan listesini okuma',
      items: [
        {
          name: 'Danışan Davet Etme',
          desc: 'Danışanlar sayfasındaki Davet Kodu kartında "Kod oluştur"a dokunun, kodu kopyalayıp danışanınıza iletin. Danışan kodu kendi uygulamasında Ayarlar → Diyetisyenim bölümüne girince listenizde görünür. Aynı kodu tüm danışanlarınız için kullanabilirsiniz.',
        },
        {
          name: 'Danışan Listesi',
          desc: 'Her danışanın yanındaki renkli nokta durumunu gösterir: kırmızı öncelikli, sarı dikkat, yeşil düzenli. Adın altında nedeni ("3 gündür kayıt yok", "uyum düştü", "yarın için plan yok" gibi) ve son 7 günün uyum yüzdesi yazar. En çok ilgi bekleyen danışan en üstte durur. Danışana dokununca ayrıntı sayfası açılır.',
        },
        {
          name: 'Bugün İlgi Bekleyenler',
          desc: 'Listenin üstündeki kart, kırmızı noktalı danışanlarınızı nedenleriyle birlikte özetler. Hiç yoksa "Bugün acil ilgi bekleyen danışan yok" yazar.',
        },
        {
          name: 'Danışanı Listeden Kaldırma',
          desc: 'Danışanın satırının sağındaki kişi simgesine dokunup onaylayın. Bağlantı kalkar ve o danışanın planlarına ve kayıtlarına erişiminiz kapanır.',
        },
        {
          name: 'Danışan Sayfasındaki Sekmeler',
          desc: 'Tanı (kayıtlardan çıkan gözlemler), Plan (gün gün plan hazırlama), Takip (danışanın o gün ne yediği), Ölçümler, Metabolik, Rapor ve Mesajlar. Her biri aşağıda ayrı başlıkta anlatılır.',
        },
      ],
    },
    {
      value: 'plan',
      icon: CalendarDays,
      title: 'Plan Hazırlama',
      description: 'Plan sekmesi: öğünler, seçenekler, kopyalama, şablonlar',
      items: [
        {
          name: 'Gün Seçme',
          desc: 'Plan gün gün hazırlanır. Üstteki oklarla bir önceki ya da sonraki güne geçin, ya da tarihe dokunup istediğiniz günü seçin.',
        },
        {
          name: 'Yiyecek Yazma',
          desc: 'Öğün kartındaki kutuya yiyeceği miktarıyla yazıp Enter\'a basın. Virgülle ayırarak birden çok yiyeceği tek seferde ekleyebilirsiniz. Bu danışan için daha önce yazdıklarınız öneri olarak çıkar. Bir satırı silmek için yanındaki çarpıya dokunun.',
        },
        {
          name: 'Besin Değerleri',
          desc: 'Yeni yazdığınız satırlarda "hesaplanmadı" yazar. Üstteki "Besin değerlerini hesapla" düğmesi protein, karbonhidrat, yağ ve kaloriyi tahmin eder. Bir değeri düzeltmek için satırın sağındaki rakamlara dokunun, gramları yazıp "Kaydet" deyin; kaloriyi boş bırakırsanız makrolardan hesaplanır. Ekranda makrolar önde, kalori küçük yan bilgidir.',
        },
        {
          name: 'Öğün Seçenekleri',
          desc: 'Bir öğüne yiyecek yazdıktan sonra "Alternatif ekle" ile aynı öğün için ikinci ya da üçüncü bir seçenek açabilirsiniz (bir öğünde en fazla 3 seçenek). Danışan hepsini "Seçenek 1 veya Seçenek 2" şeklinde görür, birini seçer ve satırlarını tek tek işaretler. Uyum, danışanın en çok tuttuğu seçeneğe göre hesaplanır; diğer seçenekler eksik sayılmaz.',
        },
        {
          name: 'Öğün Adı, Öğün Ekleme ve Kaldırma',
          desc: 'Öğün adını değiştirmek için adın yanındaki kalem simgesine dokunun (örneğin "Ara Öğün 1" yerine "İkindi"). Kullanmadığınız öğünü çöp kutusu simgesiyle kaldırın; danışanın ekranında da gizlenir. Geri eklemek için alttaki "Öğün ekle" satırını kullanın.',
        },
        {
          name: 'Güne Not',
          desc: 'Sayfanın altındaki not kutusuna yazıp "Notu kaydet" deyin. Not, danışanın ana sayfasında o gün görünür. Aynı kartın sağında günün toplam makroları ve kalorisi yazar; seçenekli öğünler varsa toplam aralık olarak gösterilir.',
        },
        {
          name: 'Günü Kopyalama',
          desc: '"Sonraki 7 güne kopyala" hazırladığınız günü bir haftaya yayar. Tek bir güne kopyalamak için tarihi seçip "Bu güne kopyala" deyin. Hedef günde zaten plan varsa üzerine yazmadan önce onayınız istenir. "Günü temizle" o günün planını siler.',
        },
        {
          name: 'Şablonlar',
          desc: '"Şablon olarak kaydet" seçili günden başlayan planı öğün adları ve seçenekleriyle saklar (notlar şablona girmez). Başka bir danışanda "Şablon uygula" ile seçtiğiniz günden başlayarak yazabilirsiniz. Şablonlarınızı Danışanlar sayfasındaki "Şablonlarım" kartından yeniden adlandırabilir ya da silebilirsiniz; silmek daha önce uygulanmış planları etkilemez.',
        },
      ],
    },
    {
      value: 'tracking',
      icon: ListChecks,
      title: 'Günlük Takip ve Makro Hedefleri',
      description: 'Takip sekmesi: danışan ne yedi, plana ne kadar uydu',
      items: [
        {
          name: 'Günün Görünümü',
          desc: 'Üstteki oklarla günü seçin. Makrolar kartı danışanın o gün aldığı protein, karbonhidrat ve yağı gösterir; kalori altta küçük bir satırdır. Altında liste uyumu, su, egzersiz ile kahve ve çay yer alır. Danışan o gün koç özeti oluşturduysa onu da görürsünüz.',
        },
        {
          name: 'Makro Hedefi Verme',
          desc: 'Makrolar kartındaki "Hedefler" düğmesine dokunup günlük protein, karbonhidrat ve yağ hedefini gram olarak girin. Boş bıraktığınız makro için hedef gösterilmez. Danışan bu hedefleri ana sayfasındaki makro kartında görür. Hedefler kalori hedefinden otomatik türetilmez; siz girmedikçe boş kalır.',
        },
        {
          name: 'Öğün Kartlarını Okuma',
          desc: 'Her öğünde plan satırları sırayla görünür: ✓ yendi, ○ yenmedi, ⇄ yerine başka bir şey yendi ve uygun sayıldı. Planda olmayan kayıtlar "liste dışı" etiketiyle sarı satırda görünür. Seçenekli öğünlerde her seçenek ayrı başlık altındadır; danışanın bir seçenekte işaretlediği satır diğer seçenekte işaretli görünmez.',
        },
        {
          name: 'Plana Uygun Say',
          desc: 'Danışan plandaki yiyecek yerine kabul ettiğiniz başka bir şey yediyse, liste dışı kaydın yanındaki "Plana uygun say"a dokunun. Tek dokunuş yeterlidir; o öğünde yenmemiş birden fazla plan satırı varsa hangisinin yerine yendiği sorulur. Kural yalnızca o danışan için ve her gün geçerlidir: danışan bundan sonra o yiyeceği yediğinde plana uymuş sayılır ve plan satırının altında "yerine … de olur" notunu görür.',
        },
        {
          name: 'Kuralları Görme ve Kaldırma',
          desc: 'O danışan için geçerli kurallar Takip sayfasının altındaki "Plana uygun saydıklarınız" kartında listelenir; çarpıyla kaldırırsanız uyum eski haline döner. Tüm danışanlarınızın kurallarını Danışanlar sayfasındaki "Plana uygun saydıklarım" kartında toplu görebilirsiniz. Daha önce "tüm danışanlarım" için tanımladığınız eski kurallar çalışmaya devam eder.',
        },
        {
          name: 'Son 7 Gün',
          desc: 'Sayfanın en altında son 7 günün günlük ortalamaları yer alır: protein, karbonhidrat, yağ, su, egzersiz ve küçük yazıyla kalori.',
        },
      ],
    },
    {
      value: 'insights',
      icon: Lightbulb,
      title: 'Danışanı Tanıma',
      description: 'Tanı sekmesi: gözlemler ve görüşme özeti',
      items: [
        {
          name: 'Gözlemler',
          desc: 'Danışanın son 28 günlük kayıtlarından çıkarılan gözlemler önem sırasına göre listelenir (Öncelikli, Dikkat, Bilgi, Güçlü yön). Karta dokununca gözlemin dayandığı günler açılır. Gözlemlerin çıkması için bu sürede en az 14 kayıtlı gün gerekir. Gösterilen saatler yeme saati değil, kaydın girildiği saattir.',
        },
        {
          name: 'Görüşme Özeti',
          desc: '"Görüşme özeti hazırla" düğmesi gözlemlerden, danışanın yanıtlarından ve son ölçümlerinden kısa bir özet ile sorabileceğiniz soruları yazar. Günde bir kez hazırlanır ve yalnızca siz görürsünüz.',
        },
        {
          name: 'Danışan Hakkında',
          desc: 'Danışanın tanışma formuna verdiği yanıtlar (çalışma düzeni, yemeği kimin hazırladığı, sevmedikleri, kendi cümlesiyle hedefi) ve haftalık "En zorlandığın öğün hangisiydi?" sorusuna verdiği yanıtlar burada görünür.',
        },
      ],
    },
    {
      value: 'measurements',
      icon: Scale,
      title: 'Ölçümler ve Metabolik',
      description: 'Ölçüm girme ve danışanın metabolik ekranları',
      items: [
        {
          name: 'Ölçüm Girme',
          desc: 'Ölçümler sekmesinde "Foto / dosya yükle" ile InBody ya da Tanita çıktısının fotoğrafını veya PDF\'ini yükleyin; değerler okunup danışana kaydedilir. "Yeni ölçüm" ile kilo, yağ, kas, bel, kalça ve iç yağ değerlerini elle de girebilirsiniz. Danışanın kendi yüklediği ölçümler de aynı geçmişte görünür.',
        },
        {
          name: 'Metabolik Sekmesi',
          desc: 'Danışanın kendi Metabolik sayfasında gördüğü ekranların aynısıdır: Profil, Skor, What-If, Analiz ve Tahmin. Metinler danışana hitaben yazılmıştır. Bu bölüm ve kilo tahmini kaloriyle çalışmaya devam eder.',
        },
      ],
    },
    {
      value: 'reports',
      icon: FileText,
      title: 'Gelişim Raporu',
      description: 'Rapor sekmesi: taslak, önizleme, yayımlama',
      items: [
        {
          name: 'Taslak Oluşturma',
          desc: 'Başlangıç ve bitiş tarihini seçip "Taslak oluştur"a dokunun. Ölçümler ve uyum kayıtlardan hesaplanır ve değiştirilemez; danışana gitmesini istemediğiniz güçlü yön ya da gelişim alanı satırını çarpıyla çıkarabilirsiniz.',
        },
        {
          name: 'Not ve Hedef',
          desc: 'Danışanınıza söylemek istediklerinizi "Notunuz" alanına, gelecek dönemin hedefini altındaki alana yazın. "Taslağı kaydet" ile saklayın, "Önizle" ile danışanın göreceği hali kontrol edin.',
        },
        {
          name: 'Yayımlama',
          desc: '"Yayımla" dediğinizde rapor danışanın Geçmiş sayfasında "Raporlarım" bölümünde görünür ve içeriği dondurulur; sonradan değiştirilemez. Yayımlanmış bir raporu silerseniz danışan da artık göremez.',
        },
      ],
    },
    {
      value: 'messages',
      icon: MessageCircle,
      title: 'Mesajlar ve Bildirimler',
      description: 'Danışanla yazışma',
      items: [
        {
          name: 'Mesajlaşma',
          desc: 'Danışan sayfasındaki Mesajlar sekmesinden yazışırsınız. Okunmamış mesajı olan danışanın satırında ve alt menüdeki Danışanlar simgesinde kırmızı bir sayı belirir.',
        },
        {
          name: 'Bildirim Alma',
          desc: 'Ayarlar → Bildirimler bölümünden "Danışan mesajlarında bildirim al" seçeneğini açın. Bildirim uygulama kapalıyken de gelir; mesajın içeriği bildirimde görünmez. iPhone ve iPad\'de bunun için uygulamanın ana ekrana eklenmiş olması gerekir.',
        },
      ],
    },
    {
      value: 'privacy',
      icon: ShieldCheck,
      title: 'Ayarlar ve Gizlilik',
      description: 'Görünen adınız, giriş, KVKK ve ortak danışanlar',
      items: [
        {
          name: 'Görünen Adınız',
          desc: 'Ayarlar → Profil Bilgileri bölümündeki ad, danışanlarınızın Diyetisyenim kartında ve raporlarda görünür. Değiştirdikten sonra sayfanın altındaki "Kaydet"e dokunun.',
        },
        {
          name: 'Giriş ve Şifre',
          desc: 'Kayıt olurken kendi e-posta adresinizi kullanın; geçici adresler kabul edilmez. Şifreniz en az 8 karakter olmalı, içinde en az bir harf ve bir rakam bulunmalıdır. Şifrenizi unutursanız giriş ekranındaki "Şifremi Unuttum" ile e-postanıza sıfırlama bağlantısı isteyin. Şifrenizi değiştirdiğinizde diğer cihazlardaki oturumlarınız kapanır. Art arda hatalı şifre girilirse giriş kısa bir süre bekletilir.',
        },
        {
          name: 'KVKK İletişim Bilginiz',
          desc: 'Danışanlarınızın verilerinin veri sorumlusu sizsiniz. Ayarlar\'daki "KVKK iletişim bilginiz" alanına yazdığınız e-posta ya da telefon, adınızla birlikte danışanlarınıza gösterilen Aydınlatma Metni\'nde yer alır.',
        },
        {
          name: 'Danışan Rızası',
          desc: 'Danışanın açık rıza durumu danışan listesinde adın altında yazar. Bir danışan rızasını geri alırsa uygulamadaki verileri silinir, bağlantınız kalkar ve Danışanlar sayfasında bununla ilgili bir bilgi kartı görürsünüz.',
        },
        {
          name: 'Başka Bir Diyetisyenle Ortak Danışan',
          desc: 'Bir danışan birden fazla diyetisyene bağlı olabilir. Danışanın planını, kayıtlarını ve ölçümlerini bağlı tüm diyetisyenler görür; plan ortaktır, birinizin yaptığı değişikliği diğeri de görür. Mesajlar, raporlar, görüşme özetleri, şablonlar ve plana uygun saydıklarınız ise her diyetisyenin kendisine özeldir. Danışanın kendi ekranında en son bağlanan diyetisyen görünür ve danışanın mesajları ona gider.',
        },
      ],
    },
    installSection,
  ],
  footer: 'Danışanlarınızın kendi rehberi ayrıdır; onlar yalnızca kendi ekranlarının anlatımını görür.',
};

// ─── Bileşen ──────────────────────────────────────────────────────────────────

const UserManual = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isDietitian, loading: roleLoading } = useRole(user?.id);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  if (authLoading) return null;

  // Hesap türü belli olmadan rehber gösterilmez; yanlış rehber bir an bile görünmesin
  if (roleLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const guide = isDietitian ? dietitianGuide : clientGuide;

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />

      <main className="container max-w-2xl mx-auto px-4 pt-6 space-y-6">
        {/* Başlık */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{isDietitian ? 'Diyetisyen Rehberi' : 'Kullanım Rehberi'}</h2>
            <p className="text-xs text-muted-foreground">{guide.subtitle}</p>
          </div>
        </div>

        {/* Özet kartlar */}
        <div className="grid grid-cols-2 gap-3">
          {guide.highlights.map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex items-center gap-2 p-3 rounded-xl bg-card border border-border">
              <Icon className={`h-4 w-4 ${color} shrink-0`} />
              <span className="text-xs font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>

        {/* Bölümler */}
        <Accordion type="multiple" className="space-y-2">
          {guide.sections.map(({ value, icon: Icon, title, description, items }) => (
            <AccordionItem
              key={value}
              value={value}
              className="border border-border rounded-xl bg-card overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30 [&[data-state=open]]:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3 text-left">
                  <div className="p-1.5 rounded-lg bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-foreground">{title}</span>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                </div>
              </AccordionTrigger>

              <AccordionContent className="px-4 pb-4 pt-1">
                <div className="space-y-3">
                  {items.map(({ name, desc, premium: itemPremium }) => (
                    <div key={name} className="flex gap-3">
                      <div className="mt-0.5 shrink-0">
                        <Star className="h-3.5 w-3.5 text-primary/50" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-sm font-medium text-foreground">{name}</span>
                          {itemPremium && PAYMENTS_ENABLED && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500/50 text-amber-500">
                              <Crown className="h-2.5 w-2.5 mr-0.5" />
                              Premium
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        {/* Alt not */}
        <p className="text-center text-xs text-muted-foreground pb-4">
          {guide.footer}
        </p>
      </main>
    </div>
  );
};

export default UserManual;
