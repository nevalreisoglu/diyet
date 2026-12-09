import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildPushRequest, parseVapidKeys } from "./webpush.ts";

// Diyetisyen kaynaklı anlık bildirim (Web Push).
// - { action: 'key' }: abonelik için VAPID açık anahtarını döner (oturum gerekli).
// - { clientId, kind: 'plan' | 'note', date }: çağıran, danışanın aktif diyetisyeniyse danışanın
//   cihazlarına bildirim gönderir. Bildirim metni burada, sabit kalıplardan üretilir; istemciden metin alınmaz.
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

    const { clientId, kind, date } = body ?? {};
    if (typeof clientId !== 'string' || !UUID.test(clientId) || !KINDS.includes(kind) || typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
      return json({ error: 'Geçersiz istek' }, 400);
    }

    // Yalnızca danışanın aktif diyetisyeni bildirim gönderebilir
    const { data: allowed, error: allowedError } = await supabaseClient.rpc('is_dietitian_of', { p_client: clientId });
    if (allowedError || allowed !== true) return json({ error: 'Forbidden' }, 403);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

    const { data: subscriptions, error: subsError } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, keys')
      .eq('user_id', clientId);
    if (subsError) throw subsError;
    if (!subscriptions || subscriptions.length === 0) return json({ sent: 0, reason: 'no_subscription' });

    // Aynı danışana aynı gün için 10 dakikada en fazla bir bildirim
    const { data: claimed, error: claimError } = await admin.rpc('claim_push_slot', { p_user: clientId, p_topic: `plan:${date}` });
    if (claimError) throw claimError;
    if (claimed !== true) return json({ sent: 0, reason: 'throttled' });

    const message = buildMessage(kind, date);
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
