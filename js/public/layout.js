// Diseño del sitio público: encabezado, menú móvil, pie, botón de WhatsApp y barra de demostración.

import { CONFIG } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { contenidoService } from '../services/contenido.js';
import { viajesService } from '../services/viajes.js';
import { abrirModal, activarRevelado } from '../components/ui.js';
import { abrirConsultaViaje } from '../components/formConsulta.js';
import { enlaceWhatsApp } from '../services/whatsapp.js';

const MENU = [
  { texto: 'Inicio', enlace: '#/sitio', activo: (c) => c === '/sitio' },
  { texto: 'Eventos', enlace: '#/sitio/eventos', activo: (c) => c === '/sitio/eventos' },
  { texto: 'Viajes', enlace: '#/sitio/viajes', activo: (c) => c.startsWith('/sitio/viajes') },
  { texto: 'Promociones', enlace: '#/sitio/promociones', activo: (c) => c === '/sitio/promociones' },
  { texto: 'Calendario', enlace: '#/sitio/calendario', activo: (c) => c === '/sitio/calendario' },
  { texto: 'Nosotros', enlace: '#/sitio/nosotros', activo: (c) => c === '/sitio/nosotros' },
  { texto: 'Contacto', enlace: '#/sitio/contacto', activo: (c) => c === '/sitio/contacto' }
];
const RUTAS_CON_PORTADA = [/^\/sitio$/, /^\/sitio\/viajes\/[^/]+$/];

