// Service worker: deixa o app instalável, abre offline o que já foi visitado e mostra notificações.
const VERSAO = "ev-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
  await self.clients.claim();
})()));
// Rede primeiro (sempre pega a versão nova do site); se estiver sem internet, usa a cópia guardada.
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range")) return;
  e.respondWith((async () => {
    try { const res = await fetch(r); if (res.ok) (await caches.open(VERSAO)).put(r, res.clone()); return res; }
    catch { const c = await caches.match(r); if (c) return c; throw new Error("offline"); }
  })());
});
// Notificações vindas do servidor (Firebase Cloud Messaging) ou do próprio app
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { data: { body: e.data && e.data.text() } }; }
  const n = d.notification || {}, x = d.data || {};
  e.waitUntil(self.registration.showNotification(n.title || x.title || "Escritório Virtual", {
    body: n.body || x.body || "", icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: x.tag || n.tag || undefined, data: { url: x.url || "app.html" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || "app.html", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(w => "focus" in w); return c ? c.focus() : self.clients.openWindow(url); }));
});
