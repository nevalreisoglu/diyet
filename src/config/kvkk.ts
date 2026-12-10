// KVKK metinlerinde kullanılan sabitler. Metinlerdeki {{...}} alanlarına bunlar basılır.
//
// ⚠️ saglayiciAd ve iletisimEposta elle doldurulmalıdır. İkisi de dolu olmadan rıza akışı
// devreye girmez (danışanlar engellenmez) ve metin sayfasında "taslak" uyarısı görünür.
// Metinde anlamı değiştiren bir düzeltme yapılırsa metinVersiyon değiştirilir; her danışandan yeniden onay istenir.
export const KVKK_CONFIG = {
  /** {{SAGLAYICI_AD}} – uygulama sahibinin adı soyadı */
  saglayiciAd: '',
  /** {{ILETISIM_EPOSTA}} – KVKK başvuru e-postası */
  iletisimEposta: '',
  /** {{METIN_VERSIYON}} */
  metinVersiyon: '1.0',
  /** Metnin yürürlük tarihi */
  yururluk: '10.12.2026',
};

export const KVKK_VERSION = KVKK_CONFIG.metinVersiyon;

/** Sabitler doldurulduysa rıza akışı zorunlu hale gelir */
export const KVKK_READY = KVKK_CONFIG.saglayiciAd.trim() !== '' && KVKK_CONFIG.iletisimEposta.trim() !== '';
