// Diseño del panel de Administración: menú lateral (desplegable en celulares y tablets), barra superior con avisos y salida.

import { CONFIG } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { fechaLarga, hoyISO } from '../components/format.js';
import { sesionService } from '../services/sesion.js';
import { notificacionesService } from '../services/notificaciones.js';
import { db } from '../services/db.js';
import { cuentasService } from '../services/cuentas.js';
import { documentosService } from '../services/documentos.js';
import { comunicacionesService } from '../services/comunicaciones.js';

const MENU = [
  { grupo: 'Operación' },
  { texto: 'Tablero', icono: 'layout-dashboard', enlace: '#/admin', activo: (c) => c === '/admin' },
  { texto: 'Viajes y traslados', icono: 'plane', enlace: '#/admin/viajes', activo: (c) => c.startsWith('/admin/viajes') },
  { texto: 'Pasajeros', icono: 'users', enlace: '#/admin/pasajeros', activo: (c) => c.startsWith('/admin/pasajeros') },
  { texto: 'Reservas', icono: 'ticket', enlace: '#/admin/reservas', activo: (c) => c.startsWith('/admin/reservas') },
  { texto: 'Pagos y cuotas', icono: 'wallet', enlace: '#/admin/pagos', activo: (c) => c.startsWith('/admin/pagos'), contador: 'vencidas' },
  { texto: 'Documentación', icono: 'file-text', enlace: '#/admin/documentacion', activo: (c) => c.startsWith('/admin/documentacion'), contador: 'documentos' },
  { grupo: 'Comercial' },
  { texto: 'Promociones', icono: 'badge-percent', enlace: '#/admin/promociones', activo: (c) => c.startsWith('/admin/promociones') },
  { texto: 'Consultas', icono: 'message-circle', enlace: '#/admin/consultas', activo: (c) => c.startsWith('/admin/consultas'), contador: 'consultas' },
  { texto: 'Comunicaciones', icono: 'send', enlace: '#/admin/comunicaciones', activo: (c) => c.startsWith('/admin/comunicaciones'), contador: 'comunicaciones' },
  { texto: 'Contenido del sitio', icono: 'globe', enlace: '#/admin/contenido', activo: (c) => c.startsWith('/admin/contenido') },
  { grupo: 'Agencia' },
  { texto: 'Configuración', icono: 'sliders-horizontal', enlace: '#/admin/configuracion', activo: (c) => c.startsWith('/admin/configuracion') }
];

