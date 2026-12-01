// Service worker gerado por tools/build.mjs — não edite sw.js à mão.
const VERSAO = '__VERSAO__';
const CACHE = 'forja-' + VERSAO;
const ARQUIVOS = __ARQUIVOS__;
const IMAGENS = __IMAGENS__; // arte: cache próprio, que sobrevive às atualizações de código
const CACHE_IMG = 'forja-img-__VERSAO_IMG__';

self.addEventListener('install', (e) => {
  // instala rápido (só o código); as imagens baixam em segundo plano depois de ativar
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('forja-') && !k.startsWith('forja-img') && k !== CACHE) || k === 'assets-forja-v1' || (k.startsWith('forja-img') && k !== CACHE_IMG)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
  // pré-baixa as imagens sem travar a atualização
  caches.open(CACHE_IMG).then(async (c) => { for (const u of IMAGENS) { try { if (!(await c.match(u))) await c.add(u); } catch (x) { /* sob demanda */ } } });
});
// Código: rede primeiro (pega sempre a versão nova quando há internet), cache se estiver offline.
// Imagens: cache primeiro (o nome do cache muda quando qualquer imagem muda).
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/')) { e.respondWith(caches.open(CACHE_IMG).then(async (c) => { const h = await c.match(req); if (h) return h; try { const r = await fetch(req); if (r && r.ok) c.put(req, r.clone()); return r; } catch (x) { return Response.error(); } })); return; }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    try { const r = await fetch(req, { cache: 'no-cache' }); if (r && r.ok) c.put(req, r.clone()); return r; }
    catch (x) { const hit = await c.match(req, { ignoreSearch: true }); return hit || (req.mode === 'navigate' ? c.match('./index.html') : Response.error()); }
  }));
});
