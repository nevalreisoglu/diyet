// Kayıt, giriş ve şifre sıfırlama ekranlarının ortak güvenlik kuralları.
// Buradaki kontroller tarayıcıda çalışır; asıl güvence Supabase Auth ayarlarıdır
// (e-posta onayı, deneme sınırı, sızdırılmış şifre kontrolü).

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72; // Supabase (bcrypt) üst sınırı

// Tek kullanımlık / geçici posta servisleri. Liste bilinçli olarak kısa: en yaygın olanlar.
const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', 'discard.email', 'dispostable.com',
  'emailondeck.com', 'fakeinbox.com', 'getnada.com', 'guerrillamail.com', 'guerrillamail.net',
  'guerrillamail.org', 'guerrillamailblock.com', 'maildrop.cc', 'mailinator.com', 'mailnesia.com',
  'mintemail.com', 'moakt.com', 'mohmal.com', 'sharklasers.com', 'temp-mail.org', 'tempmail.com',
  'tempmail.net', 'tempmailo.com', 'throwawaymail.com', 'trashmail.com', 'yopmail.com', 'yopmail.net',
  'tempr.email', 'spam4.me', 'grr.la', 'mailcatch.com', 'inboxkitten.com', 'emailfake.com',
  'tmpmail.org', 'tmpmail.net', 'mytemp.email', 'burnermail.io', 'mail.tm', 'example.com',
  'example.org', 'example.net', 'test.com',
]);

// Sık yapılan alan adı yazım hataları → doğrusu
const DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmil.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com',
  'gmaill.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.comm': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmil.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'outlook.con': 'outlook.com',
  'outlook.co': 'outlook.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com',
  'icloud.co': 'icloud.com',
};

const LOCAL_PART = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const DOMAIN_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD = /^[a-z]{2,24}$/;

export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export interface EmailCheck {
  ok: boolean;
  /** Temizlenmiş adres (ok ise dolu) */
  email: string;
  /** Kullanıcıya gösterilecek hata (ok değilse dolu) */
  message: string;
  suggestion?: string;
}

const bad = (message: string, suggestion?: string): EmailCheck => ({ ok: false, email: '', message, suggestion });

const INVALID_EMAIL = 'Geçerli bir e-posta adresi girin (örnek: ad@alanadi.com).';

/** Biçim kontrolü. Girişte de kullanılır; mevcut hiçbir geçerli adresi reddetmez. */
export const checkEmailFormat = (raw: string): EmailCheck => {
  const email = normalizeEmail(raw);
  if (!email || email.length > 254 || /\s/.test(email)) return bad(INVALID_EMAIL);

  const at = email.lastIndexOf('@');
  if (at < 1 || email.indexOf('@') !== at) return bad(INVALID_EMAIL);

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (local.length > 64 || !LOCAL_PART.test(local)) return bad(INVALID_EMAIL);

  const labels = domain.split('.');
  if (labels.length < 2 || !labels.every((l) => DOMAIN_LABEL.test(l)) || !TLD.test(labels[labels.length - 1])) {
    return bad(INVALID_EMAIL);
  }
  return { ok: true, email, message: '' };
};

/** Yeni kayıt için daha sıkı kontrol: biçim + geçici adresler + yazım hatası. */
export const checkSignupEmail = (raw: string): EmailCheck => {
  const format = checkEmailFormat(raw);
  if (!format.ok) return format;

  const [local, domain] = [format.email.slice(0, format.email.lastIndexOf('@')), format.email.slice(format.email.lastIndexOf('@') + 1)];

  const fixed = DOMAIN_TYPOS[domain];
  if (fixed) {
    const suggestion = `${local}@${fixed}`;
    return bad(`Adreste yazım hatası olabilir. Şunu mu demek istediniz: ${suggestion}`, suggestion);
  }

  const isDisposable = [...DISPOSABLE_DOMAINS].some((d) => domain === d || domain.endsWith(`.${d}`));
  if (isDisposable) {
    return bad('Geçici e-posta adresleriyle kayıt olunamaz. Lütfen kendi e-posta adresinizi kullanın.');
  }
  return format;
};

const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123', 'qwertyui',
  'abc12345', 'abcd1234', '1q2w3e4r', '11111111', '00000000', 'iloveyou1', 'sifre123', 'sifre1234',
  'parola123', 'a1234567', '123456789a', '123456abc', 'asdf1234', 'asdfghjk', 'qazwsx123', 'galatasaray1905',
  'fenerbahce1907', 'besiktas1903', 'diyet123', 'diyet1234',
]);

export const PASSWORD_HINT = `En az ${MIN_PASSWORD_LENGTH} karakter; içinde en az bir harf ve bir rakam olsun.`;

/** Yeni şifre kuralları. Yalnızca kayıtta ve şifre değiştirirken uygulanır, girişte uygulanmaz. */
export const checkNewPassword = (password: string, email = ''): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) return `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`;
  if (password.length > MAX_PASSWORD_LENGTH) return `Şifre en fazla ${MAX_PASSWORD_LENGTH} karakter olabilir.`;
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Şifrede en az bir harf ve bir rakam bulunmalıdır.';

  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower) || /^(.)\1+$/.test(password)) {
    return 'Bu şifre çok yaygın ve kolay tahmin edilir. Lütfen başka bir şifre seçin.';
  }

  const local = normalizeEmail(email).split('@')[0];
  if (local.length >= 4 && lower.includes(local)) return 'Şifre e-posta adresinizi içermemelidir.';
  return null;
};

