// KVKK aydınlatma metni ve açık rıza beyanı (versiyon 1.0).
// Metinler onaylanmış haliyle, kelime değiştirilmeden kullanılır; yalnızca {{...}} alanları doldurulur.
// Metinde değişiklik gerekiyorsa src/config/kvkk.ts içindeki metinVersiyon da değiştirilmelidir.
import { KVKK_CONFIG } from '@/config/kvkk';

export interface KvkkVars {
  /** {{DIYETISYEN_AD}} */
  diyetisyenAd: string;
  /** {{DIYETISYEN_ILETISIM}} */
  diyetisyenIletisim: string;
}

/** Giriş yapılmadan ya da diyetisyen bilinmeden okunduğunda kullanılan genel ifadeler */
export const KVKK_GENERIC_VARS: KvkkVars = {
  diyetisyenAd: 'adı davetinizde belirtilen diyetisyen',
  diyetisyenIletisim: 'iletişim bilgisi kendisinden alınabilir',
};

export const kvkkVarsFor = (dietitian: { displayName: string | null; contactInfo: string | null } | null): KvkkVars => ({
  diyetisyenAd: dietitian?.displayName?.trim() || KVKK_GENERIC_VARS.diyetisyenAd,
  diyetisyenIletisim: dietitian?.contactInfo?.trim() || KVKK_GENERIC_VARS.diyetisyenIletisim,
});

export interface KvkkSection {
  title: string;
  /** Maddelerden önce gelen paragraflar */
  lead?: string[];
  items?: string[];
  /** Maddelerden sonra gelen paragraflar */
  paragraphs?: string[];
}

export interface KvkkNotice {
  title: string;
  versionLine: string;
  intro: string;
  sections: KvkkSection[];
}

const saglayici = () => KVKK_CONFIG.saglayiciAd.trim() || '[uygulama sahibinin adı soyadı]';
const eposta = () => KVKK_CONFIG.iletisimEposta.trim() || '[KVKK başvuru e-postası]';

export const kvkkVersionLine = () => `Versiyon ${KVKK_CONFIG.metinVersiyon} – ${KVKK_CONFIG.yururluk}`;

export const buildKvkkNotice = (vars: KvkkVars): KvkkNotice => ({
  title: 'Beslenme Günlüğü – Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni',
  versionLine: kvkkVersionLine(),
  intro: "Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (KVKK) 10. maddesi uyarınca, Beslenme Günlüğü uygulamasını kullanırken kişisel verilerinizin nasıl işlendiğini açıklar.",
  sections: [
    {
      title: '1. Veri sorumlusu ve veri işleyen',
      paragraphs: [
        `Verilerinizin veri sorumlusu, sizi uygulamaya davet eden diyetisyeninizdir: ${vars.diyetisyenAd} (${vars.diyetisyenIletisim}). Beslenme Günlüğü, diyetisyeniniz adına ve onun talimatlarıyla hareket eden veri işleyendir. Uygulamanın sahibi ve işletmecisi ${saglayici()}'dır; iletişim: ${eposta()}.`,
      ],
    },
    {
      title: '2. İşlenen veriler',
      items: [
        'Hesap bilgisi: davet kodu ve seçtiğiniz takma ad. Ad-soyad, telefon ve kimlik numarası istenmez.',
        'Beslenme kayıtları: öğünler, yiyecek ve içecekler, miktarlar, saatler, varsa öğün fotoğrafları.',
        'Vücut ölçüleri: girdiğiniz kilo ve ölçü değerleri.',
        'Diyetisyen içerikleri: size atanan beslenme planı, diyetisyen notları ve aranızdaki mesajlar.',
        'Teknik kayıtlar: giriş zamanı ve hata kayıtları.',
      ],
      paragraphs: ['Beslenme kayıtları, vücut ölçüleri ve diyet planı sağlık verisidir ve KVKK m.6 uyarınca özel nitelikli kişisel veridir.'],
    },
    {
      title: '3. İşleme amaçları',
      items: [
        'Beslenmenizin diyetisyeniniz tarafından takip edilmesi ve değerlendirilmesi.',
        'Size özel beslenme planının hazırlanması ve güncellenmesi.',
        'Diyetisyeninizle iletişiminizin sağlanması.',
        'Uygulamanın güvenli biçimde çalıştırılması ve hataların giderilmesi.',
      ],
      paragraphs: ['Verileriniz reklam, profilleme veya üçüncü kişilere satış amacıyla kullanılmaz.'],
    },
    {
      title: '4. Hukuki sebep ve toplama yöntemi',
      paragraphs: ['Sağlık verileriniz, KVKK m.6 uyarınca açık rızanıza dayanılarak işlenir. Veriler, uygulamaya sizin ve diyetisyeninizin girdiği bilgilerle elektronik ortamda toplanır.'],
    },
    {
      title: '5. Verilerin aktarımı ve saklandığı yer',
      items: [
        'Verilerinizi yalnızca kendi diyetisyeniniz görür; diğer diyetisyenler ve danışanlar göremez.',
        "Veriler, barındırma hizmeti sağlayıcısı Supabase'in Almanya'daki (Frankfurt) sunucularında saklanır. Bu, verilerinizin yurt dışına aktarılması anlamına gelir. Veriler iletim sırasında ve sunucuda şifreli olarak tutulur.",
        'Yasal zorunluluk halinde yetkili kamu kurumlarıyla paylaşılabilir.',
      ],
    },
    {
      title: '6. Saklama süresi',
      paragraphs: ['Verileriniz pilot kullanım süresince saklanır. Pilot sona erdiğinde veya rızanızı geri aldığınızda en geç 30 gün içinde silinir.'],
    },
    {
      title: '7. Haklarınız',
      lead: ['KVKK m.11 uyarınca şu haklara sahipsiniz:'],
      items: [
        'Verilerinizin işlenip işlenmediğini öğrenmek ve bilgi talep etmek.',
        'İşleme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenmek.',
        'Verilerin aktarıldığı üçüncü kişileri bilmek.',
        'Eksik veya yanlış verilerin düzeltilmesini istemek.',
        'Verilerin silinmesini veya yok edilmesini istemek.',
        'Zarara uğramanız halinde zararın giderilmesini talep etmek.',
      ],
      paragraphs: [
        `Taleplerinizi diyetisyeninize veya ${eposta()} adresine iletebilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır. Rızanızı dilediğiniz zaman Ayarlar > Gizlilik ve KVKK bölümünden veya aynı adresten geri alabilirsiniz.`,
      ],
    },
  ],
});

