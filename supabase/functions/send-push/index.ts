import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildPushRequest, parseVapidKeys } from "./webpush.ts";

// Diyetisyen kaynaklı anlık bildirim (Web Push).
// - { action: 'key' }: abonelik için VAPID açık anahtarını döner (oturum gerekli).
// - { kind: 'message', recipientId }: aralarında aktif bağ olan iki taraftan biri diğerine "yeni mesaj" bildirimi gönderir.
// - { clientId, kind: 'plan' | 'note', date }: çağıran, danışanın aktif diyetisyeniyse danışanın
//   cihazlarına bildirim gönderir. Bildirim metni burada, sabit kalıplardan üretilir; istemciden metin alınmaz.
// - { kind: 'consent_withdrawn' }: rızasını az önce geri alan danışan, diyetisyenine "bir danışanınız rızasını geri aldı" bildirimi gönderir.
// Gizli değişkenler: VAPID_PRIVATE_JWK (zorunlu), VAPID_SUBJECT (isteğe bağlı, "mailto:..." ).

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = ['plan', 'note'] as const;
type Kind = typeof KINDS[number];

const PLAN_THROTTLE_SECONDS = 10 * 60;
// Art arda yazılan mesajlar tek bildirim olur
const MESSAGE_THROTTLE_SECONDS = 60;
// Rıza geri alma bildirimi yalnızca geri almadan hemen sonra, bir kez gönderilir
const CONSENT_WITHDRAWN_WINDOW_SECONDS = 5 * 60;

const istanbulToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().split('T')[0];

