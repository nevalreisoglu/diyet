// Hazır şablon içerikleri: diyetisyenin kütüphanesine kopyalayıp danışana göre düzenlediği başlangıç örnekleri.
// Her öğün için birkaç seçenek yazılıdır; seçenekler 7 güne dönüşümlü dağıtılır (bkz. lib/starterTemplates).
// Seçenek biçimi: "Besin: miktar; Besin: miktar". Besin değerleri yoktur; plan düzenleyicide hesaplanır.
// rules: yasak / sınırlı / serbest besinler, "Besin | açıklama" biçiminde. notes: danışana gösterilecek notlar.
import type { StarterTemplate } from '@/lib/starterTemplates';

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    "key": "diyabet",
    "name": "Diyabet",
    "category": "Hastalık / Durum",
    "description": "Tip 2 diyabet ve insülin direnci için karbonhidratı öğünlere dengeli dağıtan, lifli ve düşük glisemik indeksli örnek plan.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta: 1 adet; Beyaz peynir (az yağlı): 2 dilim; Tam buğday ekmeği: 2 ince dilim; Domates-salatalık-yeşillik: serbest; Zeytin: 5 adet",
        "Menemen (az yağlı): 1 yumurtalı; Lor peyniri: 3 yemek kaşığı; Tam buğday ekmeği: 2 ince dilim; Ceviz: 2 tam",
        "Yulaf ezmesi: 4 yemek kaşığı; Süt (yarım yağlı): 1 su bardağı; Ceviz: 2 tam; Tarçın: 1 çay kaşığı; Çilek: 1 avuç"
      ],
      "snack1": [
        "Elma (kabuklu): 1 küçük; Çiğ badem: 10 adet",
        "Yoğurt (yarım yağlı): 1 kase; Tarçın: 1 çay kaşığı"
      ],
      "lunch": [
        "Mercimek çorbası: 1 kase; Izgara tavuk göğsü: 120 g; Bulgur pilavı: 4 yemek kaşığı; Mevsim salata: 1 büyük kase",
        "Zeytinyağlı taze fasulye: 1 porsiyon; Yoğurt: 1 kase; Tam buğday ekmeği: 1 ince dilim; Çoban salata: 1 kase",
        "Etli nohut: 1 porsiyon; Bulgur pilavı: 3 yemek kaşığı; Cacık: 1 kase; Yeşil salata: 1 kase",
        "Fırında köfte: 4 adet; Közlenmiş sebze: 1 porsiyon; Yoğurt: 1 kase; Tam buğday ekmeği: 1 ince dilim"
      ],
      "snack2": [
        "Kefir: 1 su bardağı; Ceviz: 2 tam",
        "Portakal: 1 orta; Çiğ fındık: 10 adet"
      ],
      "dinner": [
        "Fırında somon: 150 g; Buharda brokoli ve havuç: 1 porsiyon; Yeşil salata: 1 kase; Tam buğday ekmeği: 1 ince dilim",
        "Sebze çorbası: 1 kase; Zeytinyağlı kabak: 1 porsiyon; Yoğurt: 1 kase; Tam buğday ekmeği: 1 ince dilim",
        "Izgara hindi veya tavuk: 120 g; Karabuğday pilavı: 4 yemek kaşığı; Mevsim salata: 1 büyük kase",
        "Kuru fasulye (az yağlı): 1 porsiyon; Bulgur pilavı: 3 yemek kaşığı; Çoban salata: 1 kase; Yoğurt: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [
        "Şekerli içecekler | Gazlı içecek, hazır meyve suyu, şekerli soğuk çay",
        "Şerbetli ve hamurlu tatlılar",
        "Çay ve kahveye eklenen şeker"
      ],
      "limited": [
        "Beyaz ekmek, pirinç pilavı, makarna | Tam tahıllı olanı tercih et, porsiyonu aşma",
        "Patates ve mısır",
        "Meyve | Günde 2–3 porsiyon, tek seferde 1 porsiyon",
        "Kuru meyve, bal, reçel, pekmez",
        "Taze sıkılmış meyve suyu | Meyvenin kendisini tercih et"
      ],
      "free": [
        "Nişastasız sebzeler ve yeşil salata",
        "Su, maden suyu, şekersiz çay ve bitki çayı",
        "Kurubaklagiller | Porsiyon ölçüsünde",
        "Tam tahıllar | Porsiyon ölçüsünde"
      ]
    },
    "notes": [
      "Öğün atlama; ana ve ara öğünleri yaklaşık aynı saatlerde ye.",
      "Meyveyi tek başına değil, yoğurt, süt ya da kuruyemişle birlikte tüket.",
      "Tabağının yarısı sebze ve salata olsun.",
      "Kan şekeri ölçümlerini ve ilaç saatlerini hekiminin önerdiği şekilde sürdür."
    ]
  },
  {
    "key": "gluten",
    "name": "Gluten hassasiyeti",
    "category": "Hastalık / Durum",
    "description": "Çölyak ve gluten hassasiyeti için buğday, arpa ve çavdar içermeyen örnek plan.",
    "meals": {
      "breakfast": [
        "Omlet: 2 yumurtalı; Beyaz peynir: 2 dilim; Glutensiz ekmek: 2 dilim; Domates-salatalık: serbest; Zeytin: 5 adet",
        "Glutensiz yulaf ezmesi (sertifikalı): 4 yemek kaşığı; Süt: 1 su bardağı; Muz: 1 küçük; Ceviz: 2 tam",
        "Haşlanmış yumurta: 1 adet; Lor peyniri: 3 yemek kaşığı; Mısır ekmeği (buğday unsuz): 1 dilim; Yeşillik: serbest; Bal: 1 tatlı kaşığı"
      ],
      "snack1": [
        "Mevsim meyvesi: 1 porsiyon; Çiğ badem: 10 adet",
        "Yoğurt: 1 kase; Kuru kayısı: 3 adet"
      ],
      "lunch": [
        "Izgara tavuk: 120 g; Pirinç pilavı: 5 yemek kaşığı; Mevsim salata: 1 büyük kase; Ayran: 1 su bardağı",
        "Zeytinyağlı barbunya: 1 porsiyon; Fırında patates: 1 orta; Yoğurt: 1 kase; Yeşil salata: 1 kase",
        "Etli sebze güveç (unsuz): 1 porsiyon; Karabuğday pilavı: 5 yemek kaşığı; Cacık: 1 kase",
        "Mercimek çorbası (unsuz): 1 kase; Izgara köfte (ekmeksiz): 4 adet; Közlenmiş biber ve patlıcan: 1 porsiyon; Glutensiz ekmek: 1 dilim"
      ],
      "snack2": [
        "Kefir: 1 su bardağı; Pirinç patlağı: 2 adet",
        "Leblebi: 1 avuç; Mevsim meyvesi: 1 porsiyon"
      ],
      "dinner": [
        "Fırında balık (unlanmamış): 150 g; Haşlanmış patates: 1 orta; Roka salatası: 1 kase",
        "Zeytinyağlı pırasa (pirinçli): 1 porsiyon; Yoğurt: 1 kase; Glutensiz ekmek: 1 dilim; Mevsim salata: 1 kase",
        "Tavuk sote (unsuz): 1 porsiyon; Kinoa veya pirinç pilavı: 5 yemek kaşığı; Çoban salata: 1 kase",
        "Kuru fasulye: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Yoğurt: 1 kase; Yeşil salata: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [
        "Buğday, arpa, çavdar ve ürünleri | Ekmek, makarna, bulgur, irmik, kuskus, erişte, börek, simit",
        "Un ile bağlanmış çorba ve soslar",
        "Malt içeren içecekler | Bira, malt içeceği",
        "Normal yulaf | Sertifikalı glutensiz değilse"
      ],
      "limited": [
        "İşlenmiş et ürünleri | Sucuk, salam, sosis, hazır köfte: etiketi kontrol et",
        "Hazır sos, bulyon, baharat karışımı | Etiketi kontrol et",
        "Sertifikalı glutensiz yulaf | Diyetisyenin önerdiği miktarda"
      ],
      "free": [
        "Pirinç, mısır, karabuğday, kinoa, patates",
        "Kurubaklagiller",
        "Et, tavuk, balık, yumurta | İşlenmemiş ve unlanmamış",
        "Süt, yoğurt, peynir",
        "Sebze ve meyveler"
      ]
    },
    "notes": [
      "Paketli her üründe glutensiz ibaresini ve içindekiler listesini kontrol et.",
      "Evde ayrı kesme tahtası, ekmek kızartıcı ve tereyağı/reçel kabı kullan; bulaşma en sık buradan olur.",
      "Dışarıda yerken yemeğin unla bağlanıp bağlanmadığını ve aynı yağda kızartılıp kızartılmadığını sor."
    ]
  },
  {
    "key": "laktoz",
    "name": "Laktoz intoleransı",
    "category": "Hastalık / Durum",
    "description": "Laktozu sınırlayan, kalsiyum alımını laktozsuz ve düşük laktozlu kaynaklarla koruyan örnek plan.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta: 2 adet; Eski kaşar: 1 dilim; Tam buğday ekmeği: 2 dilim; Domates-salatalık: serbest; Zeytin: 5 adet",
        "Yulaf ezmesi: 5 yemek kaşığı; Laktozsuz süt: 1 su bardağı; Muz: 1 küçük; Ceviz: 2 tam",
        "Menemen: 2 yumurtalı; Tam buğday ekmeği: 2 dilim; Avokado: çeyrek; Yeşillik: serbest"
      ],
      "snack1": [
        "Mevsim meyvesi: 1 porsiyon; Çiğ fındık: 10 adet",
        "Laktozsuz yoğurt: 1 kase; Yulaf ezmesi: 1 yemek kaşığı"
      ],
      "lunch": [
        "Izgara tavuk: 120 g; Bulgur pilavı: 5 yemek kaşığı; Mevsim salata: 1 büyük kase",
        "Zeytinyağlı taze fasulye: 1 porsiyon; Laktozsuz yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim",
        "Mercimek çorbası (sütsüz, kremasız): 1 kase; Izgara köfte: 4 adet; Közlenmiş sebze: 1 porsiyon",
        "Nohut yemeği: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Çoban salata: 1 kase"
      ],
      "snack2": [
        "Kalsiyum eklenmiş badem veya soya içeceği: 1 su bardağı; Kuru kayısı: 3 adet",
        "Tam buğday ekmeği: 1 dilim; Tahin: 1 tatlı kaşığı; Pekmez: 1 tatlı kaşığı"
      ],
      "dinner": [
        "Fırında somon: 150 g; Haşlanmış patates: 1 orta; Yeşil salata: 1 kase",
        "Etli kabak yemeği: 1 porsiyon; Bulgur pilavı: 4 yemek kaşığı; Laktozsuz yoğurt: 1 kase",
        "Tavuklu sebze sote: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Mevsim salata: 1 kase",
        "Zeytinyağlı ıspanak: 1 porsiyon; Yumurta: 1 adet; Tam buğday ekmeği: 1 dilim; Laktozsuz yoğurt: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [
        "Normal süt",
        "Dondurma, krema, kaymak",
        "Sütlü tatlılar | Sütlaç, muhallebi, kazandibi"
      ],
      "limited": [
        "Yoğurt, ayran, kefir | Kişisel toleransa göre küçük porsiyonla dene",
        "Taze peynirler | Beyaz peynir, lor, labne",
        "Süt tozu veya peynir altı suyu içeren paketli ürünler | Etiketi kontrol et"
      ],
      "free": [
        "Laktozsuz süt, yoğurt ve peynir",
        "Olgun ve sert peynirler | Eski kaşar, tulum",
        "Kalsiyum eklenmiş bitkisel içecekler | Badem, soya, yulaf",
        "Et, tavuk, balık, yumurta, kurubaklagil",
        "Sebze, meyve ve tahıllar"
      ]
    },
    "notes": [
      "Tolerans kişiden kişiye değişir; yeni bir süt ürününü küçük porsiyonla ve yemekle birlikte dene.",
      "Kalsiyum için laktozsuz süt ürünleri, susam/tahin, badem ve koyu yeşil yapraklı sebzeleri öne çıkar.",
      "Paketli ürünlerde süt tozu, laktoz ve peynir altı suyu ifadelerine bak."
    ]
  },
  {
    "key": "hipertansiyon",
    "name": "Hipertansiyon",
    "category": "Hastalık / Durum",
    "description": "Tuzu azaltan; sebze, meyve, kurubaklagil ve az yağlı süt ürünlerine dayanan DASH tarzı örnek plan.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta: 1 adet; Az tuzlu beyaz peynir: 2 dilim; Tuzsuz tam buğday ekmeği: 2 dilim; Domates-salatalık-yeşillik: serbest; Tuzsuz ceviz: 2 tam",
        "Yulaf ezmesi: 5 yemek kaşığı; Süt (az yağlı): 1 su bardağı; Muz: 1 küçük; Tuzsuz çiğ badem: 10 adet",
        "Tuzsuz lor peyniri: 4 yemek kaşığı; Maydanoz ve dereotu: serbest; Tuzsuz tam buğday ekmeği: 2 dilim; Domates: 1 adet; Zeytinyağı: 1 tatlı kaşığı"
      ],
      "snack1": [
        "Muz veya portakal: 1 adet; Tuzsuz çiğ fındık: 10 adet",
        "Yoğurt (az yağlı): 1 kase; Çilek: 1 avuç"
      ],
      "lunch": [
        "Izgara tavuk (tuzsuz, baharatlı): 120 g; Bulgur pilavı: 5 yemek kaşığı; Limonlu mevsim salata: 1 büyük kase",
        "Zeytinyağlı taze fasulye: 1 porsiyon; Yoğurt: 1 kase; Tuzsuz tam buğday ekmeği: 1 dilim",
        "Ev yapımı mercimek çorbası (tuzsuz): 1 kase; Fırında köfte: 4 adet; Közlenmiş sebze: 1 porsiyon",
        "Nohut yemeği: 1 porsiyon; Bulgur pilavı: 4 yemek kaşığı; Cacık (tuzsuz): 1 kase"
      ],
      "snack2": [
        "Kefir: 1 su bardağı; Kuru kayısı: 3 adet",
        "Mevsim meyvesi: 1 porsiyon; Tuzsuz ceviz: 2 tam"
      ],
      "dinner": [
        "Fırında balık (limon ve otlarla): 150 g; Haşlanmış patates: 1 orta; Roka salatası: 1 kase",
        "Zeytinyağlı ıspanak: 1 porsiyon; Yoğurt: 1 kase; Tuzsuz tam buğday ekmeği: 1 dilim",
        "Tavuklu sebze sote: 1 porsiyon; Esmer pirinç pilavı: 4 yemek kaşığı; Mevsim salata: 1 kase",
        "Kuru fasulye (az yağlı, tuzsuz): 1 porsiyon; Bulgur pilavı: 4 yemek kaşığı; Çoban salata: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [
        "Turşu ve salamura ürünler",
        "İşlenmiş et ürünleri | Sucuk, salam, sosis, pastırma",
        "Hazır çorba, bulyon ve hazır soslar",
        "Cips, tuzlu kraker, tuzlu kuruyemiş",
        "Sofrada yemeğe tuz eklemek"
      ],
      "limited": [
        "Peynir ve zeytin | Az tuzlusunu seç ya da suda beklet",
        "Ekmek | Tuzsuz ya da az tuzlu tercih et",
        "Kırmızı et | Haftada 1–2 kez",
        "Kahve ve koyu çay"
      ],
      "free": [
        "Sebze ve meyveler",
        "Kurubaklagiller ve tam tahıllar",
        "Az yağlı süt, yoğurt, kefir",
        "Balık ve derisiz tavuk",
        "Tuzsuz çiğ kuruyemiş",
        "Limon, sirke, taze ve kuru otlar, baharatlar | Tuz yerine lezzet için"
      ]
    },
    "notes": [
      "Günlük toplam tuz 5 gramı (yaklaşık 1 çay kaşığı) geçmesin; bunun çoğu hazır gıdalardan gelir.",
      "Etiketlerde sodyum miktarına bak; yemekleri tuzsuz pişirip limon ve otlarla tatlandır.",
      "Tansiyon ilaçlarını ve ölçümlerini hekiminin önerdiği şekilde sürdür."
    ]
  },
  {
    "key": "kilo-verme",
    "name": "Kilo verme",
    "category": "Hedef",
    "description": "Porsiyon kontrollü, sebze ve protein ağırlıklı örnek plan. Kalori düzeyi danışana göre ayarlanmalıdır.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta: 1 adet; Beyaz peynir (az yağlı): 1 dilim; Tam buğday ekmeği: 1 ince dilim; Domates-salatalık-yeşillik: serbest; Zeytin: 3 adet",
        "Yulaf ezmesi: 3 yemek kaşığı; Yoğurt (yarım yağlı): 1 kase; Çilek: 1 avuç; Tarçın: 1 çay kaşığı",
        "Sebzeli omlet: 1 yumurta + 1 yumurta akı; Lor peyniri: 2 yemek kaşığı; Tam buğday ekmeği: 1 ince dilim; Yeşillik: serbest"
      ],
      "snack1": [
        "Elma: 1 küçük; Çiğ badem: 6 adet",
        "Yoğurt (yarım yağlı): yarım kase; Salatalık: 1 adet"
      ],
      "lunch": [
        "Izgara tavuk göğsü: 100 g; Bulgur pilavı: 3 yemek kaşığı; Mevsim salata (1 tatlı kaşığı zeytinyağı): 1 büyük kase",
        "Zeytinyağlı sebze yemeği: 1 porsiyon; Yoğurt: 1 kase; Tam buğday ekmeği: 1 ince dilim",
        "Mercimek çorbası: 1 kase; Ton balıklı salata (suda konserve): 1 büyük kase",
        "Kurubaklagil yemeği: 1 küçük porsiyon; Cacık: 1 kase; Yeşil salata: 1 kase"
      ],
      "snack2": [
        "Kefir: 1 su bardağı",
        "Mevsim meyvesi: 1 porsiyon; Ceviz: 1 tam"
      ],
      "dinner": [
        "Fırında balık: 120 g; Buharda sebze: 1 porsiyon; Yeşil salata: 1 kase",
        "Sebze çorbası: 1 kase; Izgara köfte: 3 adet; Çoban salata: 1 kase",
        "Tavuklu sebze sote: 1 porsiyon; Yoğurt: 1 kase; Mevsim salata: 1 kase",
        "Zeytinyağlı kabak: 1 porsiyon; Yoğurt: 1 kase; Tam buğday ekmeği: 1 ince dilim"
      ]
    },
    "rules": {
      "forbidden": [
        "Şekerli içecekler",
        "Paketli atıştırmalıklar | Cips, bisküvi, gofret, çikolata",
        "Hamur işi ve şerbetli tatlılar",
        "Kızartmalar"
      ],
      "limited": [
        "Ekmek, pilav, makarna | Planda yazan porsiyon kadar",
        "Kuruyemiş | Günde 1 küçük avuç",
        "Meyve | Günde 2–3 porsiyon",
        "Zeytinyağı ve diğer yağlar | Ölçüyle"
      ],
      "free": [
        "Sebze ve yeşil salata | Yağı ölçülü",
        "Su, maden suyu",
        "Şekersiz çay, bitki çayı, sade kahve"
      ]
    },
    "notes": [
      "Öğün atlama; uzun açlık bir sonraki öğünde fazla yemeye yol açar.",
      "Yemeğe salata ya da çorbayla başla, yavaş ye.",
      "Günde en az 2–2,5 litre su iç.",
      "Yediklerini günlüğe düzenli yaz; diyetisyenin planı buna göre günceller."
    ]
  },
  {
    "key": "kilo-alma",
    "name": "Kilo alma",
    "category": "Hedef",
    "description": "Enerjisi yoğun, sık öğünlü ve protein açısından yeterli örnek plan.",
    "meals": {
      "breakfast": [
        "Peynirli omlet: 2 yumurtalı; Kaşar peyniri: 2 dilim; Tam buğday ekmeği: 3 dilim; Tahin-pekmez: 1 yemek kaşığı; Zeytin: 8 adet",
        "Yulaf ezmesi: 6 yemek kaşığı; Tam yağlı süt: 1 su bardağı; Muz: 1 adet; Fıstık ezmesi: 1 yemek kaşığı; Ceviz: 3 tam",
        "Menemen: 2 yumurtalı; Beyaz peynir: 2 dilim; Tam buğday ekmeği: 3 dilim; Bal: 1 tatlı kaşığı; Avokado: yarım"
      ],
      "snack1": [
        "Muzlu süt (tam yağlı süt ve 1 muz): 1 büyük bardak; Çiğ badem: 15 adet",
        "Yoğurt (tam yağlı): 1 kase; Kuru üzüm ve kuru kayısı: 1 avuç; Ceviz: 3 tam"
      ],
      "lunch": [
        "Izgara tavuk: 150 g; Pirinç pilavı: 8 yemek kaşığı; Zeytinyağlı salata: 1 kase; Ayran: 1 su bardağı",
        "Etli kuru fasulye: 1 büyük porsiyon; Bulgur pilavı: 6 yemek kaşığı; Yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim",
        "Mercimek çorbası: 1 kase; Izgara köfte: 6 adet; Makarna: 6 yemek kaşığı; Mevsim salata: 1 kase",
        "Etli nohut: 1 büyük porsiyon; Pirinç pilavı: 6 yemek kaşığı; Cacık: 1 kase"
      ],
      "snack2": [
        "Tam buğday ekmeği: 2 dilim; Fıstık ezmesi: 1 yemek kaşığı; Süt: 1 su bardağı",
        "Kuruyemiş karışımı: 1 avuç; Kuru meyve: 3 adet; Kefir: 1 su bardağı"
      ],
      "dinner": [
        "Fırında somon: 180 g; Fırında patates: 2 orta; Zeytinyağlı salata: 1 kase; Tam buğday ekmeği: 1 dilim",
        "Etli sebze güveç: 1 büyük porsiyon; Bulgur pilavı: 6 yemek kaşığı; Yoğurt: 1 kase",
        "Tavuk sote: 1 büyük porsiyon; Makarna: 8 yemek kaşığı; Mevsim salata: 1 kase; Ayran: 1 su bardağı",
        "Kıymalı ıspanak: 1 porsiyon; Pirinç pilavı: 6 yemek kaşığı; Yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim"
      ]
    },
    "rules": {
      "forbidden": [],
      "limited": [
        "Yemekten hemen önce ve yemek sırasında bol sıvı | Çabuk doyurur",
        "Çay ve kahve | Öğün aralarında, fazla olmadan",
        "Besin değeri düşük abur cubur | Kalori için bunlara yaslanma"
      ],
      "free": [
        "Kuruyemiş ve kuru meyve",
        "Zeytinyağı, tahin, fıstık ezmesi, avokado",
        "Tam yağlı süt, yoğurt, peynir",
        "Yumurta, et, tavuk, balık, kurubaklagil",
        "Pilav, makarna, ekmek, patates"
      ]
    },
    "notes": [
      "Günde 3 ana, 2–3 ara öğün ye; öğün atlama.",
      "Yemeklere zeytinyağı, çorbalara yoğurt ya da süt ekleyerek porsiyonu büyütmeden enerjiyi artır.",
      "Suyu öğün aralarında iç.",
      "Düzenli direnç egzersizi alınan kilonun kas olarak kazanılmasına yardım eder."
    ]
  },
  {
    "key": "hamilelik",
    "name": "Hamilelik",
    "category": "Yaşam dönemi",
    "description": "Gebelikte folat, demir, kalsiyum ve protein açısından zengin, besin güvenliği kurallarına uygun örnek plan. Enerji ihtiyacı gebelik haftasına göre ayarlanmalıdır.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta (tam pişmiş): 1 adet; Pastörize beyaz peynir: 2 dilim; Tam buğday ekmeği: 2 dilim; Domates-salatalık-yeşillik (iyi yıkanmış): serbest; Ceviz: 2 tam",
        "Yulaf ezmesi: 5 yemek kaşığı; Pastörize süt: 1 su bardağı; Muz: 1 küçük; Çiğ badem: 10 adet",
        "Peynirli omlet (tam pişmiş): 2 yumurtalı; Tam buğday ekmeği: 2 dilim; Pekmez: 1 tatlı kaşığı; Portakal: 1 adet"
      ],
      "snack1": [
        "Yoğurt (pastörize): 1 kase; Kuru kayısı: 3 adet",
        "Mevsim meyvesi: 1 porsiyon; Çiğ fındık: 10 adet"
      ],
      "lunch": [
        "Izgara tavuk (iyi pişmiş): 120 g; Bulgur pilavı: 5 yemek kaşığı; Limonlu mevsim salata: 1 büyük kase; Ayran: 1 su bardağı",
        "Etli kuru fasulye: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Yoğurt: 1 kase; Yeşil salata: 1 kase",
        "Mercimek çorbası: 1 kase; Fırında köfte (iyi pişmiş): 4 adet; Közlenmiş sebze: 1 porsiyon; Tam buğday ekmeği: 1 dilim",
        "Zeytinyağlı ıspanak: 1 porsiyon; Yumurta (tam pişmiş): 1 adet; Yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim"
      ],
      "snack2": [
        "Süt veya kefir (pastörize): 1 su bardağı; Ceviz: 2 tam",
        "Tam buğday ekmeği: 1 dilim; Pastörize peynir: 1 dilim; Domates: 1 adet"
      ],
      "dinner": [
        "Fırında somon veya levrek (iyi pişmiş): 150 g; Haşlanmış patates: 1 orta; Yeşil salata: 1 kase",
        "Etli nohut: 1 porsiyon; Bulgur pilavı: 4 yemek kaşığı; Cacık: 1 kase",
        "Tavuklu sebze sote: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Mevsim salata: 1 kase; Yoğurt: 1 kase",
        "Zeytinyağlı taze fasulye: 1 porsiyon; Izgara köfte (iyi pişmiş): 3 adet; Yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim"
      ]
    },
    "rules": {
      "forbidden": [
        "Alkol",
        "Çiğ ya da az pişmiş et, tavuk, balık, yumurta | Çiğ köfte, suşi, rafadan yumurta",
        "Pastörize edilmemiş süt ve peynir | Açık süt, köy peyniri",
        "Cıva oranı yüksek balıklar | Kılıç balığı, köpek balığı, kral uskumru",
        "İyi yıkanmamış çiğ sebze ve meyve"
      ],
      "limited": [
        "Kafein | Günde yaklaşık 200 mg altında: 1–2 fincan kahve ya da 3–4 bardak açık çay",
        "Karaciğer ve sakatat | A vitamini yüksek",
        "Bitki çayları | Hekime ya da diyetisyene danışmadan içme",
        "Ton balığı | Haftada sınırlı"
      ],
      "free": [
        "İyi pişmiş et, tavuk ve balık",
        "Pastörize süt, yoğurt, peynir",
        "Tam pişmiş yumurta",
        "Kurubaklagiller ve tam tahıllar",
        "İyi yıkanmış sebze ve meyveler"
      ]
    },
    "notes": [
      "Çiğ sebze ve meyveyi bol suyla yıka; çiğ ve pişmiş gıdalar için ayrı kesme tahtası kullan.",
      "Hekiminin önerdiği folik asit, demir ve diğer takviyeleri aksatma.",
      "Mide bulantısında az ve sık ye; öğün atlama.",
      "Haftada 2 kez iyi pişmiş balık tüketmeye çalış."
    ]
  },
  {
    "key": "sporcu",
    "name": "Sporcu",
    "category": "Hedef",
    "description": "Düzenli antrenman yapanlar için karbonhidratı ve proteini antrenman çevresine yerleştiren örnek plan. Enerji ve makrolar branşa ve antrenman yüküne göre ayarlanmalıdır.",
    "meals": {
      "breakfast": [
        "Omlet: 3 yumurtalı; Beyaz peynir: 2 dilim; Tam buğday ekmeği: 3 dilim; Bal: 1 tatlı kaşığı; Domates-salatalık: serbest",
        "Yulaf ezmesi: 8 yemek kaşığı; Süt: 1 su bardağı; Muz: 1 adet; Fıstık ezmesi: 1 yemek kaşığı",
        "Haşlanmış yumurta: 2 adet; Lor peyniri: 4 yemek kaşığı; Tam buğday ekmeği: 3 dilim; Pekmez: 1 tatlı kaşığı; Ceviz: 3 tam"
      ],
      "snack1": [
        "Muz: 1 adet; Yoğurt: 1 kase; Yulaf ezmesi: 2 yemek kaşığı",
        "Tam buğday ekmeği: 2 dilim; Beyaz peynir: 1 dilim; Kuru kayısı: 3 adet"
      ],
      "lunch": [
        "Izgara tavuk göğsü: 180 g; Pirinç pilavı: 8 yemek kaşığı; Mevsim salata: 1 kase; Ayran: 1 su bardağı",
        "Izgara köfte: 6 adet; Bulgur pilavı: 8 yemek kaşığı; Közlenmiş sebze: 1 porsiyon; Yoğurt: 1 kase",
        "Ton balıklı tam buğday makarna: 1 büyük porsiyon; Yeşil salata: 1 kase; Ayran: 1 su bardağı",
        "Etli nohut: 1 büyük porsiyon; Pirinç pilavı: 6 yemek kaşığı; Cacık: 1 kase"
      ],
      "snack2": [
        "Süt: 1 büyük bardak; Muz: 1 adet; Çiğ badem: 10 adet",
        "Kefir: 1 su bardağı; Tam buğday ekmeği: 1 dilim; Fıstık ezmesi: 1 yemek kaşığı"
      ],
      "dinner": [
        "Fırında somon: 180 g; Fırında patates: 2 orta; Buharda brokoli: 1 porsiyon",
        "Tavuk sote: 1 büyük porsiyon; Makarna: 8 yemek kaşığı; Mevsim salata: 1 kase",
        "Dana ızgara: 150 g; Bulgur pilavı: 6 yemek kaşığı; Yoğurt: 1 kase; Yeşil salata: 1 kase",
        "Izgara hindi veya tavuk: 150 g; Kuru fasulye: 1 küçük porsiyon; Pirinç pilavı: 6 yemek kaşığı; Çoban salata: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [],
      "limited": [
        "Alkol",
        "Kızartma ve ağır yağlı yemekler | Özellikle antrenmandan önce",
        "Çok lifli ve gaz yapan yiyecekler | Antrenmandan hemen önce",
        "Şekerli içecekler | Antrenman dışında"
      ],
      "free": [
        "Su",
        "Pilav, makarna, ekmek, patates, yulaf",
        "Tavuk, hindi, balık, yumurta, yağsız kırmızı et",
        "Süt, yoğurt, kefir, ayran",
        "Meyve ve sebzeler",
        "Kurubaklagiller"
      ]
    },
    "notes": [
      "Antrenmandan 2–3 saat önce karbonhidrat ağırlıklı bir öğün, 30–60 dakika önce hafif bir ara öğün ye.",
      "Antrenmandan sonraki 1 saat içinde protein ve karbonhidratı birlikte al.",
      "Antrenman günlerinde su tüketimini artır; terle kaybettiğini yerine koy.",
      "Kuşluk ara öğününü antrenman öncesine, ikindi ara öğününü antrenman sonrasına denk getir."
    ]
  },
  {
    "key": "vejetaryen",
    "name": "Vejetaryen",
    "category": "Beslenme tarzı",
    "description": "Et, tavuk ve balık içermeyen; yumurta ve süt ürünlerini içeren (lakto-ovo) örnek plan.",
    "meals": {
      "breakfast": [
        "Haşlanmış yumurta: 2 adet; Beyaz peynir: 2 dilim; Tam buğday ekmeği: 2 dilim; Domates-salatalık-yeşillik: serbest; Ceviz: 2 tam",
        "Yulaf ezmesi: 5 yemek kaşığı; Süt: 1 su bardağı; Muz: 1 küçük; Keten tohumu: 1 tatlı kaşığı; Çiğ badem: 10 adet",
        "Menemen: 2 yumurtalı; Lor peyniri: 3 yemek kaşığı; Tam buğday ekmeği: 2 dilim; Tahin-pekmez: 1 tatlı kaşığı"
      ],
      "snack1": [
        "Mevsim meyvesi: 1 porsiyon; Çiğ fındık: 10 adet",
        "Yoğurt: 1 kase; Kuru kayısı: 3 adet"
      ],
      "lunch": [
        "Mercimek köftesi: 6 adet; Limonlu yeşil salata: 1 büyük kase; Ayran: 1 su bardağı",
        "Nohut yemeği (etsiz): 1 porsiyon; Bulgur pilavı: 5 yemek kaşığı; Cacık: 1 kase",
        "Zeytinyağlı barbunya: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Yoğurt: 1 kase; Mevsim salata: 1 kase",
        "Mercimek çorbası: 1 kase; Ispanaklı yumurta: 1 porsiyon; Tam buğday ekmeği: 1 dilim; Çoban salata: 1 kase"
      ],
      "snack2": [
        "Kefir: 1 su bardağı; Ceviz: 2 tam",
        "Humus: 2 yemek kaşığı; Havuç ve salatalık çubukları: serbest; Tam buğday ekmeği: 1 dilim"
      ],
      "dinner": [
        "Kuru fasulye (etsiz): 1 porsiyon; Bulgur pilavı: 4 yemek kaşığı; Yoğurt: 1 kase; Yeşil salata: 1 kase",
        "Izgara tofu veya hellim: 100 g; Karabuğday pilavı: 5 yemek kaşığı; Mevsim salata: 1 kase",
        "Zeytinyağlı taze fasulye: 1 porsiyon; Haşlanmış yumurta: 1 adet; Yoğurt: 1 kase; Tam buğday ekmeği: 1 dilim",
        "Yeşil mercimek yemeği: 1 porsiyon; Pirinç pilavı: 4 yemek kaşığı; Cacık: 1 kase"
      ]
    },
    "rules": {
      "forbidden": [
        "Et, tavuk, balık ve deniz ürünleri",
        "Et suyu, tavuk suyu ve bunlarla yapılan çorba ve pilavlar",
        "Jelatin içeren ürünler | Etiketi kontrol et"
      ],
      "limited": [
        "İşlenmiş hazır vejetaryen ürünler | Tuz ve katkı içeriğine bak",
        "Beyaz ekmek, pilav, makarna | Tam tahıllı olanı tercih et"
      ],
      "free": [
        "Kurubaklagiller | Mercimek, nohut, fasulye, barbunya",
        "Yumurta, süt, yoğurt, peynir",
        "Tofu ve soya ürünleri",
        "Kuruyemiş ve tohumlar",
        "Tam tahıllar, sebze ve meyveler"
      ]
    },
    "notes": [
      "Her ana öğünde bir protein kaynağı olsun: kurubaklagil, yumurta, süt ürünü ya da tofu.",
      "Demir emilimi için kurubaklagil ve yeşil yapraklıları C vitamini kaynağıyla (limon, biber, portakal) birlikte ye; çayı yemekten 1 saat sonra iç.",
      "B12 vitamini düzeyini hekiminle düzenli kontrol ettir."
    ]
  }
];
