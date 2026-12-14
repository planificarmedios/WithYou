// Service worker de WithYou: guarda los archivos de la aplicación para que el portal abra sin conexión.
// No maneja notificaciones Push (decisión del proyecto): no hay eventos «push» ni «notificationclick».
// Los datos del pasajero viven en el navegador (LocalStorage), así que sin conexión se ve lo último guardado.

const VERSION = 'withyou-0.8.0';
const ARCHIVOS = 'withyou-archivos-' + VERSION;
const IMAGENES = 'withyou-imagenes-' + VERSION;

// Lo necesario para abrir el portal sin conexión (el resto se guarda a medida que se usa)
const BASE = [
  './', './index.html', './manifest.json',
  './css/variables.css', './css/styles.css', './css/public.css', './css/selector.css', './css/admin.css', './css/portal.css',
  './js/app.js', './js/config.js', './js/router.js', './js/selector.js',
  './js/services/storage.js', './js/services/db.js', './js/services/sesion.js', './js/services/instalacion.js', './js/services/portal.js',
  './js/services/cuentas.js', './js/services/documentos.js', './js/services/menores.js', './js/services/pasajeros.js', './js/services/viajes.js', './js/services/contenido.js', './js/services/whatsapp.js', './js/services/inscripciones.js', './js/services/reglas.js', './js/services/comunicaciones.js',
  './js/components/dom.js', './js/components/format.js', './js/components/ui.js', './js/components/tarjetaViaje.js',
  './js/admin/ingreso.js',
  './js/portal/layout.js', './js/portal/comun.js', './js/portal/inicio.js', './js/portal/viajes.js', './js/portal/reserva.js',
  './js/portal/pagos.js', './js/portal/documentacion.js', './js/portal/novedades.js', './js/portal/datos.js', './js/portal/instalar.js', './js/portal/menores.js',
  './data/initial-data.json',
  './assets/icons/sprite.svg', './assets/icons/icon-192.png', './assets/icons/favicon-32.png',
  './assets/logo/withyou-claro.png', './assets/logo/withyou-oscuro.png',
  './assets/fonts/inter-latin.woff2', './assets/fonts/nunito-latin.woff2'
];

self.addEventListener('install', (e) => {
  // Cada archivo por separado: si uno falla, los demás igual quedan guardados
  e.waitUntil(caches.open(ARCHIVOS).then((c) => Promise.allSettled(BASE.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((claves) => Promise.all(claves.filter((k) => k.startsWith('withyou-') && k !== ARCHIVOS && k !== IMAGENES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero la red (para ver siempre la última versión) y, sin conexión, lo guardado
async function redPrimero(req, cache) {
  try {
    // «no-cache»: siempre pregunta al servidor si el archivo cambió (sin esto, el navegador puede usar un módulo viejo)
    const r = await fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' }));
    if (r.ok) (await caches.open(cache)).put(req, r.clone());
    return r;
  } catch (e) {
    const guardada = await caches.match(req, { ignoreSearch: true });
    if (guardada) return guardada;
    if (req.mode === 'navigate') return caches.match('./index.html');
    throw e;
  }
}

// Imágenes y fuentes: lo guardado primero (no cambian)
async function guardadoPrimero(req) {
  const guardada = await caches.match(req);
  if (guardada) return guardada;
  const r = await fetch(req);
  if (r.ok) (await caches.open(IMAGENES)).put(req, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.(jpg|jpeg|png|webp|woff2)$/i.test(url.pathname)) e.respondWith(guardadoPrimero(req));
  else e.respondWith(redPrimero(req, ARCHIVOS));
});