const dayLabel = (date: string) =>
  date === istanbulToday()
    ? 'bugün'
    : new Date(`${date}T00:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const buildMessage = (kind: Kind, date: string) => {
  const day = dayLabel(date);
  return kind === 'note'
    ? { title: 'Diyetisyeninizden not var', body: `Diyetisyeniniz ${day} için not yazdı.`, url: '/', tag: `plan-${date}` }
    : { title: 'Planınız güncellendi', body: `Diyetisyeniniz ${day} için planınızı güncelledi.`, url: '/', tag: `plan-${date}` };
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: authData, error: authError } = await supabaseClient.auth.getUser(authHeader.replace('Bearer ', ''));
    if (authError || !authData?.user) return json({ error: 'Unauthorized' }, 401);

    const vapid = parseVapidKeys(Deno.env.get('VAPID_PRIVATE_JWK'));
    if (!vapid) return json({ error: 'not_configured' }, 503);

    const body = await req.json().catch(() => ({}));
    if (body?.action === 'key') return json({ publicKey: vapid.publicKey });

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const callerId = authData.user.id;

    let recipientId: string;
    let message: { title: string; body: string; url: string; tag: string };
    let topic: string;
    let throttleSeconds: number;

    if (body?.kind === 'consent_withdrawn') {
      // KVKK: danışan rızasını geri aldı. Alıcı istemciden alınmaz; az önce geri alınan rıza kaydındaki diyetisyendir.
      const since = new Date(Date.now() - CONSENT_WITHDRAWN_WINDOW_SECONDS * 1000).toISOString();
      const { data: withdrawn, error: withdrawnError } = await admin
        .from('consents')
        .select('dietitian_id')
        .eq('client_id', callerId)
        .gte('withdrawn_at', since)
        .not('dietitian_id', 'is', null)
        .limit(1);
      if (withdrawnError || !withdrawn || withdrawn.length === 0) return json({ error: 'Forbidden' }, 403);
      recipientId = withdrawn[0].dietitian_id;
      message = { title: 'Rıza geri alındı', body: 'Bir danışanınız rızasını geri aldı.', url: '/dietitian', tag: `consent-${callerId}` };
      topic = `consent:${callerId}`;
      throttleSeconds = CONSENT_WITHDRAWN_WINDOW_SECONDS;
    } else if (body?.kind === 'message') {
      // Yeni mesaj: iki yönde de gider; aralarında aktif bağ olmalı. Mesajın içeriği bildirime konmaz.
      recipientId = body.recipientId;
      if (typeof recipientId !== 'string' || !UUID.test(recipientId) || recipientId === callerId) return json({ error: 'Geçersiz istek' }, 400);
      const { data: links, error: linkError } = await supabaseClient
        .from('dietitian_clients')
        .select('dietitian_id, client_id')
        .eq('status', 'active')
        .or(`and(dietitian_id.eq.${callerId},client_id.eq.${recipientId}),and(dietitian_id.eq.${recipientId},client_id.eq.${callerId})`)
        .limit(1);
      if (linkError || !links || links.length === 0) return json({ error: 'Forbidden' }, 403);
      if (links[0].dietitian_id === callerId) {
        message = { title: 'Yeni mesaj', body: 'Diyetisyeniniz size mesaj gönderdi.', url: '/messages', tag: `message-${callerId}` };
      } else {
        const { data: profile } = await admin.from('profiles').select('display_name').eq('user_id', callerId).maybeSingle();
        const name = typeof profile?.display_name === 'string' && profile.display_name.trim() ? profile.display_name.trim().slice(0, 60) : 'Bir danışanınız';
        message = { title: 'Yeni mesaj', body: `${name} size mesaj gönderdi.`, url: `/dietitian/client/${callerId}?tab=messages`, tag: `message-${callerId}` };
      }
      topic = `message:${callerId}`;
      throttleSeconds = MESSAGE_THROTTLE_SECONDS;
    } else {
      const { clientId, kind, date } = body ?? {};
      if (typeof clientId !== 'string' || !UUID.test(clientId) || !KINDS.includes(kind) || typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
        return json({ error: 'Geçersiz istek' }, 400);
      }
      // Yalnızca danışanın aktif diyetisyeni plan/not bildirimi gönderebilir
      const { data: allowed, error: allowedError } = await supabaseClient.rpc('is_dietitian_of', { p_client: clientId });
      if (allowedError || allowed !== true) return json({ error: 'Forbidden' }, 403);
      recipientId = clientId;
      message = buildMessage(kind, date);
      // Aynı danışana aynı gün için 10 dakikada en fazla bir bildirim
      topic = `plan:${date}`;
      throttleSeconds = PLAN_THROTTLE_SECONDS;
    }

    const { data: subscriptions, error: subsError } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, keys')
      .eq('user_id', recipientId);
    if (subsError) throw subsError;
    if (!subscriptions || subscriptions.length === 0) return json({ sent: 0, reason: 'no_subscription' });

    let { data: claimed, error: claimError } = await admin.rpc('claim_push_slot_within', { p_user: recipientId, p_topic: topic, p_seconds: throttleSeconds });
    // Süre parametreli işlev henüz eklenmemiş veritabanında plan bildirimi eski (10 dk) işlevle çalışmaya devam eder
    if (claimError && body?.kind !== 'message') {
      ({ data: claimed, error: claimError } = await admin.rpc('claim_push_slot', { p_user: recipientId, p_topic: topic }));
    }
    if (claimError) throw claimError;
    if (claimed !== true) return json({ sent: 0, reason: 'throttled' });

    const subject = Deno.env.get('VAPID_SUBJECT') || Deno.env.get('SUPABASE_URL')!;
    let sent = 0;
    const stale: string[] = [];
    await Promise.all(subscriptions.map(async (sub) => {
      try {
        const request = await buildPushRequest(
          vapid,
          { endpoint: sub.endpoint, keys: sub.keys as { p256dh: string; auth: string } },
          message,
          { subject, ttlSeconds: 12 * 60 * 60, urgency: 'normal' },
        );
        const response = await fetch(request.endpoint, { method: 'POST', headers: request.headers, body: request.body });
        if (response.ok) sent++;
        // Abonelik artık geçerli değil: kayıt silinir
        else if (response.status === 404 || response.status === 410) stale.push(sub.id);
        else console.error('Push rejected:', response.status, await response.text().catch(() => ''));
      } catch (error) {
        console.error('Push failed:', error);
      }
    }));
    if (stale.length > 0) await admin.from('push_subscriptions').delete().in('id', stale);

    return json({ sent, removed: stale.length });
  } catch (error) {
    console.error('send-push error:', error);
    return json({ error: 'Bildirim gönderilemedi' }, 500);
  }
});
