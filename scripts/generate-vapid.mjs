// Anlık bildirim için VAPID anahtarı üretir. Çıktıdaki tek satırı Supabase'de
// VAPID_PRIVATE_JWK gizli değişkeni olarak kaydedin; başka yerde paylaşmayın.
// Çalıştırma: node scripts/generate-vapid.mjs
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
console.log(JSON.stringify({ kty, crv, x, y, d }));
