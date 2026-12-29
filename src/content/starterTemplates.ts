// Hazır şablon içerikleri: diyetisyenin kütüphanesine kopyalayıp danışana göre düzenlediği başlangıç örnekleri.
// Her öğün için birkaç seçenek yazılıdır; seçenekler 7 güne dönüşümlü dağıtılır (bkz. lib/starterTemplates).
// Seçenek biçimi: "Besin: miktar; Besin: miktar". Besin değerleri yoktur; plan düzenleyicide hesaplanır.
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
    }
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
    }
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
    }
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
    }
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
    }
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
    }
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
    }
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
    }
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
    }
  }
];
