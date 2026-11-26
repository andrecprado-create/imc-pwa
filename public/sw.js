// Service worker: deixa a "casca" do app (HTML, CSS, JS e ícones) em cache para abrir sem internet.
// Estratégias: casca = cache primeiro; API = só rede (o app calcula offline se a rede falhar).

const VERSAO = 'imc-pwa-v1';
const CASCA = [
  './',
  'index.html',
  'estilos.css',
  'app.js',
  'imc.js',
  'manifest.webmanifest',
  'icones/icone-192.png',
  'icones/icone-512.png',
];

// 1. Instalação: baixa e guarda a casca.
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO).then((cache) => cache.addAll(CASCA)));
  self.skipWaiting();
});

// 2. Ativação: apaga caches de versões antigas.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((chaves) => Promise.all(chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c)))),
  );
  self.clients.claim();
});

// 3. Requisições: a API vai sempre para a rede; o resto sai do cache e, se não estiver lá, da rede.
self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);
  if (evento.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;

  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true }).then(
      (emCache) =>
        emCache ??
        fetch(evento.request).catch(() =>
          // Sem rede e fora do cache: para navegação, devolve a página do app.
          evento.request.mode === 'navigate' ? caches.match('index.html') : Response.error(),
        ),
    ),
  );
});
