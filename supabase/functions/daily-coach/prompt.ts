// Koç özetinin istemi. Saf fonksiyonlar: Deno'ya özgü hiçbir şey kullanmaz, uygulama testlerinden de çağrılır.

export interface CoachMealInput {
  label: string;
  /** Danışanın bu öğüne girdiği kayıtların adları */
  logged: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Listede bu öğün için satır varsa: kaç satır var, kaçı tutuldu */
  plan: { planned: number; done: number } | null;
}

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const MAX_MEALS = 8;
const MAX_FOODS_PER_MEAL = 12;

export type DayPhase = 'gece' | 'sabah' | 'öğlen' | 'ikindi' | 'akşam' | 'gece geç saat';

// Gece yarısından sonraki saatler "sabah" değildir: yeni gün başlamıştır ama kimse öğün beklemez
export const dayPhaseOf = (hour: number): DayPhase =>
  hour < 5 ? 'gece' : hour < 11 ? 'sabah' : hour < 15 ? 'öğlen' : hour < 19 ? 'ikindi' : hour < 22 ? 'akşam' : 'gece geç saat';

export const sanitizeMeals = (raw: unknown): CoachMealInput[] | null => {
  if (!Array.isArray(raw)) return null;
  return raw.slice(0, MAX_MEALS).flatMap((m: any) => {
    const label = text(m?.label, 40);
    if (!label) return [];
    const logged = Array.isArray(m.logged)
      ? m.logged.map((n: unknown) => text(n, 60)).filter(Boolean).slice(0, MAX_FOODS_PER_MEAL)
      : [];
    const planned = num(m.plan?.planned);
    return [{
      label,
      logged,
      calories: num(m.calories),
      protein: num(m.protein),
      carbs: num(m.carbs),
      fat: num(m.fat),
      plan: planned > 0 ? { planned, done: Math.min(num(m.plan?.done), planned) } : null,
    }];
  });
};

const mealLine = (m: CoachMealInput) => {
  if (m.logged.length === 0) {
    return `- ${m.label}: KAYIT YOK${m.plan ? ` (listede ${m.plan.planned} satır var)` : ''}`;
  }
  const macros = `P ${Math.round(m.protein)} · K ${Math.round(m.carbs)} · Y ${Math.round(m.fat)} g, ${Math.round(m.calories)} kcal`;
  const plan = !m.plan
    ? ''
    : m.plan.done === 0
    ? `; YEDİ ama listedeki ${m.plan.planned} satırdan farklı şeyler yedi`
    : `; listedeki ${m.plan.planned} satırın ${m.plan.done} tanesini tuttu`;
  return `- ${m.label}: YEDİ, ${m.logged.length} kayıt (${m.logged.join(', ')}); ${macros}${plan}`;
};

const macroLine = (stats: any) => {
  const m = stats.macros;
  if (!m || typeof m !== 'object') return '';
  const t = stats.macroTargets ?? {};
  const part = (label: string, key: string) => {
    const target = num(t[key]);
    return `${label} ${Math.round(num(m[key]))}${target > 0 ? ` / ${Math.round(target)}` : ''} g`;
  };
  return `- Makrolar (asıl ölçü bu): ${part('protein', 'protein')}, ${part('karbonhidrat', 'carbs')}, ${part('yağ', 'fat')}`;
};

