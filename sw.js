/* © Сидорчук Н.В., 2026. «Вектор у кишені». Усі права захищені.
   Офлайн-режим: після першого відкриття з інтернетом усі 12 тренажерів зберігаються на пристрої.
   Сторінки вчителя й дошки НЕ зберігаються — відкриваються лише з інтернетом.
   Сторінки щоразу тихо оновлюються з мережі, тож нові версії підтягуються самі. */
const CACHE = "vk-site-10";
const CORE = ["./", "./index.html", "./fonts.css", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png", "./img/hero.webp", "./img/logo.webp"];
const LESSONS = Array.from({length: 12}, (_, i) => `./m${i + 1}/index.html`);
const key = u => { const x = new URL(u, self.registration.scope); x.search = ""; x.hash = ""; if (x.pathname.endsWith("/")) x.pathname += "index.html"; return x.href; };
async function saveLessons() {
  const c = await caches.open(CACHE);
  for (const l of LESSONS) {
    const k = key(l);
    if (await c.match(k)) continue;
    try { const r = await fetch(k, {cache: "no-cache"}); if (r.ok) await c.put(k, r); } catch (e) {}
  }
}
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => fetch(u, {cache: "no-cache"}).then(r => r.ok && c.put(key(u), r)).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("vk-site-") && k !== CACHE).map(k => caches.delete(k)))).then(() => caches.open(CACHE)).then(c => c.keys().then(ks => Promise.all(ks.filter(q => q.url.includes("/vchytel/")).map(q => c.delete(q))))).then(() => self.clients.claim()).then(saveLessons)); });
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;                    /* надсилання результатів (POST) не чіпаємо */
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;          /* таблиця Google — завжди напряму */
  if (u.pathname.includes("/vchytel/")) return;      /* сторінки вчителя й дошки не зберігаємо — лише з інтернету */
  const k = key(r.url);
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(k);
    const net = fetch(r, {cache: "no-cache"}).then(res => { if (res && res.ok) c.put(k, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return res || new Response("<meta charset=utf-8><p style='font:18px sans-serif;padding:24px'>Немає зв’язку. Відкрийте цю сторінку один раз з інтернетом.</p>", {status: 503, headers: {"Content-Type": "text/html; charset=utf-8"}});
  }));
  if (r.mode === "navigate") e.waitUntil(saveLessons());
});
