// KVKK aydınlatma metni ve açık rıza metni.
//
// ⚠️ TASLAK: Bu metinler uygulamanın gerçekte işlediği verilere göre hazırlandı ama hukuki görüş değildir.
// Yayına almadan önce bir hukukçuya / KVKK danışmanına onaylatın ve aşağıdaki KVKK_CONTROLLER alanlarını doldurun.
// Hazır olduğunda KVKK_PUBLISHED değerini true yapın: onay ekranı o zaman zorunlu hale gelir.
// Metinde anlamı değiştiren bir düzeltme yaparsanız KVKK_VERSION değerini de değiştirin; herkesten yeniden onay istenir.

export const KVKK_PUBLISHED = false;
export const KVKK_VERSION = '2026-12-1';

export const KVKK_CONTROLLER = {
  /** Veri sorumlusunun unvanı (şirket ya da şahıs) */
  name: '[VERİ SORUMLUSUNUN UNVANI]',
  address: '[ADRES]',
  /** Başvuruların iletileceği e-posta */
  email: '[İLETİŞİM E-POSTASI]',
};

export interface KvkkSection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface KvkkDocument {
  title: string;
  intro: string;
  sections: KvkkSection[];
}

const c = KVKK_CONTROLLER;

export const KVKK_NOTICE: KvkkDocument = {
  title: 'Kişisel Verilerin Korunması Hakkında Aydınlatma Metni',
  intro: `Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi uyarınca, Beslenme Günlüğü uygulamasını kullanırken kişisel verilerinizin nasıl işlendiği hakkında sizi bilgilendirmek için hazırlanmıştır.`,
  sections: [
    {
      title: '1. Veri sorumlusu',
      paragraphs: [`Kişisel verileriniz, veri sorumlusu sıfatıyla ${c.name} (${c.address}) tarafından işlenir. Bize ${c.email} adresinden ulaşabilirsiniz.`],
    },
    {
      title: '2. İşlenen kişisel veriler',
      items: [
        'Kimlik ve iletişim: ad soyad, e-posta adresi.',
        'Hesap bilgileri: hesap türü (danışan / diyetisyen), diyetisyen–danışan bağlantısı, abonelik durumu.',
        'Profil ve hedefler: yaş, cinsiyet, boy, kilo, hedef kilo, aktivite düzeyi, günlük kalori ve su hedefi.',
        'Beslenme kayıtları: yediğiniz ve içtiğiniz şeyler, öğün saatleri, su / çay / kahve tüketimi, egzersiz süresi, yüklediğiniz yemek fotoğrafları ve sesle yaptığınız girişlerin metne çevrilmiş hali.',
        'Vücut ölçümleri: kilo, yağ oranı, kas kütlesi, çevre ölçüleri ve yüklediğiniz ölçüm raporu görüntüleri.',
        'Diyetisyeninizin sizin için hazırladığı içerik: günlük planlar, notlar, ilerleme raporları, görüşme öncesi özetler.',
        'Kendi beyanlarınız: tanışma sorularına ve haftalık değerlendirmeye verdiğiniz yanıtlar.',
        'Diyetisyeninizle uygulama içinde yaptığınız yazışmalar.',
        'Bildirim tercihleri ve, bildirimi açtıysanız, cihazınızın bildirim abonelik bilgisi.',
      ],
      paragraphs: ['Beslenme kayıtları, vücut ölçümleri ve bunlardan türetilen bilgiler sağlık verisi niteliği taşıyabilir; sağlık verisi KVKK uyarınca özel nitelikli kişisel veridir.'],
    },
    {
      title: '3. İşleme amaçları',
      items: [
        'Hesabınızı oluşturmak ve uygulamayı size sunmak.',
        'Beslenme, su, egzersiz ve ölçüm takibinizi tutmak; hedeflerinize göre hesaplama ve özet üretmek.',
        'Bir diyetisyene bağlandıysanız, diyetisyeninizin planınızı hazırlayabilmesi ve kayıtlarınızı, ölçümlerinizi ve yanıtlarınızı görerek sizi takip edebilmesi.',
        'Yemek fotoğrafından ve metinden kalori tahmini, ölçüm raporundan değer okuma, günlük özet ve görüşme öncesi özet gibi yapay zekâ destekli özellikleri çalıştırmak.',
        'Hatırlatıcı ve bildirim göndermek.',
        'Ücretli abonelik varsa ödeme ve abonelik işlemlerini yürütmek.',
        'Uygulamanın güvenliğini sağlamak ve hukuki yükümlülükleri yerine getirmek.',
      ],
    },
    {
      title: '4. Hukuki sebepler',
      items: [
        'Hesap ve iletişim verileriniz: sizinle kurulan sözleşmenin kurulması ve ifası için gerekli olması (KVKK m. 5/2-c).',
        'Güvenlik kayıtları ve yasal yükümlülükler: hukuki yükümlülüğün yerine getirilmesi ve meşru menfaat (KVKK m. 5/2-ç ve 5/2-f).',
        'Sağlık verisi niteliğindeki beslenme ve ölçüm verileriniz ile bu verilerin yurt dışına aktarılması: açık rızanız (KVKK m. 6 ve m. 9).',
      ],
    },
    {
      title: '5. Verilerin aktarıldığı taraflar',
      items: [
        'Diyetisyeniniz: yalnızca bağlandığınız diyetisyen; planınızı, kayıtlarınızı, ölçümlerinizi, yanıtlarınızı ve yazışmalarınızı görür. Bağlantıyı Ayarlar\'dan istediğiniz an kaldırabilirsiniz.',
        'Supabase (barındırma ve veritabanı hizmeti): tüm uygulama verileri bu hizmet sağlayıcının sunucularında saklanır.',
        'Google (Gemini yapay zekâ hizmeti): yüklediğiniz yemek fotoğrafları, ölçüm raporu görüntüleri, yiyecek adları ve günlük / dönemlik özet verileriniz, ilgili özelliği kullandığınızda yanıt üretmek için bu hizmete gönderilir. Diyetisyeninizle yazışmalarınız yapay zekâya gönderilmez.',
        'Tarayıcınızın ya da cihazınızın ses tanıma hizmeti: sesle giriş yaptığınızda ses, kullandığınız tarayıcının / işletim sisteminin sağlayıcısı tarafından metne çevrilir.',
        'Bildirim hizmetleri (Google, Apple, Mozilla): bildirimi açtıysanız, bildirim cihazınızın bildirim hizmeti üzerinden iletilir. Bildirimde mesaj ya da not içeriği yer almaz.',
        'Lemon Squeezy (ödeme hizmeti): ücretli aboneliği kullanırsanız ödeme işlemleri bu hizmet üzerinden yürütülür; kart bilgileriniz bize ulaşmaz.',
        'Yetkili kamu kurum ve kuruluşları: yalnızca mevzuatın zorunlu kıldığı hallerde.',
      ],
      paragraphs: ['Yukarıdaki hizmet sağlayıcıların sunucuları yurt dışında bulunabilir. Bu nedenle verileriniz, açık rızanıza dayanarak yurt dışına aktarılır.'],
    },
    {
      title: '6. Toplama yöntemi',
      paragraphs: ['Verileriniz; uygulamaya sizin girdiğiniz bilgiler, yüklediğiniz fotoğraf ve belgeler, diyetisyeninizin sizin için girdiği içerik ve uygulamayı kullanırken otomatik oluşan kayıtlar aracılığıyla, elektronik ortamda toplanır.'],
    },
    {
      title: '7. Saklama süresi',
      paragraphs: ['Verileriniz hesabınız açık olduğu sürece saklanır. Hesabınızın silinmesini talep ettiğinizde, mevzuat gereği saklanması zorunlu olanlar dışındaki verileriniz silinir ya da anonim hale getirilir.'],
    },
    {
      title: '8. Haklarınız',
      paragraphs: [
        'KVKK\'nın 11. maddesi uyarınca; verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik ya da yanlış işlenmişse düzeltilmesini isteme, silinmesini ya da yok edilmesini isteme, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucu aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.',
        `Taleplerinizi ${c.email} adresine iletebilirsiniz. Açık rızanızı Ayarlar › Kişisel veriler bölümünden dilediğiniz zaman geri alabilirsiniz; rızanızı geri aldığınızda uygulamayı kullanmaya devam edemezsiniz.`,
      ],
    },
  ],
};