// ---- Giriş denemesi sınırı (bu cihazda) ----
// Sunucu tarafındaki sınır Supabase'dedir; bu, aynı cihazdan art arda denemeyi yavaşlatır.

export const FREE_ATTEMPTS = 5;
const BASE_LOCK_MS = 30_000;
const MAX_LOCK_MS = 15 * 60_000;
const FORGET_AFTER_MS = 60 * 60_000;
const STORAGE_KEY = 'auth-login-attempts';

export interface AttemptState {
  failures: number;
  lockedUntil: number;
  lastFailure: number;
}

const EMPTY: AttemptState = { failures: 0, lockedUntil: 0, lastFailure: 0 };

/** Başarısız bir denemeden sonraki durum. 5. hatadan itibaren bekleme süresi her seferinde iki katına çıkar. */
export const nextAttemptState = (prev: AttemptState, now: number): AttemptState => {
  const base = now - prev.lastFailure > FORGET_AFTER_MS ? EMPTY : prev;
  const failures = base.failures + 1;
  const over = failures - FREE_ATTEMPTS;
  const lockedUntil = over >= 0 ? now + Math.min(BASE_LOCK_MS * 2 ** over, MAX_LOCK_MS) : 0;
  return { failures, lockedUntil, lastFailure: now };
};

export const remainingLockSeconds = (state: AttemptState, now: number): number =>
  Math.max(0, Math.ceil((state.lockedUntil - now) / 1000));

export const readAttempts = (): AttemptState => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (parsed && typeof parsed.failures === 'number' && typeof parsed.lockedUntil === 'number' && typeof parsed.lastFailure === 'number') {
      return parsed;
    }
  } catch {
    // bozuk kayıt: sıfırdan başla
  }
  return EMPTY;
};

export const recordFailedAttempt = (now = Date.now()): AttemptState => {
  const state = nextAttemptState(readAttempts(), now);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // depolama kapalıysa sınır yalnızca sunucuda kalır
  }
  return state;
};

export const clearAttempts = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // yok say
  }
};

export const formatWait = (seconds: number): string =>
  seconds >= 60 ? `${Math.ceil(seconds / 60)} dakika` : `${seconds} saniye`;

// ---- Hata mesajları ----
// Sunucunun ham hata metni kullanıcıya gösterilmez; hesap var/yok bilgisi de verilmez.

export type AuthErrorKind =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'already_registered'
  | 'weak_password'
  | 'same_password'
  | 'invalid_email'
  | 'signup_disabled'
  | 'rate_limited'
  | 'captcha'
  | 'reauth_needed'
  | 'network'
  | 'unknown';

export const classifyAuthError = (error: unknown): AuthErrorKind => {
  const e = (error ?? {}) as { message?: string; code?: string; status?: number; name?: string };
  const msg = (e.message || '').toLowerCase();
  const code = e.code || '';

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) return 'email_not_confirmed';
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return 'invalid_credentials';
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered') || msg.includes('already been registered')) return 'already_registered';
  if (code === 'same_password' || msg.includes('different from the old password')) return 'same_password';
  if (code === 'weak_password' || msg.includes('password should') || msg.includes('weak password')) return 'weak_password';
  if (code === 'reauthentication_needed' || msg.includes('reauthentication')) return 'reauth_needed';
  if (code === 'captcha_failed' || msg.includes('captcha')) return 'captcha';
  if (code === 'signup_disabled' || msg.includes('signups not allowed') || msg.includes('signup is disabled')) return 'signup_disabled';
  if (e.status === 429 || code.startsWith('over_') || msg.includes('rate limit') || msg.includes('for security purposes')) return 'rate_limited';
  if (code === 'email_address_invalid' || code === 'email_address_not_authorized' || code === 'validation_failed' || msg.includes('invalid email') || msg.includes('unable to validate email') || (msg.includes('email address') && msg.includes('invalid'))) return 'invalid_email';
  if (e.name === 'AuthRetryableFetchError' || msg.includes('failed to fetch') || msg.includes('network')) return 'network';
  return 'unknown';
};

const AUTH_MESSAGES: Record<AuthErrorKind, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  email_not_confirmed: 'E-posta adresiniz henüz onaylanmamış. Gelen kutunuzdaki onay bağlantısına dokunun.',
  already_registered: 'Bu e-posta adresiyle kayıt tamamlanamadı. Daha önce kaydolduysanız giriş yapın ya da "Şifremi Unuttum"u kullanın.',
  weak_password: `Şifre yeterince güçlü değil. ${PASSWORD_HINT}`,
  same_password: 'Yeni şifre mevcut şifrenizden farklı olmalıdır.',
  invalid_email: INVALID_EMAIL,
  signup_disabled: 'Kayıt şu anda kapalı.',
  rate_limited: 'Çok fazla deneme yapıldı. Lütfen birkaç dakika bekleyip yeniden deneyin.',
  captcha: 'Güvenlik doğrulaması tamamlanamadı. Sayfayı yenileyip yeniden deneyin.',
  reauth_needed: 'Güvenlik nedeniyle bu işlem için yeni bir sıfırlama bağlantısı gerekiyor. Giriş ekranından "Şifremi Unuttum"u kullanın.',
  network: 'Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.',
  unknown: 'Bir hata oluştu. Lütfen biraz sonra yeniden deneyin.',
};

export const authErrorMessage = (error: unknown): string => AUTH_MESSAGES[classifyAuthError(error)];
