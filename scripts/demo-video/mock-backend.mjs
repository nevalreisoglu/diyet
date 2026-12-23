// Demo videosu için yerel arka uç: Supabase'in REST, auth ve function uçlarını örnek verilerle taklit eder.
// Gerçek veritabanına hiçbir istek gitmez; tüm kişiler ve değerler uydurmadır.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { buildSeed, USERS, aiCoach, aiBrief, lookupFood } from './seed.mjs';

const PORT = Number(process.env.MOCK_PORT || 54321);
const TODAY = process.env.DEMO_TODAY;
if (!TODAY) throw new Error('DEMO_TODAY (YYYY-MM-DD) gerekli');

const db = buildSeed(TODAY);
const EMBEDS = {
  meals: { food_items: 'meal_id' },
  plan_days: { plan_items: 'plan_day_id' },
  plan_templates: { plan_template_items: 'template_id' },
};
const PRIMARY = { client_intake: ['user_id'], dietitian_invites: ['dietitian_id'] };
// Sunucu saati tarayıcıdaki sahte saatle aynı ilerler (akşam 19.40'tan başlar)
const START = Date.now();
const BASE = new Date(`${TODAY}T19:40:00+03:00`).getTime();
const nowIso = () => new Date(BASE + Date.now() - START).toISOString();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export const tokenFor = (uid) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', exp: 4102444800 })}.demo`;
const uidFromAuth = (req) => {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).sub ?? null; } catch { return null; }
};
const authUser = (uid) => {
  const u = USERS[uid];
  return u && { id: uid, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
};

const splitTop = (s) => {
  const out = []; let depth = 0; let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
};

const parseValue = (v) => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : v);
const cmp = (a, b) => {
  if (a === null || a === undefined) return b === null || b === undefined ? 0 : -1;
  if (typeof a === 'number') return a - Number(b);
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
};
const testOp = (cell, expr) => {
  let negate = false;
  if (expr.startsWith('not.')) { negate = true; expr = expr.slice(4); }
  const i = expr.indexOf('.');
  const op = expr.slice(0, i); const raw = expr.slice(i + 1);
  let r;
  switch (op) {
    case 'eq': r = String(cell) === raw; break;
    case 'neq': r = String(cell) !== raw; break;
    case 'gt': r = cmp(cell, raw) > 0; break;
    case 'gte': r = cmp(cell, raw) >= 0; break;
    case 'lt': r = cell !== null && cmp(cell, raw) < 0; break;
    case 'lte': r = cell !== null && cmp(cell, raw) <= 0; break;
    case 'is': r = cell === parseValue(raw) || (raw === 'null' && cell === undefined); break;
    case 'in': r = raw.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, '')).includes(String(cell)); break;
    case 'like': case 'ilike': r = new RegExp('^' + raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[*%]/g, '.*') + '$', op === 'ilike' ? 'i' : '').test(String(cell ?? '')); break;
    default: r = true;
  }
  return negate ? !r : r;
};
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
const makeFilter = (params) => {
  const tests = [];
  for (const [k, v] of params) {
    if (RESERVED.has(k)) continue;
    if (k === 'or') {
      const parts = splitTop(v.replace(/^\(|\)$/g, '')).map((p) => { const i = p.indexOf('.'); return [p.slice(0, i), p.slice(i + 1)]; });
      tests.push((row) => parts.some(([c, e]) => testOp(row[c], e)));
    } else tests.push((row) => testOp(row[k], v));
  }
  return (row) => tests.every((t) => t(row));
};

const shape = (table, row, select) => {
  const out = { ...row };
  for (const part of splitTop(select || '*')) {
    const m = part.match(/^(?:\w+:)?(\w+)(?:!\w+)?\((.*)\)$/s);
    if (!m) continue;
    const fk = EMBEDS[table]?.[m[1]];
    if (fk) out[m[1]] = (db[m[1]] ?? []).filter((c) => c[fk] === row.id).sort((a, b) => cmp(a.created_at, b.created_at)).map((c) => ({ ...c }));
  }
  return out;
};

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS,HEAD',
    'access-control-expose-headers': 'content-range',
    'content-type': 'application/json',
    ...headers,
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
};

