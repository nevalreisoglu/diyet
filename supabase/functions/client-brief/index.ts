import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Görüşme öncesi özet: diyetisyenin danışanını 30 saniyede hatırlaması için.
// Sayılar ve örüntü cümleleri kodda hesaplanıp hazır gelir; model yalnızca metni yazar.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const MAX_INSIGHTS = 12;
const MAX_ABOUT = 12;
const MAX_TEXT = 400;
const SEVERITY_LABELS: Record<string, string> = { high: 'öncelikli', medium: 'dikkat', low: 'bilgi', positive: 'güçlü yön' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Özet günde bir kez üretilir; "gün" Türkiye saatine göredir
const istanbulToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().split('T')[0];

const round1 = (n: number) => Math.round(n * 10) / 10;
const signed = (n: number, unit: string) => `${n > 0 ? '+' : ''}${round1(n)}${unit}`;

interface Measurement {
  measured_at: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  muscle_mass_kg: number | null;
}

const describeMeasurements = (rows: Measurement[], targetWeight: number | null): string[] => {
  const lines: string[] = [];
  const [latest, previous] = rows;
  if (!latest) return ['Kayıtlı vücut ölçümü yok.'];
  const fields: [keyof Measurement, string, string][] = [
    ['weight_kg', 'Kilo', ' kg'],
    ['body_fat_pct', 'Yağ oranı', '%'],
    ['muscle_mass_kg', 'Kas kütlesi', ' kg'],
  ];
  for (const [key, label, unit] of fields) {
    const value = latest[key];
    if (value === null || value === undefined) continue;
    const before = previous?.[key];
    const delta = before !== null && before !== undefined ? Number(value) - Number(before) : null;
    lines.push(`${label}: ${round1(Number(value))}${unit} (${latest.measured_at})${delta !== null ? `; önceki ölçüme (${previous!.measured_at}) göre ${signed(delta, unit)}` : ''}`);
  }
  if (targetWeight !== null && latest.weight_kg !== null) {
    lines.push(`Hedef kilo: ${round1(targetWeight)} kg; hedefe kalan ${round1(Math.abs(Number(latest.weight_kg) - targetWeight))} kg`);
  }
  return lines.length > 0 ? lines : ['Kayıtlı vücut ölçümü yok.'];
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
    const dietitianId = authData.user.id;

    const body = await req.json().catch(() => null);
    const clientId = typeof body?.clientId === 'string' ? body.clientId : '';
    if (!UUID.test(clientId)) return json({ error: 'Danışan gerekli' }, 400);

    // Yalnızca kendi aktif danışanı için özet üretilebilir
    const { data: allowed, error: linkError } = await supabaseClient.rpc('is_dietitian_of', { p_client: clientId });
    if (linkError) throw linkError;
    if (allowed !== true) return json({ error: 'Bu danışana erişiminiz yok' }, 403);

    const today = istanbulToday();
    const { data: existing, error: existingError } = await supabaseClient
      .from('client_briefs')
      .select('id, brief, questions, brief_date, created_at')
      .eq('dietitian_id', dietitianId)
      .eq('client_id', clientId)
      .eq('brief_date', today)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing) return json({ success: true, brief: existing, cached: true });

    const insights: { text: string; severity: string }[] = (Array.isArray(body?.insights) ? body.insights : [])
      .filter((i: unknown) => !!i && typeof (i as { text?: unknown }).text === 'string' && (i as { text: string }).text.trim())
      .slice(0, MAX_INSIGHTS)
      .map((i: { text: string; severity?: unknown }) => ({
        text: i.text.trim().slice(0, MAX_TEXT),
        severity: typeof i.severity === 'string' && i.severity in SEVERITY_LABELS ? i.severity : 'low',
      }));
    if (insights.length === 0) return json({ error: 'Özet için henüz yeterli kayıt yok' }, 400);

    // Danışanın kendi ağzından: tanışma formu ve son haftaların "en zorlandığım öğün" yanıtları (hazır cümleler)
    const about: string[] = (Array.isArray(body?.about) ? body.about : [])
      .filter((line: unknown): line is string => typeof line === 'string' && !!line.trim())
      .slice(0, MAX_ABOUT)
      .map((line: string) => line.trim().slice(0, MAX_TEXT));

    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    if (!GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY is not configured' }, 500);

    // Ölçümler danışanın oturumuyla değil diyetisyenin yetkisiyle (RLS) okunur
    const [{ data: measurements }, { data: profile }] = await Promise.all([
      supabaseClient
        .from('body_measurements')
        .select('measured_at, weight_kg, body_fat_pct, muscle_mass_kg')
        .eq('user_id', clientId)
        .order('measured_at', { ascending: false })
        .limit(2),
      supabaseClient.from('profiles').select('target_weight_kg').eq('user_id', clientId).maybeSingle(),
    ]);
    const targetWeight = profile?.target_weight_kg != null ? Number(profile.target_weight_kg) : null;
    const measurementLines = describeMeasurements((measurements ?? []) as Measurement[], targetWeight);

    const prompt = `Sen deneyimli bir diyetisyenin asistanısın. Diyetisyen birazdan danışanıyla görüşecek; ona danışanı 30 saniyede hatırlatacak bir özet yaz. Türkçe yaz, diyetisyene hitap et ("danışanınız" de), danışanın adını kullanma.

Son 28 günün kayıtlarından kodla çıkarılmış örüntüler (sayılar kesindir, değiştirme):
${insights.map((i) => `- [${SEVERITY_LABELS[i.severity]}] ${i.text}`).join('\n')}

Son ölçümler:
${measurementLines.map((l) => `- ${l}`).join('\n')}

${about.length > 0 ? `
Danışanın kendi söyledikleri (tanışma formu ve haftalık yanıtlar):
${about.map((l) => `- ${l}`).join('\n')}
` : ''}
Yanıtını SADECE şu JSON formatında ver:
{
  "brief": "4-5 cümlelik görüşme öncesi özet",
  "questions": ["danışana sorulabilecek birinci soru", "ikinci soru"]
}

Kurallar:
- Yalnızca yukarıdaki bilgilere dayan; yeni sayı, tanı ya da varsayım üretme
- Sayıları verildiği gibi kullan, yuvarlama ya da yeniden hesaplama yapma
- Önce en önemli örüntüyü söyle, bir güçlü yöne de yer ver
- Danışanın kendi söyledikleri varsa örüntülerle ilişkilendir; söylemediği bir nedeni ona atfetme
- Sorular açık uçlu olsun, davranışın nedenini anlamaya yönelsin, suçlayıcı olmasın
- Tıbbi tanı koyma, hastalık ya da ilaçtan söz etme
- Tam olarak 2 soru yaz`;

    const aiResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': GEMINI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        generationConfig: { responseMimeType: 'application/json' },
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      const userMessage = aiResponse.status === 429
        ? 'Günlük AI kotası doldu ya da çok sık istek gönderildi. Biraz sonra tekrar deneyin.'
        : aiResponse.status === 401 || aiResponse.status === 403
        ? 'API anahtarı geçersiz. Lütfen GEMINI_API_KEY kontrol edin.'
        : 'AI servisi geçici hata döndürdü. Lütfen tekrar deneyin.';
      return json({ error: userMessage });
    }

    const aiData = await aiResponse.json();
    const content = aiData.candidates?.[0]?.content?.parts?.find((p: { text?: string; thought?: boolean }) => p.text && !p.thought)?.text || '{}';
    let parsed: { brief?: unknown; questions?: unknown };
    try {
      parsed = JSON.parse(content.replace(/^```(?:json)?/, '').replace(/```$/, '').trim());
    } catch (e) {
      console.error('Failed to parse AI response:', e, content);
      return json({ error: 'Özet okunamadı, tekrar deneyin.' });
    }

    const brief = typeof parsed.brief === 'string' ? parsed.brief.trim() : '';
    const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
      .filter((q): q is string => typeof q === 'string' && !!q.trim())
      .map((q) => q.trim())
      .slice(0, 2);
    if (!brief) return json({ error: 'Özet eksik geldi, tekrar deneyin.' });

    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: saved, error: saveError } = await supabaseAdmin
      .from('client_briefs')
      .upsert(
        { dietitian_id: dietitianId, client_id: clientId, brief_date: today, brief, questions, inputs: { insights, about, measurements: measurementLines } },
        { onConflict: 'dietitian_id,client_id,brief_date', ignoreDuplicates: true }
      )
      .select('id, brief, questions, brief_date, created_at')
      .maybeSingle();
    if (saveError) {
      console.error('Database save error:', saveError);
      throw new Error('Özet kaydedilemedi');
    }
    // Aynı anda iki istek geldiyse ilk kaydedilen geçerlidir
    if (!saved) {
      const { data: winner } = await supabaseAdmin
        .from('client_briefs')
        .select('id, brief, questions, brief_date, created_at')
        .eq('dietitian_id', dietitianId)
        .eq('client_id', clientId)
        .eq('brief_date', today)
        .maybeSingle();
      return json({ success: true, brief: winner, cached: true });
    }

    return json({ success: true, brief: saved, cached: false });
  } catch (error) {
    console.error('Error in client-brief function:', error);
    return json({ error: error instanceof Error ? error.message : 'Unknown error' }, 500);
  }
});
