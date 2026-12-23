// Demo videosunu kaydeder: uygulamayı bir sahne sayfasının içinde açar, senaryoyu oynatır, kareleri toplar.
// Önce mock-backend.mjs ve `VITE_SUPABASE_URL=http://localhost:54321 npx vite --host 127.0.0.1 --port 5173` çalışıyor olmalı.
// Kullanım: node record.mjs <çıktı klasörü>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CLIENT, DIETITIAN } from './seed.mjs';

const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright');
const OUT = path.resolve(process.argv[2] || 'out');
const FRAMES = path.join(OUT, 'frames');
fs.rmSync(FRAMES, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });
const APP = 'http://127.0.0.1:5173';
const API = 'http://localhost:54321';
const TODAY = process.env.DEMO_TODAY || '2026-12-23';

const STAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Outfit;src:url(/node_modules/@fontsource/outfit/files/outfit-latin-400-normal.woff2) format('woff2');font-weight:400}
@font-face{font-family:Outfit;src:url(/node_modules/@fontsource/outfit/files/outfit-latin-600-normal.woff2) format('woff2');font-weight:600}
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;font-family:Outfit,system-ui,sans-serif;color:#12261c}
body{background:linear-gradient(135deg,#eef6f0 0%,#f7f5ee 60%,#e9f2ec 100%);display:flex}
#side{width:400px;padding:44px 20px 36px 44px;display:flex;flex-direction:column}
#brand{display:flex;align-items:center;gap:12px;font-weight:600;font-size:18px}
#brand i{width:36px;height:36px;border-radius:11px;background:#2f9e63;display:grid;place-items:center;color:#fff;font-style:normal;font-size:19px}
#chap{margin-top:110px;font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#2f9e63}
#title{margin:12px 0 0;font-size:35px;line-height:1.14;font-weight:600}
#text{margin-top:22px;font-size:20px;line-height:1.5;color:#3d5347;transition:opacity .35s;min-height:150px}
#dots{margin-top:auto;display:flex;gap:8px}#dots b{width:34px;height:5px;border-radius:3px;background:#cfe0d5}#dots b.on{background:#2f9e63}
#note{margin-top:16px;font-size:12.5px;color:#6c8275}
#main{flex:1;display:grid;place-items:center}
#dev{background:#16241c;border-radius:34px;padding:9px;box-shadow:0 30px 60px -22px rgba(20,60,40,.45);transition:opacity .4s}
#dev.wide{border-radius:16px;padding:6px;background:#22332a}
#app{display:block;border:0;border-radius:26px;background:#fff;width:390px;height:680px}
#dev.wide #app{width:828px;height:660px;border-radius:11px}
#who{margin-top:14px;align-self:flex-start;font-size:13.5px;color:#1f7a4b;background:#2f9e631f;border-radius:999px;padding:6px 14px;font-weight:600}
#cur{position:fixed;left:0;top:0;z-index:50;transform:translate(900px,420px);transition:transform .6s cubic-bezier(.3,.1,.2,1);pointer-events:none}
#cur svg{display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
#rip{position:absolute;left:-14px;top:-14px;width:34px;height:34px;border-radius:50%;background:#2f9e6355;transform:scale(0);opacity:0}
#rip.go{animation:rip .45s ease-out}@keyframes rip{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.5);opacity:0}}
#card{position:fixed;inset:0;z-index:80;background:linear-gradient(135deg,#1f7a4b,#2f9e63 55%,#57b98a);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transition:opacity .6s}
#card.off{opacity:0;pointer-events:none}
#card h1{font-size:62px;margin:18px 0 0;font-weight:600}#card p{font-size:25px;margin:16px 0 0;opacity:.95;max-width:880px;line-height:1.4}
#card small{position:absolute;bottom:40px;font-size:15px;opacity:.85}
#card .logo{width:84px;height:84px;border-radius:24px;background:#ffffff26;display:grid;place-items:center;font-size:42px}
#card ol{list-style:none;padding:0;margin:30px 0 0;display:flex;gap:14px;font-size:19px}#card li{background:#ffffff22;border-radius:999px;padding:9px 18px}
</style></head><body>
<div id="side"><div id="brand"><i>🌿</i>Beslenme Günlüğü</div><div id="chap"></div><h2 id="title"></h2><div id="who"></div><div id="text"></div>
<div id="dots"><b></b><b></b><b></b><b></b><b></b></div><div id="note">Sample data — no real personal health information is shown.</div></div>
<div id="main"><div id="dev"><iframe id="app"></iframe></div></div>
<div id="cur"><div id="rip"></div><svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2l0 19 5-4.6 3.4 7.6 3.2-1.4-3.4-7.5 6.8-.4z" fill="#12261c" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>
<div id="card"><div class="logo">🌿</div><h1></h1><p></p><ol></ol><small></small></div>
<script>
const $=(s)=>document.querySelector(s);
window.cap=(n,title,text)=>{ $('#chap').textContent='Part '+n+' of 5'; $('#title').textContent=title; document.querySelectorAll('#dots b').forEach((b,i)=>b.classList.toggle('on',i<n)); say(text); };
window.say=(text)=>{ const t=$('#text'); t.style.opacity=0; setTimeout(()=>{ t.textContent=text; t.style.opacity=1; },300); };
window.card=(h,p,steps,small)=>{ $('#card h1').textContent=h; $('#card p').textContent=p; $('#card ol').innerHTML=(steps||[]).map(s=>'<li>'+s+'</li>').join(''); $('#card small').textContent=small||''; $('#card').classList.remove('off'); };
window.cardOff=()=>$('#card').classList.add('off');
window.device=(kind,session,url,who)=>new Promise((done)=>{ const d=$('#dev'); d.style.opacity=0; setTimeout(()=>{ localStorage.setItem('sb-localhost-auth-token',JSON.stringify(session)); sessionStorage.setItem('diyet_guide_bubble_seen','true'); d.classList.toggle('wide',kind==='wide'); $('#who').textContent=who; const f=$('#app'); f.onload=()=>{ setTimeout(()=>{ d.style.opacity=1; done(); },450); }; f.src=url; },400); });
window.moveTo=(x,y)=>{ $('#cur').style.transform='translate('+x+'px,'+y+'px)'; };
window.ripple=()=>{ const r=$('#rip'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); };
</script></body></html>`;

// Pencere 1280x720, ölçek 1.5: kareler 1920x1080 gelir
const browser = await chromium.launch({ args: ['--force-device-scale-factor=1.5', '--window-size=1280,720', '--hide-scrollbars'] });
const ctx = await browser.newContext({ viewport: null, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
await ctx.clock.install({ time: new Date(`${TODAY}T19:40:00+03:00`) });
const page = await ctx.newPage();
await page.route(`${APP}/__stage`, (r) => r.fulfill({ contentType: 'text/html', body: STAGE }));
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(`${APP}/__stage`);
const session = async (uid) => (await fetch(`${API}/__session?uid=${uid}`)).json();
const sClient = await session(CLIENT);
const sDiet = await session(DIETITIAN);

const wait = (ms) => page.waitForTimeout(ms);
const f = page.frameLocator('#app');
const frame = () => page.frames().find((x) => x !== page.mainFrame());

// Kare yakalama
const cdp = await ctx.newCDPSession(page);
const frames = [];
let recording = false;
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  if (!recording) return;
  const name = `f${String(frames.length).padStart(5, '0')}.jpg`;
  fs.writeFileSync(path.join(FRAMES, name), Buffer.from(data, 'base64'));
  frames.push({ name, t: metadata.timestamp });
});

const point = async (loc) => {
  const box = await loc.boundingBox();
  if (!box) throw new Error('görünmüyor: ' + loc);
  await page.evaluate(([x, y]) => window.moveTo(x, y), [box.x + box.width / 2, box.y + Math.min(box.height / 2, 30)]);
  await wait(680);
};
const reveal = async (loc, block = 'center') => {
  await loc.evaluate((el, b) => el.scrollIntoView({ behavior: 'smooth', block: b }), block);
  await wait(850);
};
const click = async (loc, { scroll = true } = {}) => {
  if (scroll) await reveal(loc);
  await point(loc);
  await page.evaluate(() => window.ripple());
  await loc.click();
  await wait(350);
};
const type = async (loc, text) => {
  await click(loc, { scroll: false });
  await loc.pressSequentially(text, { delay: 55 });
  await wait(300);
};
const scrollTop = async () => { await frame().evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(900); };
const cap = (n, title, text) => page.evaluate(([n, a, b]) => window.cap(n, a, b), [n, title, text]);
const say = (text) => page.evaluate((t) => window.say(t), text);
const device = (kind, s, url, who) => page.evaluate(([k, s, u, w]) => window.device(k, s, u, w), [kind, s, `${APP}${url}`, who]);

// ---- Senaryo ----
await page.evaluate(() => window.card('Beslenme Günlüğü', 'A nutrition diary that connects clients with their dietitian', [], 'Product demo · all names and health data in this video are sample data'));
await cap(1, 'Logging the day', '');
await device('phone', sClient, '/', 'On screen: Elif, a client');
await wait(800);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, everyNthFrame: 1, maxWidth: 1920, maxHeight: 1080 });
recording = true;
await wait(4200);
await page.evaluate(() => window.cardOff());

// 1 — Günlük kayıt
await say("Elif opens today's diary. Her dietitian's plan for the day is already waiting, meal by meal.");
await wait(3200);
const dinner = f.locator('div.rounded-2xl:has(h3:text-is("Akşam Yemeği"))');
await reveal(dinner, 'center');
await say('Dinner went as planned — one tap logs all three items from the list.');
await wait(1800);
await click(f.getByText('Listedekilerin tümünü ekle (3)'), { scroll: false });
await wait(2600);
await say('Something off the list? She types it, and calories and macros are estimated for her.');
const snack3 = f.locator('div.rounded-2xl:has(h3:text-is("Ara Öğün 3"))');
await click(snack3.locator('button[title="Yiyecek ekle"]'));
await wait(900);
await type(f.getByPlaceholder('Yiyecek ara veya yaz…'), 'Sütlaç');
await click(f.getByRole('button', { name: 'Bul' }), { scroll: false });
await f.getByText('Yüksek güven').waitFor();
await wait(2000);
await click(f.getByRole('button', { name: 'Ekle', exact: true }), { scroll: false });
await wait(2200);
await say('Water, coffee, tea and exercise are logged on the same screen.');
await click(f.getByRole('button', { name: '250ml' }));
await wait(2400);

// 2 — Kalori ve makrolar
await cap(2, 'Calories and macros', "Every entry updates today's protein, carbs, fat and calories against her personal targets.");
await scrollTop();
await point(f.getByText('Günlük Makrolar'));
await wait(4200);
await say("Plan adherence shows how much of the dietitian's list she actually followed today.");
await reveal(f.getByText('Protein hedefi'), 'center');
await wait(3800);

// 3 — Alışkanlık analizi
await cap(3, 'Understanding habits', "The daily coach turns the day's records into a short summary and one focus for tomorrow.");
await click(f.getByRole('button', { name: 'Özet oluştur' }));
await f.getByText('Güzel bir gün').waitFor();
await reveal(f.getByText('Güzel bir gün'), 'start');
await wait(6000);
await say('History keeps the bigger picture: weekly macros, exercise, and every day in detail.');
await click(f.getByText('Geçmiş', { exact: true }), { scroll: false });
await wait(3600);
await reveal(f.getByText('Haftalık Spor'), 'start');
await wait(2200);
await reveal(f.getByText('Dün', { exact: true }), 'start');
await wait(1000);
await click(f.getByText('Dün', { exact: true }), { scroll: false });
await wait(3200);

// 4 — Diyetisyenin erişimi
await cap(4, "The dietitian's view", 'Deniz, her dietitian, sees all her clients in one place. Whoever needs attention today comes first.');
await device('wide', sDiet, '/dietitian', 'On screen: Deniz, her dietitian');
await f.getByText('Bugün ilgi bekleyenler').waitFor();
await wait(5200);
await click(f.getByText('Elif Kaya', { exact: true }));
await say("Elif's records become patterns: the snack she skips, weekdays versus weekends, what she eats off the list.");
await wait(4500);
const firstInsight = f.locator('button:has-text("En çok atlanan öğün")').first();
await click(firstInsight, { scroll: false });
await wait(2600);
await reveal(f.getByText('Danışan hakkında'), 'center');
await wait(3200);
await say('Day by day, the dietitian sees exactly what was eaten against the plan…');
await scrollTop();
await click(f.getByRole('tab', { name: 'Takip' }), { scroll: false });
await wait(2200);
await reveal(f.getByText('Son 7 gün'), 'center');
await wait(3000);
await say('…and how weight and body composition are changing.');
await scrollTop();
await click(f.getByRole('tab', { name: 'Ölçümler' }), { scroll: false });
await wait(3800);

// 5 — Kişiselleştirilmiş destek
await cap(5, 'Personalised support', 'Before a session, a brief with suggested questions is prepared from these records.');
await click(f.getByRole('tab', { name: 'Tanı' }), { scroll: false });
await wait(900);
await click(f.getByRole('button', { name: 'Görüşme özeti hazırla' }), { scroll: false });
await f.getByText('Elif hafta içi listeye').waitFor();
await wait(6500);
await say("The dietitian answers with a note on today's plan…");
await click(f.getByRole('tab', { name: 'Plan' }), { scroll: false });
await wait(1200);
const note = f.getByPlaceholder(/Danışanın ana sayfasında görünür/);
await reveal(note, 'center');
await type(note, 'Kefir ve cevizi sabahtan çantana koy, 16.00 için hatırlatma kur. Gece tatlı isteği azalacak 🙂');
await click(f.getByRole('button', { name: 'Notu kaydet' }), { scroll: false });
await wait(1800);
await say('…and a personal message.');
await scrollTop();
await click(f.getByRole('tab', { name: /Mesajlar/ }), { scroll: false });
await wait(1200);
await type(f.getByLabel('Mesaj', { exact: true }), 'Bugünkü kayıtların çok iyi Elif! Yarın için plana küçük bir not ekledim.');
await click(f.getByLabel('Gönder'), { scroll: false });
await wait(2800);

await say("Back on Elif's phone, the advice is right where she logs her meals.");
await device('phone', sClient, '/', 'On screen: Elif, a client');
await wait(1200);
await reveal(f.getByText('Diyetisyeninizin notu'), 'center');
await point(f.getByText('Diyetisyeninizin notu'));
await wait(4500);
await frame().evaluate(() => { history.pushState({}, '', '/messages'); window.dispatchEvent(new PopStateEvent('popstate')); });
await wait(4200);

await page.evaluate(() => window.card('Beslenme Günlüğü', 'From daily records to personalised nutrition support', ['Log', 'Track', 'Understand', 'Share', 'Support'], 'All names and health data in this video are sample data'));
await wait(5500);

recording = false;
await cdp.send('Page.stopScreencast');
const end = frames.at(-1).t + 0.5;
const list = frames.map((fr, i) => `file 'frames/${fr.name}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? end) - fr.t).toFixed(4)}`).join('\n') + `\nfile 'frames/${frames.at(-1).name}'\n`;
fs.writeFileSync(path.join(OUT, 'frames.txt'), list);
console.log(`${frames.length} kare, ${(end - frames[0].t).toFixed(1)} sn`);
await browser.close();