export const buildCoachPrompt = (stats: any, hour: number): string => {
  const phase = dayPhaseOf(hour);
  const meals = sanitizeMeals(stats.meals);
  const mealsLogged = meals ? meals.filter((m) => m.logged.length > 0).length : num(stats.mealsLogged);

  const timeNote = phase === 'gece'
    ? 'Gece yarısı geçti, yeni gün daha yeni başladı. Kayıt olmaması normal; hiçbir öğün için "yemedin" deme, güne nasıl başlayacağına dair tek bir öneri ver.'
    : phase === 'gece geç saat' || phase === 'akşam'
    ? 'Gün bitmek üzere ya da bitti. Günü değerlendir; "henüz" ya da "daha yemedin" gibi günün sürdüğünü ima eden laflar etme. Öneriyi günün kalan az zamanı ya da yarın için ver.'
    : 'Gün henüz bitmedi; saatine göre sırası gelmemiş öğünleri eksik sayma.';

  const adherenceText = stats.adherence && num(stats.adherence.planned) > 0
    ? `- Diyet listesine uyum: listedeki ${stats.adherence.planned} satırın ${stats.adherence.done} tanesi tutuldu (%${stats.adherence.pct})`
    : '- Diyet listesi yüklenmemiş (uyum hesaplanamıyor)';

  const measurementText = stats.measurement
    ? `- Son ölçüm (${stats.measurement.measuredAt}): ${[
        stats.measurement.weightKg != null && `${stats.measurement.weightKg} kg${stats.measurement.weightDelta != null ? ` (${stats.measurement.weightDelta > 0 ? '+' : ''}${stats.measurement.weightDelta} kg)` : ''}`,
        stats.measurement.bodyFatPct != null && `%${stats.measurement.bodyFatPct} yağ${stats.measurement.bodyFatDelta != null ? ` (${stats.measurement.bodyFatDelta > 0 ? '+' : ''}${stats.measurement.bodyFatDelta})` : ''}`,
      ].filter(Boolean).join(', ')}`
    : '';

  const mealsText = meals && meals.length > 0
    ? `\nÖğün öğün bugünkü kayıtlar (tek doğru kaynak bu liste):\n${meals.map(mealLine).join('\n')}\n`
    : '';

  return `Sen samimi, kısa konuşan bir beslenme koçusun. Türkçe yaz, kullanıcıya "sen" diye hitap et. Saat ${hour}:00 (${phase}). ${timeNote}

Bugünün verileri:
${[
    macroLine(stats),
    `- Kalori (ikincil bilgi): ${num(stats.calories)} / ${num(stats.targetCalories)} kcal`,
    `- Su: ${num(stats.waterMl)} / ${num(stats.targetWaterMl)} ml`,
    `- Egzersiz: ${num(stats.exerciseMinutes)} dk`,
    `- Kahve: ${num(stats.coffee)} fincan, çay: ${num(stats.tea)} fincan`,
    `- Kayıt girilen öğün sayısı: ${mealsLogged}`,
    adherenceText,
    measurementText,
  ].filter(Boolean).join('\n')}
${mealsText}
Yanıtını SADECE şu JSON formatında ver:
{
  "headline": "en fazla 6 kelimelik başlık",
  "message": "2-3 kısa cümle: bugün iyi giden bir şey + dikkat edilmesi gereken bir şey, somut sayılarla",
  "focus": "TEK somut, yapılabilir öneri (1 cümle)",
  "tone": "celebrate | nudge | warn"
}

Kurallar:
- Yalnızca yukarıdaki verilere dayan; veride olmayan bir şeyi varsayma
- "YEDİ" yazan bir öğün için asla "yemedin", "atladın", "henüz yemedin" deme. Listeden farklı şeyler yemiş olması o öğünü yemediği anlamına gelmez; istersen listeden saptığını nazikçe söyle
- Yalnızca "KAYIT YOK" yazan öğünler için kayıt olmadığından söz edebilirsin
- Değerlendirmede önce makrolara (özellikle proteine) bak; kaloriyi en fazla kısaca an
- Genel laflar yerine verideki sayılara ve girilen yiyeceklere dayan
- Suçlayıcı olma; eksikleri fırsat gibi sun
- Hedefler büyük ölçüde tutmuşsa tone "celebrate"; gün ilerlediği halde hiç kayıt yoksa ya da hedefler çok aşılmışsa "warn"; aksi halde "nudge"`;
};

/** İstemcinin gönderdiği yerel tarih; sunucunun gününden en fazla bir gün sapabilir (saat dilimi farkı) */
export const resolveSummaryDate = (localDate: unknown, now: Date): string => {
  const serverDate = now.toISOString().split('T')[0];
  if (typeof localDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) return serverDate;
  const diff = Math.abs(Date.parse(`${localDate}T00:00:00Z`) - Date.parse(`${serverDate}T00:00:00Z`));
  return Number.isFinite(diff) && diff <= 86400000 ? localDate : serverDate;
};
