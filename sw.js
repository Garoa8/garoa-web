const CACHE = 'garoa-v199';
const URLS = [
  '/',
  '/derechos-de-autor.html',
  '/politica-privacidad.html',
  '/condiciones-servicio.html',
  '/index.html',
  '/sobre-garoa.html',
  '/test-barrera.html',
  '/lista-de-espera.html',
  '/asesoria.html',
  '/talleres.html',
  '/taller-piezas-de-ritual.html',
  '/calendario.html',
  '/newsletter.html',
  '/tienda.html',
  '/contacto.html',
  '/narciso.garoa.png',
  '/narciso.garoa.cream.png',
  '/garoa-flower.png',
  '/hero-tonico.jpg',
  '/editorial-1.jpg',
  '/editorial-2.jpg',
  '/editorial-3.jpg',
  '/editorial-4.jpg',
  '/editorial-5.jpg',
  '/editorial-6.jpg',
  '/sarai-cepillos-taller.jpg'
];

self.addEventListener('install', e => {
  // cache:'reload' → siempre la versión recién subida, nunca la que el navegador tuviera guardada (19/12/2026)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(URLS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});
