// Instalación como aplicación (PWA): service worker, caché de archivos y botón «Instalar».
// Sin notificaciones Push: no se usa la Push API, no se piden permisos de notificaciones ni hay servicios externos.

let aviso = null;          // evento beforeinstallprompt guardado para mostrarlo cuando el pasajero toque «Instalar»
let instaladaAhora = false;
const oyentes = new Set();
const avisarCambio = () => oyentes.forEach((fn) => { try { fn(); } catch (e) { /* sin acción */ } });

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; avisarCambio(); });
window.addEventListener('appinstalled', () => { aviso = null; instaladaAhora = true; avisarCambio(); });

const enAplicacion = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const instalacion = {
  // 'aplicacion' (ya abierta como app), 'instalada', 'disponible' (Chrome, Edge, Android), 'ios' (instrucciones manuales) o 'no'
  estado() {
    if (enAplicacion()) return 'aplicacion';
    if (instaladaAhora) return 'instalada';
    if (aviso) return 'disponible';
    if (esIOS()) return 'ios';
    return 'no';
  },
  async instalar() {
    if (!aviso) return false;
    aviso.prompt();
    const { outcome } = await aviso.userChoice;
    aviso = null; avisarCambio();
    return outcome === 'accepted';
  },
  alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
};

// Registra el service worker (solo por HTTP o HTTPS: GitHub Pages, servidor local)
export function registrarServiceWorker() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[WithYou] No se pudo activar el funcionamiento sin conexión.', e)); });
}
