// Web Push isteği üretir: RFC 8291 (aes128gcm ileti şifreleme) + RFC 8292 (VAPID).
// Yalnızca standart Web Crypto kullanır; Deno (edge fonksiyonu) ve Node (testler) üzerinde aynı çalışır.

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface VapidKeys {
  privateJWK: JsonWebKey;
  /** Sıkıştırılmamış P-256 noktası (65 bayt), base64url */
  publicKey: string;
}

const encoder = new TextEncoder();

export const b64urlToBytes = (value: string): Uint8Array => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const bytesToB64url = (bytes: Uint8Array): string => {
  let raw = '';
  for (const b of bytes) raw += String.fromCharCode(b);
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
};

/** Özel JWK'dan VAPID anahtarlarını okur; açık anahtar x ve y'den türetilir. Geçersizse null. */
export const parseVapidKeys = (raw: string | undefined | null): VapidKeys | null => {
  if (!raw) return null;
  try {
    const jwk = JSON.parse(raw);
    if (jwk?.kty !== 'EC' || jwk?.crv !== 'P-256' || typeof jwk.x !== 'string' || typeof jwk.y !== 'string' || typeof jwk.d !== 'string') return null;
    const x = b64urlToBytes(jwk.x);
    const y = b64urlToBytes(jwk.y);
    if (x.length !== 32 || y.length !== 32) return null;
    return {
      privateJWK: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d },
      publicKey: bytesToB64url(concat(Uint8Array.of(4), x, y)),
    };
  } catch {
    return null;
  }
};

const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number) => {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
};

/** RFC 8291: iletiyi abonenin anahtarlarıyla şifreler (tek kayıt, aes128gcm). */
export const encryptPayload = async (target: PushTarget, plaintext: Uint8Array): Promise<Uint8Array> => {
  const uaPublic = b64urlToBytes(target.keys.p256dh);
  const authSecret = b64urlToBytes(target.keys.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error('Geçersiz abonelik anahtarı');

  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));

  const ikm = await hkdf(authSecret, shared, concat(encoder.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // 0x02: son kaydın sınırlayıcısı
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, concat(plaintext, Uint8Array.of(2))));

  // Başlık: salt(16) | kayıt boyu(4) | anahtar uzunluğu(1) | gönderen açık anahtarı(65)
  const recordSize = Uint8Array.of(0, 0, 0x10, 0);
  return concat(salt, recordSize, Uint8Array.of(asPublic.length), asPublic, ciphertext);
};

/** RFC 8292: itme servisine kimliğimizi kanıtlayan imzalı belirteç. */
export const vapidAuthorization = async (vapid: VapidKeys, endpoint: string, subject: string, now = Date.now()): Promise<string> => {
  const header = bytesToB64url(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = bytesToB64url(encoder.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 60 * 60,
    sub: subject,
  })));
  const key = await crypto.subtle.importKey('jwk', vapid.privateJWK, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(`${header}.${claims}`)));
  return `vapid t=${header}.${claims}.${bytesToB64url(signature)}, k=${vapid.publicKey}`;
};

export interface PushRequest {
  endpoint: string;
  headers: Record<string, string>;
  body: Uint8Array;
}

export const buildPushRequest = async (
  vapid: VapidKeys,
  target: PushTarget,
  payload: unknown,
  options: { subject: string; ttlSeconds?: number; urgency?: 'very-low' | 'low' | 'normal' | 'high' },
): Promise<PushRequest> => {
  const body = await encryptPayload(target, encoder.encode(JSON.stringify(payload)));
  return {
    endpoint: target.endpoint,
    headers: {
      Authorization: await vapidAuthorization(vapid, target.endpoint, options.subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(options.ttlSeconds ?? 12 * 60 * 60),
      Urgency: options.urgency ?? 'normal',
    },
    body,
  };
};
