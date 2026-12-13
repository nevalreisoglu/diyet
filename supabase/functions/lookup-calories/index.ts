import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Gram değeri: negatif olmayan sayı, tek ondalık; yoksa null
const toGrams = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
};

serve(async (req) => {
  console.log("[lookup-calories] Request received:", req.method, req.url);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    console.log("[lookup-calories] Auth header present:", !!authHeader, authHeader?.startsWith('Bearer '));

    if (!authHeader?.startsWith('Bearer ')) {
      console.error("[lookup-calories] Unauthorized - no Bearer token");
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace('Bearer ', '');
    const { data: authData, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !authData?.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = authData.user.id;
    const { foodName, correctedCalories, correctedProtein, correctedCarbs, correctedFat } = await req.json();

    // Önbelleğe makrolarla yazar; makro sütunları henüz eklenmemiş veritabanında yalnızca kaloriyi yazar
    const saveToCache = async (row: Record<string, unknown>, macros: Record<string, number | null>) => {
      const options = { onConflict: 'user_id,food_name_normalized' };
      let { error } = await supabaseClient.from('calorie_cache').upsert({ ...row, ...macros }, options);
      if (error && (error.code === '42703' || error.code === 'PGRST204')) {
        ({ error } = await supabaseClient.from('calorie_cache').upsert(row, options));
      }
      return error;
    };

    if (!foodName || typeof foodName !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Food name is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const normalized = foodName.trim().toLowerCase().replace(/\s+/g, ' ');

    // If user is submitting a correction, save to cache and return
    if (correctedCalories && typeof correctedCalories === 'number') {
      const upsertError = await saveToCache({
        user_id: userId,
        food_name: foodName.trim(),
        food_name_normalized: normalized,
        calories: correctedCalories,
        verified: true,
        source: 'user',
      }, { protein: toGrams(correctedProtein), carbs: toGrams(correctedCarbs), fat: toGrams(correctedFat) });

      if (upsertError) {
        console.error("Cache upsert error:", upsertError);
      }

      return new Response(
        JSON.stringify({ calories: correctedCalories, protein: toGrams(correctedProtein), carbs: toGrams(correctedCarbs), fat: toGrams(correctedFat), source: 'user', cached: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 1: Check cache for verified value
    const { data: cached } = await supabaseClient
      .from('calorie_cache')
      .select('*')
      .eq('user_id', userId)
      .eq('food_name_normalized', normalized)
      .maybeSingle();

    if (cached?.verified) {
      console.log(`Cache hit (verified) for "${foodName}": ${cached.calories}`);
      return new Response(
        JSON.stringify({ calories: cached.calories, protein: toGrams(cached.protein), carbs: toGrams(cached.carbs), fat: toGrams(cached.fat), source: cached.source, cached: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 2: AI lookup via Google Gemini
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ error: "AI servisi yapılandırılmamış. Lütfen değeri manuel girin." }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`AI lookup for: ${foodName} (user: ${userId})`);

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: {
        "x-goog-api-key": GEMINI_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Sen bir profesyonel beslenme uzmanı ve besin değeri veritabanısın. Kullanıcı sana bir yiyecek/içecek adı verecek ve sen USDA, Türk Gıda Kompozisyon veritabanı ve güvenilir beslenme kaynaklarına dayalı olarak o porsiyonun protein, karbonhidrat ve yağ gramlarını ve kalori değerini döndüreceksin.

KURALLAR:
1. Yanıtını SADECE aşağıdaki JSON formatında ver, başka hiçbir şey yazma.
2. Her zaman aynı yiyecek için tutarlı ve aynı değeri döndür.
3. Porsiyon belirtilmemişse aşağıdaki standart porsiyon boyutlarını kullan.
4. Türk mutfağına özel yemekleri iyi bil.

STANDART PORSİYON BOYUTLARI:
- Meyveler: 1 orta boy (yaklaşık 150g)
- Kuru meyveler: 30g (1 avuç)
- Et/tavuk/balık: 100g pişmiş
- Kıyma: 100g pişmiş
- Pilav: 150g pişmiş (1 porsiyon = ~1 su bardağı)
- Makarna: 150g pişmiş
- Bulgur: 150g pişmiş
- Ekmek: 1 dilim (30-35g)
- Yumurta: 1 adet büyük boy (60g)
- Süt: 200ml (1 su bardağı)
- Yoğurt: 200g (1 kase)
- Ayran: 200ml
- Peynir (beyaz): 30g (1 dilim)
- Peynir (kaşar): 30g (1 dilim)
- Zeytinyağı/tereyağı: 1 yemek kaşığı (14g)
- Zeytin: 5 adet orta boy
- Kuruyemiş: 30g (1 avuç)
- Çorba: 250ml (1 kase)
- Salata: 200g karışık (soslu)
- Çay: 200ml (şekersiz)
- Türk kahvesi: 65ml (1 fincan, şekersiz)

TÜRK YEMEKLERİ KALORİ REFERANSI (100g veya 1 porsiyon):
- Mercimek çorbası (1 kase): 150
- Kuru fasulye (1 porsiyon 200g): 180
- İmam bayıldı (1 porsiyon): 170
- Karnıyarık (1 adet): 250
- Lahmacun (1 adet): 270
- Pide (1/2 porsiyon peynirli): 350
- Döner (100g et): 220
- Köfte (2 adet, 100g): 220
- Mantı (1 porsiyon yoğurtlu): 350
- Börek (1 dilim sigara böreği): 150
- Su böreği (1 porsiyon): 300
- Simit: 280
- Poğaça (1 adet): 250
- Gözleme (1 adet peynirli): 300
- Menemen (1 porsiyon): 200
- Sucuklu yumurta (2 yumurta + 40g sucuk): 350
- Zeytinyağlı yaprak sarma (5 adet): 200
- Taze fasulye (1 porsiyon zeytinyağlı): 120
- Cacık (1 kase): 80
- Baklava (1 dilim): 250
- Künefe (1 porsiyon): 450
- Sütlaç (1 kase): 200
- Kazandibi (1 porsiyon): 220
- Lokum (2 adet): 100

Kullanıcı isteği: ${foodName}

Yanıt formatı (SADECE bu JSON'u döndür):
{
  "calories": <tam sayı>,
  "protein": <gram, sayı>,
  "carbs": <gram, sayı>,
  "fat": <gram, sayı>,
  "portion": "<porsiyon açıklaması>",
  "confidence": "<high|medium|low>"
}`
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[lookup-calories] Gemini HTTP error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "AI servisi şu an yoğun, lütfen tekrar deneyin." }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 400) {
        return new Response(
          JSON.stringify({ error: `Gemini 400 hatası: ${errorText.slice(0, 200)}` }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402 || response.status === 403) {
        return new Response(
          JSON.stringify({ error: "AI servisi şu an kullanılamıyor." }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: `Gemini ${response.status} hatası: ${errorText.slice(0, 200)}` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await response.json();
    console.log("[lookup-calories] Gemini raw response:", JSON.stringify(aiData).slice(0, 500));

    let calories: number | null = null;
    let portion = '';
    let confidence = 'medium';
    let macros: { protein: number | null; carbs: number | null; fat: number | null } = { protein: null, carbs: null, fat: null };

    const candidate = aiData.candidates?.[0];
    console.log("[lookup-calories] finishReason:", candidate?.finishReason, "parts count:", candidate?.content?.parts?.length);

    // Exclude thought parts (Gemini 2.5 thinking model outputs thought tokens separately)
    const textPart = candidate?.content?.parts?.find((part: any) => part.text && !part.thought);
    console.log("[lookup-calories] textPart found:", !!textPart, "text:", textPart?.text?.slice(0, 200));

    if (textPart?.text) {
      try {
        const jsonText = textPart.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(jsonText);
        calories = parsed.calories ?? null;
        macros = { protein: toGrams(parsed.protein), carbs: toGrams(parsed.carbs), fat: toGrams(parsed.fat) };
        portion = parsed.portion || '';
        confidence = parsed.confidence || 'medium';
        console.log("[lookup-calories] Parsed:", { calories, portion, confidence });
      } catch (e) {
        console.error("[lookup-calories] JSON parse failed:", e, "text:", textPart.text.slice(0, 300));
        // Fallback: extract first number from text
        const match = textPart.text.match(/\d+/);
        calories = match ? parseInt(match[0], 10) : null;
      }
    } else {
      console.error("[lookup-calories] No text part found. Full candidate:", JSON.stringify(candidate).slice(0, 500));
    }

    if (!calories || isNaN(calories)) {
      console.error("[lookup-calories] No valid calories extracted. calories =", calories);
      return new Response(
        JSON.stringify({ error: "Bu yiyecek için kalori belirlenemedi. Lütfen değeri manuel girin." }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`AI result for "${foodName}": ${calories} kcal (${portion}, confidence: ${confidence})`);

    // Save to cache (unverified)
    const cacheError = await saveToCache({
      user_id: userId,
      food_name: foodName.trim(),
      food_name_normalized: normalized,
      calories,
      verified: false,
      source: 'ai',
    }, macros);

    if (cacheError) {
      console.error("Cache save error:", cacheError);
    }

    return new Response(
      JSON.stringify({ calories, ...macros, portion, confidence, source: 'ai', cached: false }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error in lookup-calories:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