export const KVKK_CONSENT: KvkkDocument = {
  title: 'Açık Rıza Metni',
  intro: 'Aydınlatma Metni\'ni okudum ve anladım. Özgür irademle aşağıdaki hususlara açık rıza veriyorum:',
  sections: [
    {
      title: 'Sağlık verilerimin işlenmesi',
      paragraphs: ['Beslenme kayıtlarımın, vücut ölçümlerimin, yüklediğim fotoğraf ve ölçüm raporlarının ve bunlardan türetilen bilgilerin; beslenme takibimin tutulması, bağlandığım diyetisyenin beni takip edebilmesi ve yapay zekâ destekli özelliklerin çalıştırılması amacıyla işlenmesine,'],
    },
    {
      title: 'Yurt dışına aktarım',
      paragraphs: ['Bu verilerimin, Aydınlatma Metni\'nde belirtilen ve sunucuları yurt dışında bulunabilen hizmet sağlayıcılara (barındırma, yapay zekâ, bildirim ve ödeme hizmetleri) aktarılmasına,'],
    },
    {
      title: 'Diyetisyenimle paylaşım',
      paragraphs: ['Bir diyetisyene bağlandığımda, kayıtlarımın, ölçümlerimin, yanıtlarımın ve yazışmalarımın o diyetisyen tarafından görülmesine'],
    },
  ],
};

export const KVKK_CONSENT_CLOSING = 'açık rıza veriyorum. Bu rızayı dilediğim zaman Ayarlar › Kişisel veriler bölümünden geri alabileceğimi biliyorum.';
