import { describe, expect, it } from 'vitest';
import { createECDH, createDecipheriv, hkdfSync, randomBytes, webcrypto } from 'node:crypto';
import { detectPushSupport, firstNotifiableDate, isIOSDevice, shouldNotifyForDate, urlBase64ToUint8Array, PushEnvironment } from './push';
import { b64urlToBytes, buildPushRequest, bytesToB64url, parseVapidKeys } from '../../supabase/functions/send-push/webpush';

const env = (patch: Partial<PushEnvironment> = {}): PushEnvironment => ({
  isNative: false, hasServiceWorker: true, hasPushManager: true, hasNotification: true, isIOS: false, isStandalone: false, ...patch,
});

describe('detectPushSupport', () => {
  it('Android/masaüstü tarayıcıda desteklenir', () => {
    expect(detectPushSupport(env())).toBe('supported');
  });
  it('iOS Safari sekmesinde kurulum ister', () => {
    expect(detectPushSupport(env({ isIOS: true, hasPushManager: false }))).toBe('ios-needs-install');
  });
  it('ana ekrana eklenmiş iOS uygulamasında desteklenir', () => {
    expect(detectPushSupport(env({ isIOS: true, isStandalone: true }))).toBe('supported');
  });
  it('ana ekrana eklenmiş ama eski iOS sürümünde desteklenmez', () => {
    expect(detectPushSupport(env({ isIOS: true, isStandalone: true, hasPushManager: false }))).toBe('unsupported');
  });
  it('mağaza uygulamasında web push yoktur', () => {
    expect(detectPushSupport(env({ isNative: true }))).toBe('native');
  });
  it('servis çalışanı ya da bildirim desteği yoksa desteklenmez', () => {
    expect(detectPushSupport(env({ hasServiceWorker: false }))).toBe('unsupported');
    expect(detectPushSupport(env({ hasNotification: false }))).toBe('unsupported');
  });
});

describe('isIOSDevice', () => {
  it('iPhone ve masaüstü kipindeki iPad tanınır', () => {
    expect(isIOSDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone', 5)).toBe(true);
    expect(isIOSDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe(true);
  });
  it('Mac ve Android iOS sayılmaz', () => {
    expect(isIOSDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe(false);
    expect(isIOSDevice('Mozilla/5.0 (Linux; Android 14)', 'Linux armv8l', 5)).toBe(false);
  });
});

describe('bildirim günü', () => {
  it('geçmiş günler bildirilmez, bugün ve sonrası bildirilir', () => {
    expect(shouldNotifyForDate('2026-12-08', '2026-12-09')).toBe(false);
    expect(shouldNotifyForDate('2026-12-09', '2026-12-09')).toBe(true);
    expect(shouldNotifyForDate('2026-12-10', '2026-12-09')).toBe(true);
  });
  it('çok günlü işlemde bildirilecek ilk gün seçilir', () => {
    expect(firstNotifiableDate(['2026-12-12', '2026-12-07', '2026-12-10'], '2026-12-09')).toBe('2026-12-10');
    expect(firstNotifiableDate(['2026-12-01', '2026-12-02'], '2026-12-09')).toBeNull();
    expect(firstNotifiableDate([], '2026-12-09')).toBeNull();
  });
});

describe('urlBase64ToUint8Array', () => {
  it('dolgusuz base64url değerini baytlara çevirir', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID_-8'))).toEqual([1, 2, 3, 255, 239]);
  });
});

// RFC 8291 çözücüsü (alıcı taraf): göndericinin ürettiği gövdeyi abonenin özel anahtarıyla açar
const decrypt = (body: Uint8Array, ua: ReturnType<typeof createECDH>, auth: Buffer) => {
  const buf = Buffer.from(body);
  const salt = buf.subarray(0, 16);
  const idLen = buf[20];
  const asPublic = buf.subarray(21, 21 + idLen);
  const ciphertext = buf.subarray(21 + idLen);
  const shared = ua.computeSecret(asPublic);
  const ikm = Buffer.from(hkdfSync('sha256', shared, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const decipher = createDecipheriv('aes-128-gcm', cek, nonce);
  decipher.setAuthTag(ciphertext.subarray(ciphertext.length - 16));
  const plain = Buffer.concat([decipher.update(ciphertext.subarray(0, ciphertext.length - 16)), decipher.final()]);
  return { text: plain.subarray(0, plain.length - 1).toString('utf8'), delimiter: plain[plain.length - 1], recordSize: buf.readUInt32BE(16) };
};

describe('web push isteği (send-push)', () => {
  const makeVapid = async () => {
    const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await webcrypto.subtle.exportKey('jwk', pair.privateKey);
    const raw = new Uint8Array(await webcrypto.subtle.exportKey('raw', pair.publicKey));
    return { pair, jwk, raw };
  };

  it('açık anahtarı özel JWK\'dan doğru türetir; bozuk anahtarı reddeder', async () => {
    const { jwk, raw } = await makeVapid();
    expect(parseVapidKeys(JSON.stringify(jwk))?.publicKey).toBe(bytesToB64url(raw));
    expect(parseVapidKeys(undefined)).toBeNull();
    expect(parseVapidKeys('bozuk')).toBeNull();
    expect(parseVapidKeys(JSON.stringify({ ...jwk, d: undefined }))).toBeNull();
    expect(parseVapidKeys(JSON.stringify({ ...jwk, crv: 'P-384' }))).toBeNull();
  });

  it('ileti abonenin anahtarıyla açılır, VAPID imzası doğrulanır', async () => {
    const { pair, jwk } = await makeVapid();
    const vapid = parseVapidKeys(JSON.stringify(jwk))!;
    const ua = createECDH('prime256v1');
    ua.generateKeys();
    const auth = randomBytes(16);
    const payload = { title: 'Planınız güncellendi', body: 'Diyetisyeniniz bugün için planınızı güncelledi.', url: '/' };
    const request = await buildPushRequest(
      vapid,
      { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } },
      payload,
      { subject: 'mailto:test@example.com' },
    );

    expect(request.headers['Content-Encoding']).toBe('aes128gcm');
    expect(request.headers.TTL).toBe('43200');
    const opened = decrypt(request.body, ua, auth);
    expect(JSON.parse(opened.text)).toEqual(payload);
    expect(opened.delimiter).toBe(2);
    expect(opened.recordSize).toBe(4096);

    const match = /^vapid t=([^,]+), k=(.+)$/.exec(request.headers.Authorization)!;
    expect(match[2]).toBe(vapid.publicKey);
    const [header, claims, signature] = match[1].split('.');
    const valid = await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, b64urlToBytes(signature), Buffer.from(`${header}.${claims}`));
    expect(valid).toBe(true);
    const parsed = JSON.parse(Buffer.from(claims, 'base64url').toString());
    expect(parsed.aud).toBe('https://fcm.googleapis.com');
    expect(parsed.sub).toBe('mailto:test@example.com');
    expect(parsed.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('geçersiz abone anahtarında hata verir', async () => {
    const { jwk } = await makeVapid();
    const vapid = parseVapidKeys(JSON.stringify(jwk))!;
    await expect(buildPushRequest(vapid, { endpoint: 'https://x.example/a', keys: { p256dh: 'AAAA', auth: 'AAAA' } }, {}, { subject: 'mailto:a@b.c' })).rejects.toThrow();
  });
});