export async function montarLayout(raiz) {
  const [agencia, categorias] = await Promise.all([contenidoService.agencia(), contenidoService.categorias()]);
  const anio = new Date().getFullYear();
  const el = crear(`
  <div class="sitio">
    <a class="saltar" href="#contenido">Saltar al contenido</a>
    <header class="encabezado" data-portada="no">
      <div class="contenedor encabezado-fila">
        <a class="marca" href="#/sitio" aria-label="WithYou, ir al inicio">
          <img class="logo-claro" src="${CONFIG.logoClaro}" alt="WithYou" width="190" height="34">
          <img class="logo-oscuro" src="${CONFIG.logoOscuro}" alt="" width="190" height="34" aria-hidden="true">
        </a>
        <nav class="menu" aria-label="Principal">
          ${MENU.map((m) => `<a href="${m.enlace}" data-menu>${esc(m.texto)}</a>`).join('')}
        </nav>
        <div class="encabezado-acciones">
          <button type="button" class="btn btn-chico btn-acento" data-consultar>${ico('message-circle')}<span>Consultar</span></button>
          <a class="btn btn-chico btn-cuenta" href="#/portal" title="Portal del pasajero">${ico('circle-user')}<span>Mi portal</span></a>
          <button type="button" class="btn-menu" aria-label="Abrir menú" aria-expanded="false" aria-controls="menuMovil">${ico('menu')}</button>
        </div>
      </div>
    </header>
    <div class="menu-movil" id="menuMovil" hidden>
      <div class="menu-movil-panel" role="dialog" aria-modal="true" aria-label="Menú">
        <div class="menu-movil-cabecera"><img src="${CONFIG.logoOscuro}" alt="WithYou" width="150"><button type="button" class="boton-cerrar" data-cerrar-menu aria-label="Cerrar menú">${ico('x')}</button></div>
        <nav>${MENU.map((m) => `<a href="${m.enlace}" data-menu>${esc(m.texto)}${ico('chevron-right')}</a>`).join('')}</nav>
        <button type="button" class="btn btn-acento btn-bloque" data-consultar>${ico('message-circle')}Hacer una consulta</button>
        <a class="btn btn-borde btn-bloque" href="#/portal">${ico('circle-user')}Portal del pasajero</a>
        <p class="menu-movil-contacto">${ico('phone')}${esc(agencia.telefono)}<br>${ico('mail')}${esc(agencia.email)}</p>
      </div>
    </div>
    <main id="contenido" class="principal" tabindex="-1"></main>
    <footer class="pie">
      <div class="pie-ola" aria-hidden="true"></div>
      <div class="contenedor pie-grilla">
        <div class="pie-marca">
          <img src="${CONFIG.logoClaro}" alt="WithYou" width="200">
          <p>${esc(agencia.lema)} Traslados y experiencias para compartir.</p>
          <div class="pie-redes">${agencia.redes.map((r) => `<a href="${esc(r.url)}" aria-label="${esc(r.red)}: ${esc(r.usuario)}" data-red="${esc(r.red)}">${ico(r.red)}</a>`).join('')}</div>
        </div>
        <details class="pie-col" data-pie-acordeon open>
          <summary><h3>Explorá</h3>${ico('chevron-down')}</summary>
          <ul class="pie-explora">
            <li><a href="#/sitio/eventos">Próximos eventos</a></li>
            <li><a href="#/sitio/viajes">Todos los viajes</a></li>
            <li class="pie-par"><a href="#/sitio/viajes?region=nacional" aria-label="Viajes por Argentina">Por Argentina</a><a href="#/sitio/viajes?region=internacional" aria-label="Viajes internacionales">Internacionales</a></li>
            <li class="pie-par"><a href="#/sitio/promociones">Promociones</a><a href="#/sitio/calendario" aria-label="Calendario de salidas">Calendario</a></li>
            <li class="pie-par"><a href="#/sitio/nosotros">Nosotros</a><a href="#/sitio/contacto">Contacto</a></li>
            <li><a class="pie-portal" href="#/portal">${ico('circle-user')}Portal del pasajero</a></li>
          </ul>
        </details>
        <details class="pie-col" data-pie-acordeon open>
          <summary><h3>Eventos y viajes</h3>${ico('chevron-down')}</summary>
          <div class="pie-cats-grupos">
            <p class="pie-etiqueta">Eventos</p>
            <ul class="pie-cats pie-cats-eventos">${categorias.filter((c) => c.modalidad === 'evento').map((c) => `<li><a href="#/sitio/eventos?categoria=${esc(c.id)}">${esc(c.nombre)}</a></li>`).join('')}</ul>
            <p class="pie-etiqueta">Viajes</p>
            <ul class="pie-cats">${categorias.filter((c) => c.modalidad === 'menores').map((c) => `<li><a href="#/sitio/viajes?modalidad=menores&amp;categoria=${esc(c.id)}">${esc(c.nombre)}</a></li>`).join('')}${categorias.filter((c) => !['evento', 'menores'].includes(c.modalidad)).map((c) => `<li><a href="#/sitio/viajes?categoria=${esc(c.id)}">${esc(c.nombre)}</a></li>`).join('')}</ul>
          </div>
        </details>
        <details class="pie-col" data-pie-acordeon open>
          <summary><h3>Hablemos</h3>${ico('chevron-down')}</summary>
          <ul class="pie-contacto">
            <li>${ico('map-pin')}<span>${esc(agencia.direccion)}</span></li>
            <li>${ico('phone')}<span>${esc(agencia.telefono)}</span></li>
            <li>${ico('message-circle')}<span><button type="button" class="enlace enlace-pie" data-whatsapp>WhatsApp ${esc(agencia.whatsapp)}</button></span></li>
            <li>${ico('mail')}<span>${esc(agencia.email)}</span></li>
            <li>${ico('clock')}<span>${String(agencia.horarios || '').split(' · ').map((t) => `<span class="pie-linea">${esc(t)}</span>`).join('')}</span></li>
          </ul>
        </details>
      </div>
      <div class="contenedor pie-legal">
        <span>© ${anio} ${esc(agencia.razonSocial)} · ${esc(agencia.legajo)}</span>
        <span class="pie-legal-enlaces"><button type="button" class="enlace" data-creditos>Créditos de las imágenes</button><a href="#/">Selector de la demostración</a></span>
      </div>
    </footer>
    <button type="button" class="volver-arriba" data-arriba aria-label="Volver al inicio de la página" title="Volver arriba" hidden>${ico('chevron-up')}</button>
    <button type="button" class="whatsapp-flotante" data-whatsapp aria-label="Escribinos por WhatsApp">${ico('message-circle')}<span>¿Hablamos?</span></button>
    <div class="barra-demo"><span class="punto"></span><span class="texto-largo">Demostración · Sitio público</span><a href="#/">${ico('arrow-left')}Cambiar de perfil</a></div>
  </div>`);
  raiz.appendChild(el);

  const encabezado = $('.encabezado', el);
  const menuMovil = $('#menuMovil', el);
  const botonMenu = $('.btn-menu', el);

  const arriba = $('[data-arriba]', el);
  const alDesplazar = () => {
    encabezado.classList.toggle('desplazado', window.scrollY > 30);
    arriba.hidden = window.scrollY < Math.max(500, window.innerHeight * 0.8);
  };
  // Volver al comienzo de la página (la portada), con desplazamiento suave salvo que se pida menos movimiento
  arriba.addEventListener('click', () => {
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: suave ? 'smooth' : 'auto' });
    $('#contenido', el).focus({ preventScroll: true });
  });

  // Pie: en celulares las secciones son acordeones (cerrados); en pantallas más anchas quedan siempre abiertas
  const pieAcordeon = window.matchMedia('(max-width: 760px)');
  const acordeones = $$('[data-pie-acordeon]', el);
  const aplicarPie = () => acordeones.forEach((d) => {
    d.open = !pieAcordeon.matches;
    const resumen = $('summary', d);
    if (pieAcordeon.matches) resumen.removeAttribute('tabindex'); else resumen.setAttribute('tabindex', '-1');
  });
  acordeones.forEach((d) => $('summary', d).addEventListener('click', (e) => { if (!pieAcordeon.matches) e.preventDefault(); }));
  pieAcordeon.addEventListener('change', aplicarPie);
  aplicarPie();

  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  const cerrarMenu = () => { menuMovil.hidden = true; botonMenu.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
  botonMenu.addEventListener('click', () => { menuMovil.hidden = false; botonMenu.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('nav a', menuMovil).focus(); });
  menuMovil.addEventListener('click', (e) => { if (e.target === menuMovil || e.target.closest('[data-cerrar-menu]') || e.target.closest('a')) cerrarMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menuMovil.hidden) cerrarMenu(); });

  el.addEventListener('click', async (e) => {
    if (e.target.closest('.encabezado [data-consultar], .menu-movil [data-consultar]')) { cerrarMenu(); abrirConsultaViaje(null, await viajesService.publicos(), 'contacto'); }
    if (e.target.closest('[data-whatsapp]')) abrirWhatsApp();
    if (e.target.closest('[data-red]')) { e.preventDefault(); abrirModal({ titulo: 'Redes sociales', contenido: '<p>En la demostración, los enlaces a las redes sociales no salen del sitio.</p>' }); }
    if (e.target.closest('[data-creditos]')) {
      const cr = await contenidoService.creditos();
      abrirModal({ titulo: 'Créditos de las imágenes', contenido: `<ul class="lista-creditos">${cr.map((c) => `<li><strong>${esc(c.imagen)}</strong> — ${esc(c.autor)} · ${esc(c.licencia)} · ${esc(c.fuente)}</li>`).join('')}</ul>` });
    }
  });

  // WhatsApp: muestra el mensaje y abre wa.me solo si la persona lo confirma (el número de la demostración es ficticio)
  function abrirWhatsApp() {
    const enlace = enlaceWhatsApp(agencia.whatsapp, agencia.whatsappMensaje);
    const contenido = crear(`<div class="whatsapp-previa">
      <p>Vas a abrir WhatsApp con este mensaje para <strong>${esc(agencia.whatsapp)}</strong>:</p>
      <blockquote>${esc(agencia.whatsappMensaje)}</blockquote>
      <p class="texto-suave">${ico('info')}Demostración: el número es ficticio. El mensaje se envía desde tu WhatsApp, no desde el sitio.</p>
      <div class="whatsapp-previa-acciones"><a class="btn btn-whatsapp" href="${esc(enlace)}" target="_blank" rel="noopener">${ico('message-circle')}Abrir WhatsApp</a></div>
    </div>`);
    abrirModal({ titulo: 'Escribinos por WhatsApp', contenido });
  }
  // La página de contacto pide abrir el mismo diálogo
  const alPedirWhatsApp = () => abrirWhatsApp();
  document.addEventListener('withyou:whatsapp', alPedirWhatsApp);

  return {
    principal: $('#contenido', el),
    alNavegar(ctx) {
      $$('[data-menu]', el).forEach((a) => {
        const item = MENU.find((m) => m.enlace === a.getAttribute('href'));
        const activo = item && item.activo(ctx.camino);
        a.classList.toggle('activo', Boolean(activo));
        if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      encabezado.dataset.portada = RUTAS_CON_PORTADA.some((r) => r.test(ctx.camino)) ? 'si' : 'no';
      alDesplazar();
      activarRevelado(el);
    },
    desmontar() { window.removeEventListener('scroll', alDesplazar); document.removeEventListener('withyou:whatsapp', alPedirWhatsApp); cerrarMenu(); }
  };
}
