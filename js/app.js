// Arranque de WithYou: íconos, datos (LocalStorage + JSON inicial) y rutas de cada área.

import { CONFIG } from './config.js';
import { db } from './services/db.js';
import { cargarIconos } from './components/dom.js';
import { definirRuta, iniciarRouter } from './router.js';
import { sesionService } from './services/sesion.js';
import { portalService } from './services/portal.js';
import { registrarServiceWorker } from './services/instalacion.js';

const app = document.getElementById('app');

// Carga diferida: cada área se descarga solo cuando se usa
const vistaPublica = (archivo) => async (ctx) => (await import(`./public/${archivo}.js`)).render(ctx);
// Páginas armadas con bloques (su contenido se edita como datos)
const paginaPublica = (id) => async (ctx) => (await import('./public/pagina.js')).render({ ...ctx, paginaId: id });
const layoutPublico = async (el) => (await import('./public/layout.js')).montarLayout(el);
// Administración: solo con la sesión de demostración del perfil administrador
const vistaAdmin = (archivo) => async (ctx) => (await import(`./admin/${archivo}.js`)).render(ctx);
const layoutAdmin = async (el) => (await import('./admin/layout.js')).montarLayout(el);
const soloAdmin = (ctx) => (sesionService.esAdmin() ? null : '/ingreso?perfil=admin&volver=' + encodeURIComponent(ctx.camino));
const rutaAdmin = (patron, archivo) => definirRuta(patron, { area: 'admin', layout: layoutAdmin, vista: vistaAdmin(archivo), guarda: soloAdmin });
// Portal del pasajero: solo con la sesión de un pasajero; cada pantalla muestra únicamente sus datos
const vistaPortal = (archivo) => async (ctx) => (await import(`./portal/${archivo}.js`)).render(ctx);
const layoutPortal = async (el) => (await import('./portal/layout.js')).montarLayout(el);
const soloPasajero = (ctx) => (portalService.hayPasajero() ? null : '/ingreso?perfil=pasajero&volver=' + encodeURIComponent(ctx.camino));
const rutaPortal = (patron, archivo) => definirRuta(patron, { area: 'portal', layout: layoutPortal, vista: vistaPortal(archivo), guarda: soloPasajero });

function rutas() {
  definirRuta('/', { area: 'selector', vista: async (ctx) => (await import('./selector.js')).render(ctx) });
  definirRuta('/sitio', { area: 'publica', layout: layoutPublico, vista: vistaPublica('inicio') });
  definirRuta('/sitio/viajes', { area: 'publica', layout: layoutPublico, vista: vistaPublica('catalogo') });
  definirRuta('/sitio/eventos', { area: 'publica', layout: layoutPublico, vista: async (ctx) => (await import('./public/catalogo.js')).render({ ...ctx, modalidadFija: 'evento' }) });
  definirRuta('/sitio/viajes/:slug', { area: 'publica', layout: layoutPublico, vista: vistaPublica('viaje') });
  definirRuta('/sitio/calendario', { area: 'publica', layout: layoutPublico, vista: vistaPublica('calendario') });
  definirRuta('/sitio/nosotros', { area: 'publica', layout: layoutPublico, vista: paginaPublica('nosotros') });
  definirRuta('/sitio/promociones', { area: 'publica', layout: layoutPublico, vista: paginaPublica('promociones') });
  definirRuta('/sitio/contacto', { area: 'publica', layout: layoutPublico, vista: paginaPublica('contacto') });
  // Vista previa del editor visual: muestra borradores, por eso solo con la sesión de Administración
  definirRuta('/vista-previa/:id', { area: 'publica', layout: layoutPublico, vista: vistaPublica('vista-previa'), guarda: soloAdmin });
  definirRuta('/ingreso', { area: 'ingreso', vista: vistaAdmin('ingreso') });
  rutaAdmin('/admin', 'tablero');
  rutaAdmin('/admin/viajes', 'viajes');
  rutaAdmin('/admin/viajes/nuevo', 'viaje-form');
  rutaAdmin('/admin/viajes/:id/editar', 'viaje-form');
  rutaAdmin('/admin/viajes/:id/embarque', 'embarque');
  rutaAdmin('/admin/viajes/:id', 'viaje');
  rutaAdmin('/admin/pasajeros', 'pasajeros');
  rutaAdmin('/admin/pasajeros/:id', 'pasajero');
  rutaAdmin('/admin/reservas', 'reservas');
  rutaAdmin('/admin/reservas/:id', 'reserva');
  rutaAdmin('/admin/pagos', 'pagos');
  rutaAdmin('/admin/documentacion', 'documentacion');
  rutaAdmin('/admin/promociones', 'promociones');
  rutaAdmin('/admin/consultas', 'consultas');
  rutaAdmin('/admin/comunicaciones', 'comunicaciones');
  rutaAdmin('/admin/contenido', 'contenido');
  rutaAdmin('/admin/configuracion', 'configuracion');
  rutaPortal('/portal', 'inicio');
  rutaPortal('/portal/viajes', 'viajes');
  rutaPortal('/portal/reservas/:id', 'reserva');
  rutaPortal('/portal/pagos', 'pagos');
  rutaPortal('/portal/documentacion', 'documentacion');
  rutaPortal('/portal/menores', 'menores');
  rutaPortal('/portal/novedades', 'novedades');
  rutaPortal('/portal/datos', 'datos');
  definirRuta('*', { area: 'publica', layout: layoutPublico, vista: vistaPublica('no-encontrado') });
}

async function iniciar() {
  app.innerHTML = `<div class="carga"><img src="${CONFIG.logoClaro}" alt="WithYou"></div>`;
  try {
    await cargarIconos();
    const r = await db.iniciar();
    if (!db.esPersistente()) console.warn('[WithYou] El navegador no permite guardar datos: los cambios se pierden al cerrar.');
    if (r.instalacion === 'nueva') console.info('[WithYou] Datos de demostración instalados en este navegador.');
    rutas();
    iniciarRouter(app);
    // presentación comercial en curso (RoadMap abierto antes en esta pestaña): píldora para volver a la guía
    try { if (sessionStorage.getItem('withyou:roadmap:v1')) import('./components/roadmap.js').then((m) => m.iniciarPildora()); } catch (e) { /* sin almacenamiento */ }
  } catch (e) {
    console.error(e);
    const archivo = location.protocol === 'file:';
    app.innerHTML = `<div class="error-app"><div>
      <img src="${CONFIG.logoClaro}" alt="WithYou" style="width:220px;margin:0 auto 1.5rem">
      <h1>No pudimos iniciar la demostración</h1>
      <p>${archivo ? 'Abrí WithYou desde un servidor web (por ejemplo, GitHub Pages o un servidor local): el navegador no permite leer los datos al abrir el archivo directamente.' : 'No se pudieron cargar los datos iniciales. Revisá la conexión y recargá la página.'}</p>
      <button class="btn btn-acento" onclick="location.reload()">Reintentar</button></div></div>`;
  }
}

iniciar();
registrarServiceWorker();
