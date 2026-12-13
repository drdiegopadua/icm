// Cache do "esqueleto" do app; notícias e imagens vêm sempre da rede.
const CACHE = "icmapp-v17";
const ARQUIVOS = ["./", "index.html", "css/app.css?v=7", "js/config.js?v=8", "js/data.js?v=4", "js/rota.js?v=4", "js/db.js?v=12", "js/app.js?v=13", "manifest.json", "icons/logo-transparente.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon.ico"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("icmapp-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Página, manifest e o próprio sw sempre conferem no servidor (ignora o cache de
  // ~10 min do GitHub Pages): assim o app pega a versão nova na hora.
  const pagina = e.request.mode === "navigate" || url.pathname.endsWith("/") || /\.(html|json)$/.test(url.pathname);
  const pedido = pagina ? fetch(url.href, { cache: "no-cache", credentials: "same-origin" }) : fetch(e.request);
  e.respondWith(
    pedido
      .then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});

// Avisos push: mostra a notificação e, ao tocar, abre a tela indicada.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data ? e.data.text() : "" }; }
  const icone = new URL("icons/logo-transparente.png", self.registration.scope).href;
  e.waitUntil(self.registration.showNotification(d.titulo || "Instituto das Montanhas", {
    body: d.texto || "", icon: icone, badge: icone, tag: d.tag || "icm-aviso", data: { url: d.url || "#/inicio" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || "#/inicio", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const aberta = cs.find((c) => c.url.startsWith(self.registration.scope));
    if (aberta) { aberta.focus(); return aberta.navigate ? aberta.navigate(alvo) : null; }
    return self.clients.openWindow(alvo);
  }));
});
