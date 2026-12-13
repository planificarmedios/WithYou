// Diseño del portal del pasajero, pensado primero para el celular:
// barra superior con novedades y pestañas abajo (en pantallas grandes, las pestañas van arriba).

import { CONFIG } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { portalService } from '../services/portal.js';

const PESTANAS = [
  { texto: 'Inicio', icono: 'house', enlace: '#/portal', activo: (c) => c === '/portal' },
  { texto: 'Mis viajes', icono: 'plane', enlace: '#/portal/viajes', activo: (c) => c.startsWith('/portal/viajes') || c.startsWith('/portal/reservas') || c.startsWith('/portal/menores') },
  { texto: 'Pagos', icono: 'wallet', enlace: '#/portal/pagos', activo: (c) => c.startsWith('/portal/pagos'), contador: 'pagos' },
  { texto: 'Documentos', icono: 'file-text', enlace: '#/portal/documentacion', activo: (c) => c.startsWith('/portal/documentacion'), contador: 'documentos' },
  { texto: 'Mis datos', icono: 'user-round', enlace: '#/portal/datos', activo: (c) => c.startsWith('/portal/datos') }
];
const TITULOS = { '/portal/novedades': 'Novedades', '/portal/menores': 'Salidas de tus chicos' };

const enlaces = (clase) => PESTANAS.map((p) => `<a class="${clase}" href="${p.enlace}" data-pestana>${ico(p.icono)}<span>${esc(p.texto)}</span>${p.contador ? `<b class="pt-contador" data-contador="${p.contador}" hidden></b>` : ''}</a>`).join('');

export async function montarLayout(raiz) {
  const yo = await portalService.yo();
  const el = crear(`
  <div class="pt">
    <a class="saltar" href="#ptContenido">Saltar al contenido</a>
    <header class="pt-barra">
      <div class="pt-barra-in">
        <a class="pt-logo" href="#/portal" aria-label="WithYou · Inicio del portal"><img src="${CONFIG.logoOscuro}" alt="WithYou"><small>Mi viaje</small></a>
        <nav class="pt-nav" aria-label="Secciones del portal">${enlaces('pt-nav-enlace')}</nav>
        <div class="pt-barra-acciones">
          <a class="pt-campana" href="#/portal/novedades" aria-label="Novedades">${ico('bell')}<span class="punto" hidden></span></a>
          <a class="pt-yo" href="#/portal/datos" aria-label="Mis datos: ${esc(yo.nombre)} ${esc(yo.apellido)}" title="${esc(yo.nombre)} ${esc(yo.apellido)}">${esc(yo.nombre.charAt(0))}${esc(yo.apellido.charAt(0))}</a>
        </div>
      </div>
      <div class="pt-sin-conexion" role="status" hidden>${ico('info')}<span>Sin conexión: estás viendo la última información guardada en este dispositivo.</span></div>
    </header>
    <main id="ptContenido" class="pt-principal" tabindex="-1"></main>
    <nav class="pt-pestanas" aria-label="Secciones del portal">${enlaces('pt-pestana')}</nav>
    <div class="barra-demo pt-demo"><span class="punto"></span><span class="texto-largo">Demostración · Portal del pasajero</span><a href="#/">${ico('arrow-left')}Cambiar de perfil</a></div>
  </div>`);
  raiz.appendChild(el);

  // Aviso sin conexión
  const banda = $('.pt-sin-conexion', el);
  const conexion = () => { banda.hidden = navigator.onLine !== false; };
  window.addEventListener('online', conexion); window.addEventListener('offline', conexion); conexion();

  // Contadores: cuotas vencidas, documentos para resolver y novedades sin leer
  let pendiente = null;
  async function contadores() {
    if (!portalService.hayPasajero()) return;
    const d = await portalService.inicio();
    const valores = {
      pagos: d.atencion.some((a) => a.enlace === '#/portal/pagos' && a.nivel === 'alta') ? '!' : '',
      documentos: d.atencion.filter((a) => a.enlace === '#/portal/documentacion').length ? '!' : ''
    };
    $$('[data-contador]', el).forEach((s) => { const v = valores[s.dataset.contador]; s.textContent = v; s.hidden = !v; s.setAttribute('aria-label', 'Requiere atención'); });
    const punto = $('.pt-campana .punto', el);
    punto.textContent = d.noLeidas; punto.hidden = !d.noLeidas;
    $('.pt-campana', el).setAttribute('aria-label', d.noLeidas ? `Novedades: ${d.noLeidas} sin leer` : 'Novedades');
  }
  const quitar = portalService.alCambiar(() => { clearTimeout(pendiente); pendiente = setTimeout(contadores, 60); });
  contadores();

  return {
    principal: $('#ptContenido', el),
    alNavegar(ctx) {
      let titulo = TITULOS[ctx.camino] || 'Mi viaje';
      $$('[data-pestana]', el).forEach((a) => {
        const p = PESTANAS.find((x) => x.enlace === a.getAttribute('href'));
        const activo = Boolean(p?.activo(ctx.camino));
        a.classList.toggle('activo', activo);
        if (activo) { a.setAttribute('aria-current', 'page'); titulo = p.texto; } else a.removeAttribute('aria-current');
      });
      $('.pt-campana', el).classList.toggle('activo', ctx.camino === '/portal/novedades');
      document.title = `${titulo} · WithYou`;
    },
    desmontar() {
      quitar(); window.removeEventListener('online', conexion); window.removeEventListener('offline', conexion);
      document.title = 'WithYou · ¡Viajemos juntos!';
    }
  };
}
