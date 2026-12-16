import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCoachPrompt, resolveSummaryDate } from "./prompt.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const TONES = ['celebrate', 'nudge', 'warn'] as const;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401);
    }
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: authData, error: authError } = await supabaseClient.auth.getUser(authHeader.replace('Bearer ', ''));
    if (authError || !authData?.user) {
      return json({ error: 'Unauthorized' }, 401);
    }
    const userId = authData.user.id;

    const { stats } = await req.json();
    if (!stats || typeof stats !== 'object') {
      return json({ error: 'İstatistik verisi gerekli' }, 400);
    }

    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    if (!GEMINI_API_KEY) {
      return json({ error: 'GEMINI_API_KEY is not configured' }, 500);
    }

    const today = resolveSummaryDate(stats.localDate, new Date());
    const hour = typeof stats.localHour === 'number' && stats.localHour >= 0 && stats.localHour <= 23
      ? Math.floor(stats.localHour)
      : new Date().getHours();
    const prompt = buildCoachPrompt(stats, hour);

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
    const content = aiData.candidates?.[0]?.content?.parts?.find((p: any) => p.text && !p.thought)?.text || '{}';
    let parsed: any;
    try {
      parsed = JSON.parse(content.replace(/^```(?:json)?/, '').replace(/```$/, '').trim());
    } catch (e) {
      console.error('Failed to parse AI response:', e, content);
      return json({ error: 'Koç yanıtı okunamadı, tekrar deneyin.' });
    }

    const headline = typeof parsed.headline === 'string' ? parsed.headline.trim() : '';
    const message = typeof parsed.message === 'string' ? parsed.message.trim() : '';
    if (!headline || !message) {
      return json({ error: 'Koç yanıtı eksik geldi, tekrar deneyin.' });
    }
    const focus = typeof parsed.focus === 'string' ? parsed.focus.trim() : null;
    const tone = TONES.includes(parsed.tone) ? parsed.tone : 'nudge';

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: saved, error: saveError } = await supabaseAdmin
      .from('daily_summaries')
      .upsert(
        { user_id: userId, summary_date: today, headline, message, focus, tone, inputs: stats, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,summary_date' }
      )
      .select()
      .single();
    if (saveError) {
      console.error('Database save error:', saveError);
      throw new Error('Özet kaydedilemedi');
    }

    return json({ success: true, summary: saved });
  } catch (error) {
    console.error('Error in daily-coach function:', error);
    return json({ error: error instanceof Error ? error.message : 'Unknown error' }, 500);
  }
});