export async function montarLayout(raiz) {
  const sesion = sesionService.actual();
  const el = crear(`
  <div class="adm">
    <a class="saltar" href="#admContenido">Saltar al contenido</a>
    <aside class="adm-lateral" id="admMenu" aria-label="Menú de Administración">
      <div class="adm-lateral-marca">
        <a href="#/admin"><img src="${CONFIG.logoClaro}" alt="WithYou"><small>Administración</small></a>
        <button type="button" class="boton-cerrar" data-cerrar-menu aria-label="Cerrar menú">${ico('x')}</button>
      </div>
      <nav class="adm-nav">
        ${MENU.map((m) => m.grupo ? `<div class="adm-nav-grupo">${esc(m.grupo)}</div>`
          : m.pronto ? `<a aria-disabled="true" title="Llega con la ${esc(m.pronto)}" tabindex="-1" style="opacity:.55;cursor:default">${ico(m.icono)}<span>${esc(m.texto)}</span><span class="pronto">${esc(m.pronto)}</span></a>`
          : `<a href="${m.enlace}" data-menu>${ico(m.icono)}<span>${esc(m.texto)}</span>${m.contador ? `<span class="contador" data-contador="${m.contador}" hidden></span>` : ''}</a>`).join('')}
      </nav>
      <div class="adm-usuario">
        <span class="adm-avatar">${esc((sesion?.nombre || 'A').charAt(0))}</span>
        <div><strong>${esc(sesion?.nombre || '')}</strong><span>${esc(sesion?.email || sesion?.usuario || '')}</span></div>
        <button type="button" data-salir aria-label="Salir" title="Salir">${ico('log-out')}</button>
      </div>
    </aside>
    <div class="adm-velo" data-cerrar-menu></div>
    <div class="adm-cuerpo">
      <header class="adm-superior">
        <button type="button" class="adm-menu" aria-label="Abrir menú" aria-controls="admMenu" aria-expanded="false">${ico('menu')}</button>
        <span class="adm-superior-titulo"></span>
        <span class="adm-fecha">${esc(fechaLarga(hoyISO()))}</span>
        <div class="adm-superior-acciones">
          <a class="btn btn-chico btn-borde btn-ver-sitio" href="#/sitio" title="Ver el sitio público">${ico('globe')}<span>Ver sitio</span></a>
          <button type="button" class="btn btn-chico btn-info btn-roadmap" data-roadmap title="Guía de la presentación comercial">${ico('route')}<span>RoadMap</span></button>
          <div class="adm-campana">
            <button type="button" class="adm-icono-btn" data-campana aria-label="Avisos" aria-expanded="false" aria-haspopup="true">${ico('bell')}<span class="punto" hidden></span></button>
          </div>
        </div>
      </header>
      <main id="admContenido" class="adm-principal" tabindex="-1"></main>
    </div>
    <div class="barra-demo"><span class="punto"></span><span class="texto-largo">Demostración · Administración</span><a href="#/">${ico('arrow-left')}Cambiar de perfil</a></div>
  </div>`);
  raiz.appendChild(el);

  const botonMenu = $('.adm-menu', el);
  const campana = $('[data-campana]', el);
  const abrirMenu = () => { el.classList.add('menu-abierto'); botonMenu.setAttribute('aria-expanded', 'true'); $('.adm-nav a[href]', el).focus(); };
  const cerrarMenu = () => { el.classList.remove('menu-abierto'); botonMenu.setAttribute('aria-expanded', 'false'); };
  botonMenu.addEventListener('click', abrirMenu);
  $('[data-roadmap]', el).addEventListener('click', async () => (await import('../components/roadmap.js')).abrirRoadmap());

  let panel = null;
  const cerrarAvisos = () => { panel?.remove(); panel = null; campana.setAttribute('aria-expanded', 'false'); };
  async function abrirAvisos() {
    const lista = await notificacionesService.delAdmin();
    panel = crear(`<div class="adm-avisos-panel" role="dialog" aria-label="Avisos">
      <header><strong>Avisos</strong>${lista.some((n) => !n.leida) ? '<button type="button" class="btn-texto" data-leer-todo>Marcar todo como leído</button>' : ''}</header>
      ${lista.length ? `<ul>${lista.slice(0, 12).map((n) => `<li class="${n.leida ? '' : 'no-leida'}"><a href="${n.destino}" data-aviso="${esc(n.id)}">${ico(n.tipo === 'consulta' ? 'message-circle' : n.tipo === 'pago' ? 'wallet' : n.tipo === 'documentacion' ? 'file-text' : 'bell')}<div><strong>${esc(n.titulo)}</strong><span>${esc(n.mensaje)}</span></div></a></li>`).join('')}</ul>` : '<div class="atencion-vacia">' + ico('circle-check') + 'Sin avisos.</div>'}
      <div class="pie-avisos">Avisos internos del panel. Los mensajes a pasajeros se gestionan en Comunicaciones.</div>
    </div>`);
    $('.adm-campana', el).appendChild(panel);
    campana.setAttribute('aria-expanded', 'true');
  }
  campana.addEventListener('click', (e) => { e.stopPropagation(); panel ? cerrarAvisos() : abrirAvisos(); });

  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-cerrar-menu]') || e.target.closest('.adm-nav a[href]')) cerrarMenu();
    const aviso = e.target.closest('[data-aviso]');
    if (aviso) { await notificacionesService.marcarLeida(aviso.dataset.aviso); cerrarAvisos(); }
    if (e.target.closest('[data-leer-todo]')) { e.stopPropagation(); await notificacionesService.marcarTodasLeidas(); cerrarAvisos(); abrirAvisos(); }
    if (e.target.closest('[data-salir]')) { sesionService.salir(); location.hash = '#/ingreso?perfil=admin'; }
  });
  const alClicAfuera = (e) => { if (panel && !e.target.closest('.adm-campana')) cerrarAvisos(); };
  const alTeclear = (e) => { if (e.key === 'Escape') { if (panel) { cerrarAvisos(); campana.focus(); } else if (el.classList.contains('menu-abierto')) { cerrarMenu(); botonMenu.focus(); } } };
  document.addEventListener('click', alClicAfuera);
  document.addEventListener('keydown', alTeclear);

  // Contadores del menú y de la campana (se recalculan cuando cambian los datos)
  let pendiente = null;
  async function contadores() {
    const [cuotas, docs, avisos] = await Promise.all([cuentasService.cuotasAbiertas(), documentosService.listar(), notificacionesService.delAdmin()]);
    const valores = { vencidas: cuotas.filter((c) => c.estado === 'vencida').length, documentos: docs.filter((d) => d.alerta).length, consultas: db.filtrar('consultas', (c) => c.estado === 'nueva').length, comunicaciones: comunicacionesService.resumen().abiertas };
    $$('[data-contador]', el).forEach((s) => { const n = valores[s.dataset.contador]; s.textContent = n; s.hidden = !n; });
    const noLeidas = avisos.filter((n) => !n.leida).length;
    const punto = $('.punto', campana); punto.textContent = noLeidas; punto.hidden = !noLeidas;
    campana.setAttribute('aria-label', noLeidas ? `Avisos: ${noLeidas} sin leer` : 'Avisos');
  }
  const quitarOyente = db.alCambiar(() => { clearTimeout(pendiente); pendiente = setTimeout(contadores, 60); });
  contadores();

  return {
    principal: $('#admContenido', el),
    alNavegar(ctx) {
      let titulo = 'Administración';
      $$('[data-menu]', el).forEach((a) => {
        const item = MENU.find((m) => m.enlace === a.getAttribute('href'));
        const activo = Boolean(item?.activo(ctx.camino));
        a.classList.toggle('activo', activo);
        if (activo) { a.setAttribute('aria-current', 'page'); titulo = item.texto; } else a.removeAttribute('aria-current');
      });
      $('.adm-superior-titulo', el).textContent = titulo;
      document.title = `${titulo} · WithYou Administración`;
      cerrarAvisos();
    },
    desmontar() { quitarOyente(); document.removeEventListener('click', alClicAfuera); document.removeEventListener('keydown', alTeclear); document.title = 'WithYou · ¡Viajemos juntos!'; }
  };
}