export type ConsentKey = 'processing' | 'transfer' | 'photos';

export interface KvkkConsentItem {
  key: ConsentKey;
  required: boolean;
  /** "(Zorunlu)" / "(İsteğe bağlı)" */
  tag: string;
  text: string;
}

export interface KvkkConsent {
  title: string;
  versionLine: string;
  intro: string;
  items: KvkkConsentItem[];
  closing: string[];
}

export const buildKvkkConsent = (): KvkkConsent => ({
  title: 'Açık Rıza Beyanı',
  versionLine: kvkkVersionLine(),
  intro: "Beslenme Günlüğü Aydınlatma Metni'ni okudum ve anladım. Özgür irademle aşağıdaki onayları veriyorum:",
  items: [
    {
      key: 'processing',
      required: true,
      tag: '(Zorunlu)',
      text: 'Beslenme kayıtlarımın, vücut ölçülerimin, diyet planımın ve diyetisyenimle mesajlarımın, diyetisyenim tarafından beslenme takibi ve danışmanlığı amacıyla Beslenme Günlüğü uygulamasında işlenmesine açık rıza veriyorum.',
    },
    {
      key: 'transfer',
      required: true,
      tag: '(Zorunlu)',
      text: "Bu verilerin, uygulamanın barındırıldığı Almanya'daki (Frankfurt) sunucularda saklanacağını, yani yurt dışına aktarılacağını biliyorum ve buna açık rıza veriyorum.",
    },
    {
      key: 'photos',
      required: false,
      tag: '(İsteğe bağlı)',
      text: 'Öğün fotoğraflarımın diyetisyenimle paylaşılmasına açık rıza veriyorum.',
    },
  ],
  closing: [
    `Rızamı dilediğim zaman Ayarlar > Gizlilik ve KVKK bölümünden veya ${eposta()} adresine yazarak geri alabileceğimi, bu durumda verilerimin en geç 30 gün içinde silineceğini ve uygulamayı kullanmaya devam edemeyeceğimi biliyorum.`,
    'Uygulamaya gerçek adımı, telefon numaramı, kimlik numaramı, hastalık teşhisi veya ilaç bilgisi girmeyeceğimi kabul ediyorum.',
  ],
});

/** Serbest metin alanlarının altında gösterilen uyarı */
export const FREE_TEXT_WARNING = 'Lütfen gerçek adınızı, hastalık veya ilaç bilgisi yazmayın.';

/** "Kabul etmiyorum" seçildiğinde gösterilen bilgi */
export const CONSENT_DECLINED_MESSAGE = 'Rıza vermeden uygulamayı kullanamazsınız. Diyetisyeninizle iletişime geçebilirsiniz.';
