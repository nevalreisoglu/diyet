// Demo videosunun örnek verileri. Buradaki tüm kişiler, ölçümler ve kayıtlar uydurmadır.
import { randomUUID } from 'node:crypto';

export const CLIENT = '11111111-1111-4111-8111-111111111111';
export const DIETITIAN = '22222222-2222-4222-8222-222222222222';
const OTHERS = [
  { id: '33333333-3333-4333-8333-333333333331', name: 'Mert Yıldız', w: 92.4, t: 84, kcal: 2000 },
  { id: '33333333-3333-4333-8333-333333333332', name: 'Zeynep Arslan', w: 66.1, t: 60, kcal: 1500 },
  { id: '33333333-3333-4333-8333-333333333333', name: 'Can Öztürk', w: 81.0, t: 78, kcal: 2200 },
];

export const USERS = {
  [CLIENT]: { email: 'elif@example.com' },
  [DIETITIAN]: { email: 'deniz@example.com' },
};

const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const weekday = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
const mondayOf = (d) => addDays(d, -((weekday(d) + 6) % 7));
// Saatler İstanbul'a göre yazılır (UTC+3)
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`;

const F = (name, calories, protein, carbs, fat) => ({ name, calories, protein, carbs, fat });
const PLAN = {
  breakfast: [F('Haşlanmış yumurta (2 adet)', 140, 12, 1, 10), F('Beyaz peynir (30 g)', 80, 5, 1, 6), F('Tam buğday ekmeği (1 dilim)', 70, 3, 13, 1), F('Domates, salatalık, yeşillik', 30, 1, 6, 0)],
  snack1: [F('Elma (1 orta boy)', 80, 0, 21, 0), F('Çiğ badem (10 adet)', 70, 3, 2, 6)],
  lunchA: [F('Izgara tavuk göğsü (120 g)', 200, 37, 0, 4), F('Bulgur pilavı (4 yemek kaşığı)', 110, 3, 23, 1), F('Mevsim salata (zeytinyağlı)', 90, 1, 7, 7), F('Yoğurt (1 kase)', 90, 5, 7, 5)],
  lunchB: [F('Kuru fasulye (1 porsiyon)', 220, 13, 30, 5), F('Bulgur pilavı (4 yemek kaşığı)', 110, 3, 23, 1), F('Mevsim salata (zeytinyağlı)', 90, 1, 7, 7), F('Ayran (1 su bardağı)', 70, 4, 5, 4)],
  snack2: [F('Kefir (1 su bardağı)', 110, 7, 9, 5), F('Ceviz (2 tam)', 50, 1, 1, 5)],
  dinnerA: [F('Mercimek çorbası (1 kase)', 150, 9, 22, 3), F('Fırında somon (120 g)', 250, 25, 0, 16), F('Zeytinyağlı taze fasulye (4 yemek kaşığı)', 90, 2, 9, 5)],
  dinnerB: [F('Sebze çorbası (1 kase)', 90, 3, 14, 2), F('Izgara köfte (4 adet)', 240, 20, 4, 16), F('Közlenmiş sebze', 80, 2, 10, 4), F('Cacık (1 kase)', 70, 4, 5, 4)],
};
const OFF = {
  simit: F('Simit', 280, 9, 55, 3), kasar: F('Kaşar peyniri (2 dilim)', 140, 9, 1, 11), menemen: F('Menemen', 210, 11, 8, 15),
  lahmacun: F('Lahmacun (2 adet)', 420, 18, 56, 14), pide: F('Kıymalı pide (1 porsiyon)', 520, 24, 62, 19),
  gofret: F('Çikolatalı gofret', 190, 2, 23, 10), cay: F('Bisküvi (3 adet)', 120, 2, 18, 5),
};
const TIMES = { breakfast: '07:45', snack1: '10:30', lunch: '12:50', snack2: '16:10', dinner: '19:25', snack3: '22:40' };

export const buildSeed = (today) => {
  const db = {
    profiles: [], dietitian_clients: [], dietitian_invites: [], plan_days: [], plan_items: [], meals: [], food_items: [],
    water_intake: [], exercise_log: [], beverage_intake: [], body_measurements: [], daily_summaries: [], client_briefs: [],
    client_intake: [], weekly_checkins: [], messages: [], custom_foods: [], meal_schedules: [], food_equivalents: [],
    plan_templates: [], plan_template_items: [], progress_reports: [], push_subscriptions: [], subscriptions: [], consents: [],
    _overview: {},
  };
  const profile = (user_id, display_name, role, extra = {}) => db.profiles.push({
    id: randomUUID(), user_id, display_name, role, created_at: at(addDays(today, -60), '09:00'), updated_at: at(today, '09:00'),
    age: null, gender: null, height_cm: null, activity_level: 'moderate', contact_info: null, current_weight_kg: null, target_weight_kg: null,
    target_calories: null, target_water_ml: null, target_protein_g: null, target_carbs_g: null, target_fat_g: null, weight_goal_weeks: null, ...extra,
  });
  profile(CLIENT, 'Elif Kaya', 'client', { age: 34, gender: 'female', height_cm: 165, activity_level: 'light', current_weight_kg: 74.3, target_weight_kg: 68, target_calories: 1700, target_water_ml: 2500, target_protein_g: 110, target_carbs_g: 170, target_fat_g: 70, weight_goal_weeks: 16 });
  profile(DIETITIAN, 'Dyt. Deniz Aksoy', 'dietitian', { contact_info: 'deniz@example.com' });
  db.dietitian_invites.push({ dietitian_id: DIETITIAN, code: 'DEMO42', created_at: at(addDays(today, -60), '09:00') });
  db.dietitian_clients.push({ id: randomUUID(), dietitian_id: DIETITIAN, client_id: CLIENT, status: 'active', created_at: at(addDays(today, -35), '10:00') });
  OTHERS.forEach((o, i) => {
    profile(o.id, o.name, 'client', { current_weight_kg: o.w, target_weight_kg: o.t, target_calories: o.kcal });
    db.dietitian_clients.push({ id: randomUUID(), dietitian_id: DIETITIAN, client_id: o.id, status: 'active', created_at: at(addDays(today, -50 + i * 5), '10:00') });
  });
  db._overview[OTHERS[0].id] = { last_log_date: addDays(today, -5), adherence_last7: 48, adherence_last7_days: 2, adherence_prev7: 71, adherence_prev7_days: 6, latest_weight_kg: 92.4, latest_weight_date: addDays(today, -12), previous_weight_kg: 92.1, previous_weight_date: addDays(today, -26), has_plan_tomorrow: false };
  db._overview[OTHERS[1].id] = { last_log_date: addDays(today, -1), adherence_last7: 61, adherence_last7_days: 6, adherence_prev7: 84, adherence_prev7_days: 7, latest_weight_kg: 66.1, latest_weight_date: addDays(today, -3), previous_weight_kg: 66.4, previous_weight_date: addDays(today, -10), has_plan_tomorrow: true };
  db._overview[OTHERS[2].id] = { last_log_date: today, adherence_last7: 92, adherence_last7_days: 7, adherence_prev7: 88, adherence_prev7_days: 7, latest_weight_kg: 81.0, latest_weight_date: addDays(today, -2), previous_weight_kg: 81.6, previous_weight_date: addDays(today, -9), has_plan_tomorrow: true };

  [CLIENT, ...OTHERS.map((o) => o.id)].forEach((id) => db.consents.push({ id: randomUUID(), client_id: id, dietitian_id: DIETITIAN, text_version: '1.0', consent_processing: true, consent_transfer: true, consent_photos: true, accepted_at: at(addDays(today, -34), '10:05'), withdrawn_at: null }));

  const log = (date, mealType, foods, planIds = []) => {
    if (!foods.length) return;
    const meal = { id: randomUUID(), user_id: CLIENT, meal_type: mealType, meal_date: date, created_at: at(date, TIMES[mealType]) };
    db.meals.push(meal);
    foods.forEach((f, i) => db.food_items.push({ id: randomUUID(), meal_id: meal.id, ...f, plan_item_id: planIds[i] ?? null, created_at: at(date, TIMES[mealType]) }));
  };

  for (let off = -21; off <= 1; off++) {
    const date = addDays(today, off);
    const wd = weekday(date);
    const weekend = wd === 0 || wd === 6;
    const day = { id: randomUUID(), client_id: CLIENT, dietitian_id: DIETITIAN, plan_date: date, note: null, meal_labels: {}, created_at: at(addDays(date, -2), '18:00'), updated_at: at(addDays(date, -2), '18:00') };
    db.plan_days.push(day);
    const plan = { breakfast: PLAN.breakfast, snack1: PLAN.snack1, lunch: wd % 2 ? PLAN.lunchA : PLAN.lunchB, snack2: PLAN.snack2, dinner: wd % 2 ? PLAN.dinnerA : PLAN.dinnerB };
    const ids = {};
    let order = 0;
    for (const [meal, rows] of Object.entries(plan)) {
      ids[meal] = rows.map((r) => {
        const item = { id: randomUUID(), plan_day_id: day.id, client_id: CLIENT, meal_type: meal, ...r, sort_order: order++, option_group: 1, created_at: day.created_at };
        db.plan_items.push(item);
        return item.id;
      });
    }
    if (off > 0) continue;
    const tick = (meal, keep = () => true) => {
      const idx = plan[meal].map((_, i) => i).filter(keep);
      log(date, meal, idx.map((i) => plan[meal][i]), idx.map((i) => ids[meal][i]));
    };

    if (off === 0) {
      // Bugün: kahvaltı, ara öğün ve öğle girilmiş; akşam videoda kaydedilecek
      tick('breakfast'); tick('snack1'); tick('lunch');
      [['08:10', 500], ['11:20', 250], ['13:30', 500], ['16:40', 250]].forEach(([t, ml]) => db.water_intake.push({ id: randomUUID(), user_id: CLIENT, amount_ml: ml, intake_date: date, created_at: at(date, t) }));
      db.exercise_log.push({ id: randomUUID(), user_id: CLIENT, duration_minutes: 30, exercise_date: date, notes: 'Tempolu yürüyüş', created_at: at(date, '18:15') });
      db.beverage_intake.push({ id: randomUUID(), user_id: CLIENT, beverage_type: 'coffee', cups: 1, intake_date: date, created_at: at(date, '09:00') });
      db.beverage_intake.push({ id: randomUUID(), user_id: CLIENT, beverage_type: 'tea', cups: 2, intake_date: date, created_at: at(date, '15:00') });
      continue;
    }

    if (weekend) {
      log(date, 'breakfast', wd === 6 ? [OFF.simit, OFF.kasar] : [OFF.menemen, OFF.simit]);
      tick('lunch', (i) => i !== 1);
      log(date, 'dinner', [wd === 6 ? OFF.lahmacun : OFF.pide]);
      if (wd === 0) log(date, 'snack3', [OFF.gofret]);
    } else {
      tick('breakfast');
      tick('snack1', (i) => !(wd === 3 && i === 1));
      tick('lunch', (i) => !(wd === 2 && i === 3));
      // Öğleden sonra ara öğünü çoğu iş günü atlanıyor
      if (wd === 1) tick('snack2');
      tick('dinner', (i) => !(wd === 4 && i === 2));
      if (wd === 2 || wd === 4) log(date, 'snack3', [OFF.gofret]);
    }
    const glasses = weekend ? 5 : 6 + (wd % 3);
    for (let g = 0; g < glasses; g++) db.water_intake.push({ id: randomUUID(), user_id: CLIENT, amount_ml: 250, intake_date: date, created_at: at(date, `${String(8 + g).padStart(2, '0')}:15`) });
    if ([1, 3, 5].includes(wd)) db.exercise_log.push({ id: randomUUID(), user_id: CLIENT, duration_minutes: wd === 5 ? 45 : 30, exercise_date: date, notes: null, created_at: at(date, '18:30') });
    db.beverage_intake.push({ id: randomUUID(), user_id: CLIENT, beverage_type: 'coffee', cups: weekend ? 1 : 2, intake_date: date, created_at: at(date, '09:00') });
    db.beverage_intake.push({ id: randomUUID(), user_id: CLIENT, beverage_type: 'tea', cups: 3, intake_date: date, created_at: at(date, '15:00') });
  }

  [[-28, 76.4, 31.6, 24.9, 88], [-21, 75.8, 31.1, 25.0, 87], [-14, 75.3, 30.6, 25.1, 86], [-7, 74.9, 30.2, 25.2, 85.5], [-1, 74.3, 29.7, 25.3, 84.5]].forEach(([off, w, fat, muscle, waist]) =>
    db.body_measurements.push({ id: randomUUID(), user_id: CLIENT, measured_at: addDays(today, off), source: 'manual', weight_kg: w, body_fat_pct: fat, muscle_mass_kg: muscle, waist_cm: waist, bmi: Math.round((w / 1.65 ** 2) * 10) / 10, bmr_kcal: 1480, body_water_pct: 49.5, bone_mass_kg: 2.6, visceral_fat_level: 6, hip_cm: 104, chest_cm: null, arm_cm: null, thigh_cm: null, notes: null, raw: null, created_at: at(addDays(today, off), '08:00') }));

  db.client_intake.push({ user_id: CLIENT, updated_at: at(addDays(today, -34), '20:00'), answers: { work: 'desk', cook: 'self', eating_out: '1-2', hardest_time: 'afternoon', dislikes: 'Kereviz, karaciğer', goal: 'Bahara kadar 68 kiloya inmek ve gün içinde daha enerjik hissetmek' } });
  for (let w = 0; w < 4; w++) {
    db.weekly_checkins.push({ id: randomUUID(), user_id: CLIENT, week_start: addDays(mondayOf(today), -7 * w), hardest_meal: 'snack2', reason: 'no_time', note: w === 1 ? 'Toplantılar üst üste geliyor, ara öğün aklımdan çıkıyor.' : null, created_at: at(addDays(mondayOf(today), -7 * w + 4), '20:00') });
  }

  const msg = (off, time, sender, body, read = true) => db.messages.push({ id: randomUUID(), dietitian_id: DIETITIAN, client_id: CLIENT, sender_id: sender, body, created_at: at(addDays(today, off), time), read_at: read ? at(addDays(today, off), '23:00') : null });
  msg(-3, '09:12', DIETITIAN, 'Günaydın Elif, bu haftaki ölçümün güzel gidiyor. Su tüketimini 2,5 litreye çıkarmayı deneyelim mi?');
  msg(-3, '12:40', CLIENT, 'Günaydın, deneyeceğim. Masama şişe koydum 🙂');
  msg(-1, '18:05', CLIENT, 'Hafta sonu dışarıda yedik, listeye pek uyamadım.');
  msg(-1, '19:30', DIETITIAN, 'Olur böyle günler, kaydetmen çok değerli. Bu hafta birlikte dışarıda yemek için seçenekler ekleyelim.');
  return db;
};

// ---- Yapay zekâ uçlarının örnek yanıtları (videoda canlı model çağrılmaz) ----

const FOODS = {
  'sütlaç': { calories: 210, protein: 6, carbs: 36, fat: 5, portion: '1 kase (200 g)' },
  'ayran': { calories: 70, protein: 4, carbs: 5, fat: 4, portion: '1 su bardağı' },
};
export const lookupFood = (name = '') => {
  const key = name.trim().toLocaleLowerCase('tr-TR');
  const hit = Object.entries(FOODS).find(([k]) => key.includes(k))?.[1] ?? { calories: 150, protein: 5, carbs: 20, fat: 5, portion: '1 porsiyon' };
  return { ...hit, confidence: 'high', source: 'ai', cached: false };
};

export const aiCoach = (stats = {}) => {
  const protein = Math.round(stats.macros?.protein ?? 0);
  const targetProtein = stats.macroTargets?.protein;
  const water = ((stats.waterMl ?? 0) / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const skipped = stats.adherence?.missedMeals?.[0];
  return {
    tone: 'nudge',
    headline: 'Güzel bir gün; ara öğün ve su eksik kaldı',
    message: `Bugün ${stats.calories ?? 0} kcal ile ${stats.targetCalories ?? ''} kcal hedefinin içindesin ve ${protein} g protein aldın${targetProtein ? ` (hedef ${targetProtein} g)` : ''}. Listendeki satırların çoğunu tuttun${skipped ? `, yalnızca ${skipped} kaydı yok` : ''}. Su ${water} litrede kaldı.`,
    focus: 'Yarın 16.00 için bir hatırlatma kur: kefir ve ceviz masanda hazır olsun; yatmadan önce iki bardak su daha iç.',
  };
};

export const aiBrief = () => ({
  brief: 'Elif hafta içi listeye yüksek oranda uyuyor; kahvaltı ve akşam yemeği düzenli. Öğleden sonra ara öğünü çoğu iş günü atlanıyor ve kendisi de haftalık yanıtında bu öğünü "zaman yoktu" diyerek işaretlemiş. Atlanan günlerin bazılarında gece liste dışı çikolatalı gofret kaydı var. Hafta sonu kahvaltı ve akşam yemekleri listeden değil; dışarıda yenen öğünler belirgin. Kilo dört haftada 76,4 kg\'dan 74,3 kg\'a indi, yağ oranı düşerken kas kütlesi korunuyor.',
  questions: [
    'Öğleden sonra ara öğününü iş yerinde hazır bulundurmak mümkün mü, yoksa daha pratik bir seçenek mi gerekli?',
    'Gece tatlı isteği ara öğünü atladığın günlerde mi artıyor?',
    'Hafta sonu dışarıda yediğinde seçebileceğin iki üç seçenek plana eklensin mi?',
  ],
});