const rest = (req, res, url, body) => {
  const table = url.pathname.split('/')[3];
  const rows = (db[table] ??= []);
  const params = [...url.searchParams];
  const filter = makeFilter(params);
  const select = url.searchParams.get('select');
  const prefer = req.headers.prefer || '';
  const wantObject = (req.headers.accept || '').includes('vnd.pgrst.object');
  const reply = (list, status = 200) => {
    const shaped = list.map((r) => shape(table, r, select));
    if (wantObject) {
      if (shaped.length !== 1) return send(res, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${shaped.length} rows` });
      return send(res, status, shaped[0]);
    }
    send(res, status, shaped, { 'content-range': `0-${Math.max(0, shaped.length - 1)}/${shaped.length}` });
  };

  if (req.method === 'GET' || req.method === 'HEAD') {
    let list = rows.filter(filter);
    const order = url.searchParams.get('order');
    if (order) {
      const keys = order.split(',').map((o) => { const [c, d] = o.split('.'); return [c, d === 'desc' ? -1 : 1]; });
      list = [...list].sort((a, b) => { for (const [c, d] of keys) { const r = cmp(a[c], b[c]); if (r) return r * d; } return 0; });
    }
    let from = Number(url.searchParams.get('offset') || 0);
    let limit = url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : Infinity;
    const range = (req.headers.range || '').match(/(\d+)-(\d+)/);
    if (range) { from = Number(range[1]); limit = Math.min(limit, Number(range[2]) - from + 1); }
    return reply(list.slice(from, from + limit));
  }
  if (req.method === 'POST') {
    const incoming = Array.isArray(body) ? body : [body];
    const conflict = (url.searchParams.get('on_conflict') || '').split(',').filter(Boolean);
    const keys = conflict.length ? conflict : PRIMARY[table] ?? ['id'];
    const merge = prefer.includes('resolution=merge-duplicates');
    const written = incoming.map((row) => {
      const existing = merge && keys.every((k) => row[k] !== undefined) ? rows.find((r) => keys.every((k) => r[k] === row[k])) : null;
      if (existing) return Object.assign(existing, row);
      const created = { id: randomUUID(), created_at: nowIso(), updated_at: nowIso(), ...(table === 'messages' ? { read_at: null } : {}), ...(table === 'plan_days' ? { note: null, meal_labels: {} } : {}), ...(table === 'plan_items' ? { option_group: 1 } : {}), ...row };
      rows.push(created);
      return created;
    });
    return prefer.includes('return=representation') ? reply(written, 201) : send(res, 201);
  }
  if (req.method === 'PATCH') {
    const hit = rows.filter(filter);
    hit.forEach((r) => Object.assign(r, body));
    return prefer.includes('return=representation') ? reply(hit) : send(res, 204);
  }
  if (req.method === 'DELETE') {
    const hit = rows.filter(filter);
    db[table] = rows.filter((r) => !hit.includes(r));
    for (const [child, fk] of Object.entries(EMBEDS[table] ?? {})) db[child] = db[child].filter((c) => !hit.some((h) => h.id === c[fk]));
    return prefer.includes('return=representation') ? reply(hit) : send(res, 204);
  }
  send(res, 405, { message: 'method' });
};

const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const adherence = (clientId, from, to) => {
  const pcts = [];
  for (const day of db.plan_days.filter((d) => d.client_id === clientId && d.plan_date >= from && d.plan_date <= to)) {
    const items = db.plan_items.filter((i) => i.plan_day_id === day.id);
    const mealIds = db.meals.filter((m) => m.user_id === clientId && m.meal_date === day.plan_date).map((m) => m.id);
    const logs = db.food_items.filter((f) => mealIds.includes(f.meal_id));
    if (!items.length || !logs.length) continue;
    pcts.push(Math.round((100 * items.filter((i) => logs.some((l) => l.plan_item_id === i.id)).length) / items.length));
  }
  return { pct: pcts.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / pcts.length) : null, days: pcts.length };
};

const rpc = (req, res, url, body) => {
  const fn = url.pathname.split('/')[4];
  const uid = uidFromAuth(req);
  if (fn === 'dietitian_client_overview') {
    const today = body?.p_today || TODAY;
    const out = db.dietitian_clients.filter((l) => l.dietitian_id === uid && l.status === 'active').map((l) => {
      const p = db.profiles.find((x) => x.user_id === l.client_id) ?? {};
      const preset = db._overview[l.client_id];
      if (preset) return { link_id: l.id, client_id: l.client_id, display_name: p.display_name, linked_at: l.created_at, current_weight_kg: p.current_weight_kg, target_weight_kg: p.target_weight_kg, target_calories: p.target_calories, ...preset };
      const last = adherence(l.client_id, addDays(today, -7), addDays(today, -1));
      const prev = adherence(l.client_id, addDays(today, -14), addDays(today, -8));
      const weights = db.body_measurements.filter((m) => m.user_id === l.client_id && m.weight_kg != null).sort((a, b) => cmp(b.measured_at, a.measured_at));
      const logDates = db.meals.filter((m) => m.user_id === l.client_id).map((m) => m.meal_date).sort();
      return {
        link_id: l.id, client_id: l.client_id, display_name: p.display_name, linked_at: l.created_at,
        current_weight_kg: p.current_weight_kg, target_weight_kg: p.target_weight_kg, target_calories: p.target_calories,
        last_log_date: logDates.at(-1) ?? null,
        adherence_last7: last.pct, adherence_last7_days: last.days, adherence_prev7: prev.pct, adherence_prev7_days: prev.days,
        latest_weight_kg: weights[0]?.weight_kg ?? null, latest_weight_date: weights[0]?.measured_at ?? null,
        previous_weight_kg: weights[1]?.weight_kg ?? null, previous_weight_date: weights[1]?.measured_at ?? null,
        has_plan_tomorrow: db.plan_days.some((d) => d.client_id === l.client_id && d.plan_date === addDays(today, 1)),
      };
    });
    return send(res, 200, out);
  }
  if (fn === 'mark_messages_read') {
    let n = 0;
    db.messages.forEach((m) => { if (m.sender_id === body?.p_other && m.sender_id !== uid && !m.read_at) { m.read_at = nowIso(); n++; } });
    return send(res, 200, n);
  }
  send(res, 200, null);
};

const fn = (req, res, url, body) => {
  const name = url.pathname.split('/')[3];
  const uid = uidFromAuth(req);
  const delay = { 'daily-coach': 1800, 'client-brief': 2200, 'lookup-calories': 1100 }[name] ?? 100;
  setTimeout(() => {
    if (name === 'lookup-calories') return send(res, 200, body?.correctedCalories ? { success: true } : lookupFood(body?.foodName));
    if (name === 'daily-coach') {
      const s = { id: randomUUID(), user_id: uid, summary_date: TODAY, created_at: nowIso(), updated_at: nowIso(), inputs: null, ...aiCoach(body?.stats) };
      db.daily_summaries = db.daily_summaries.filter((x) => !(x.user_id === uid && x.summary_date === TODAY));
      db.daily_summaries.push(s);
      return send(res, 200, { success: true, summary: s });
    }
    if (name === 'client-brief') {
      const b = { id: randomUUID(), client_id: body?.clientId, dietitian_id: uid, brief_date: TODAY, created_at: nowIso(), inputs: null, ...aiBrief(body) };
      db.client_briefs.push(b);
      return send(res, 200, { success: true, brief: b });
    }
    send(res, 200, { success: true, ok: true });
  }, delay);
};

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const url = new URL(req.url, `http://localhost:${PORT}`);
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    let body; try { body = raw ? JSON.parse(raw) : undefined; } catch { body = undefined; }
    try {
      if (url.pathname.startsWith('/rest/v1/rpc/')) return rpc(req, res, url, body);
      if (url.pathname.startsWith('/rest/v1/')) return rest(req, res, url, body);
      if (url.pathname.startsWith('/functions/v1/')) return fn(req, res, url, body);
      if (url.pathname === '/auth/v1/user') { const u = authUser(uidFromAuth(req)); return u ? send(res, 200, u) : send(res, 401, { message: 'no session' }); }
      if (url.pathname === '/auth/v1/logout') return send(res, 204);
      if (url.pathname === '/__session') { const uid = url.searchParams.get('uid'); return send(res, 200, { access_token: tokenFor(uid), refresh_token: 'demo', token_type: 'bearer', expires_in: 315360000, expires_at: 4102444800, user: authUser(uid) }); }
      console.log('UNHANDLED', req.method, url.pathname);
      send(res, 404, { message: 'not mocked' });
    } catch (e) {
      console.log('ERROR', req.method, req.url, e);
      send(res, 500, { message: String(e) });
    }
  });
}).listen(PORT, () => console.log(`mock backend on ${PORT}, today ${TODAY}`));
