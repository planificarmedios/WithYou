// Bloques del sitio público y renderizador de páginas.
// Cada página se guarda como datos (lista ordenada de secciones con su tipo y sus propiedades)
// y este módulo la convierte en HTML. El editor visual (etapa D) modifica esos datos; nunca HTML ni CSS.
// Las propiedades editables de cada bloque y su validación están en bloques-esquema.js.
//
// Cada bloque define:
//   nombre   texto para el editor
//   datos    (props, ctx) => promesa con lo que necesita de los servicios (viajes, promociones, contenido)
//   html     (props, datos) => marcado de la sección
//   montar   (el, props, datos, ctx) => comportamiento (opcional)
//   vacio    (props) => motivo que muestra el editor cuando el bloque no tiene nada para mostrar (opcional)

import { imagen } from '../config.js';
import { crear, esc, ico, $, $$ } from './dom.js';
import { viajesService } from '../services/viajes.js';
import { contenidoService } from '../services/contenido.js';
import { promocionesService } from '../services/promociones.js';
import { tarjetaViaje, chipDisponibilidad, precioViaje } from './tarjetaViaje.js';
import { abrirVisor, abrirModal } from './ui.js';
import { mejorarSelect, autocompletar } from './desplegable.js';
import { abrirConsultaViaje, formularioConsulta } from './formConsulta.js';
import { dinero, fechaMedia, nombreMes, numero, aFecha, horaSalida } from './format.js';
import { enlaceSeguro, ESQUEMAS } from './bloques-esquema.js';

const CLASE_FONDO = { claro: '', suave: 'seccion-suave', noche: 'seccion-noche' };
const fondo = (p) => CLASE_FONDO[p.fondo] ?? '';
const oscuro = (p) => p.fondo === 'noche';

// Cabecera común de sección (antetítulo, título, texto y botón opcional a la derecha)
function cabecera(p, boton = '') {
  if (!p.antetitulo && !p.titulo && !p.texto && !boton) return '';
  return `<div class="cabecera-seccion revelar"><div>
    ${p.antetitulo ? `<span class="antetitulo ${oscuro(p) ? 'antetitulo-claro' : ''}">${esc(p.antetitulo)}</span>` : ''}
    ${p.titulo ? `<h2>${esc(p.titulo)}</h2>` : ''}${p.texto ? `<p>${esc(p.texto)}</p>` : ''}</div>${boton}</div>`;
}
const seccion = (p, interior) => `<section class="seccion ${fondo(p)}"><div class="contenedor">${interior}</div></section>`;
const estrellas = (n) => Array.from({ length: 5 }, (_, i) => `<span class="${i < n ? 'llena' : ''}">${ico('star')}</span>`).join('');
const ESTILO_BOTON = { marca: 'btn-marca', borde: 'btn-borde', acento: 'btn-acento', vidrio: 'btn-vidrio' };
// Botones configurables: solo rutas internas del sitio o dos acciones (consulta y WhatsApp)
function botones(lista = []) {
  return lista.filter((b) => b && b.texto).map((b) => {
    const clase = `btn ${ESTILO_BOTON[b.estilo] || 'btn-marca'}`;
    const interior = `${b.icono ? ico(b.icono) : ''}${esc(b.texto)}`;
    const destino = enlaceSeguro(b.enlace || '#/sitio');
    if (destino === 'accion:consulta') return `<button type="button" class="${clase}" data-consulta-general>${interior}</button>`;
    if (destino === 'accion:whatsapp') return `<button type="button" class="${clase}" data-whatsapp-contacto>${interior}</button>`;
    return `<a class="${clase}" href="${esc(destino)}">${interior}</a>`;
  }).join('');
}
// Texto con formato mínimo y seguro: se escapa todo y después se aplican **negrita**, *cursiva*, listas «- » y subtítulos «## »
export function textoEnriquecido(fuente) {
  const enLinea = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g, '$1<em>$2</em>');
  return String(fuente || '').replace(/\r/g, '').split(/\n\s*\n/).map((bloque) => {
    const lineas = bloque.split('\n').filter((l) => l.trim());
    if (!lineas.length) return '';
    if (lineas.every((l) => /^\s*[-•]\s+/.test(l))) return `<ul>${lineas.map((l) => `<li>${enLinea(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`;
    if (lineas.length === 1 && /^##\s+/.test(lineas[0])) return `<h3>${enLinea(lineas[0].replace(/^##\s+/, ''))}</h3>`;
    return `<p>${lineas.map(enLinea).join('<br>')}</p>`;
  }).join('');
}
// Enlace de YouTube o Vimeo → dirección para incrustar (sin cookies de seguimiento); cualquier otra cosa no se acepta
export function videoIncrustado(url) {
  const u = String(url || '').trim();
  let m = u.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#]|$)/);
  if (m) return { proveedor: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` };
  m = u.match(/^https:\/\/(?:www\.)?(?:player\.)?vimeo\.com\/(?:video\/)?(\d{6,12})(?:[/?#]|$)/);
  if (m) return { proveedor: 'Vimeo', src: `https://player.vimeo.com/video/${m[1]}?autoplay=1&dnt=1` };
  return null;
}
// Reemplaza {variables} de los textos configurables por datos calculados
const completar = (texto, vars) => String(texto || '').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

export const BLOQUES = {
  hero: {
    nombre: 'Portada principal con buscador',
    async datos() {
      const [destinos, meses, stats, categorias, publicos] = await Promise.all([viajesService.destinos(), viajesService.meses(), viajesService.estadisticas(), contenidoService.categorias(), viajesService.publicos()]);
      return { destinos, meses, stats, categorias, publicos, eventos: publicos.filter((v) => v.modalidad === 'evento') };
    },
    html(p, { destinos, meses, stats, categorias }) {
      return `<section class="hero" aria-label="Bienvenida">
      <div class="hero-foto" style="background-image:url('${imagen(p.imagen || 'hero-ruta-van')}')" role="img" aria-label="${esc(p.imagenTexto || 'Camioneta de viaje en una ruta entre montañas rojizas')}"></div>
      <div class="hero-velo" aria-hidden="true"></div>
      <div class="contenedor hero-contenido">
        ${p.antetitulo ? `<span class="antetitulo antetitulo-claro">${ico('sparkles')}${esc(p.antetitulo)}</span>` : ''}
        <h1>${esc(p.titulo)}${p.destacado ? `<br><span>${esc(p.destacado)}</span>` : ''}</h1>
        ${p.texto ? `<p class="hero-bajada">${esc(p.texto)}</p>` : ''}
        ${p.buscador ? `<form class="buscador" role="search" aria-label="Buscar viajes">
          <div class="buscador-campo" data-dsp-caja>
            ${ico(p.buscadorEventos ? 'ticket' : 'map-pin')}<div><label for="bDestino">${p.buscadorEventos ? 'Evento o destino' : 'Destino'}</label>
            <input id="bDestino" name="texto" placeholder="${p.buscadorEventos ? 'Un evento, una ciudad o un destino' : '¿A dónde querés ir?'}" autocomplete="off"></div>
          </div>
          <div class="buscador-campo" data-dsp-caja>
            ${ico('calendar')}<div><label for="bMes">Fecha de salida</label>
            <select id="bMes" name="mes"><option value="">Cualquier mes</option>${[...new Set(meses.map((m) => m.slice(0, 4)))].map((a) => `<optgroup label="${a}">${meses.filter((m) => m.startsWith(a)).map((m) => `<option value="${m}">${esc(nombreMes(m))}</option>`).join('')}</optgroup>`).join('')}</select></div>
          </div>
          <div class="buscador-campo" data-dsp-caja>
            ${ico('compass')}<div><label for="bCategoria">Tipo de salida</label>
            <select id="bCategoria" name="categoria"><option value="">Todos</option>${[['evento', 'Traslados a eventos'], ['turismo', 'Viajes turísticos'], ['menores', 'Salidas para chicos']].map(([m, titulo]) => { const lista = categorias.filter((c) => (c.modalidad || 'turismo') === m); return lista.length ? `<optgroup label="${titulo}">${lista.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div>
          </div>
          <button type="submit" class="btn btn-acento buscador-boton">${ico('search')}<span>Buscar viajes</span></button>
        </form>` : ''}
        ${p.botonEventos || p.botonViajes || p.botonConsulta ? `<div class="hero-acciones">
          ${p.botonEventos ? `<a class="btn btn-acento" href="#/sitio/eventos">${ico('ticket')}Ver los próximos eventos</a>` : ''}
          ${p.botonViajes ? `<a class="btn btn-vidrio" href="#/sitio/viajes">${ico('compass')}Explorar todos los viajes</a>` : ''}
          ${p.botonConsulta ? `<button type="button" class="btn btn-vidrio" data-consulta-general>${ico('message-circle')}Hacer una consulta</button>` : ''}
        </div>` : ''}
      </div>
      ${p.cifras === 'eventos' ? `<div class="contenedor hero-datos">
        <div><strong>${numero(stats.eventos)}</strong><span>eventos programados</span></div>
        <div><strong>${numero(stats.puntos)}</strong><span>puntos de encuentro en Mar del Plata</span></div>
        <div><strong>${numero(stats.viajeros)}</strong><span>pasajeros ya viajaron</span></div>
        <div><strong>${esc(dinero(stats.desdeEvento, 'ARS'))}</strong><span>ida y vuelta desde</span></div>
      </div>` : p.cifras ? `<div class="contenedor hero-datos">
        <div><strong>${numero(stats.salidas)}</strong><span>salidas programadas</span></div>
        <div><strong>${numero(stats.destinos)}</strong><span>países para descubrir</span></div>
        <div><strong>${numero(stats.viajeros)}</strong><span>viajeros nos eligieron</span></div>
        <div><strong>${esc(dinero(stats.desde, stats.monedaDesde))}</strong><span>precio desde, por persona</span></div>
      </div>` : ''}
    </section>`;
    },
    montar(el, p, d, { navegar }) {
      const buscador = $('.buscador', el);
      if (buscador) {
        // Desplegables propios (con búsqueda y grupos) en lugar de las listas nativas del navegador
        const salidas = (n) => `${n} ${n === 1 ? 'salida' : 'salidas'}`;
        const opcionesEventos = p.buscadorEventos ? d.eventos.map((v) => ({ valor: v.evento?.nombre || v.nombre, texto: v.nombre, detalle: `${fechaMedia(v.fechaSalida)} · ${v.destino}`, grupo: 'Eventos desde Mar del Plata' })) : [];
        autocompletar($('#bDestino', buscador), opcionesEventos.concat([...d.destinos].sort((a, b) => (a.region === b.region ? a.destino.localeCompare(b.destino, 'es') : a.region === 'nacional' ? -1 : 1))
          .map((x) => ({ valor: x.destino, texto: x.destino, detalle: x.region === 'nacional' ? salidas(x.salidas) : `${x.pais} · ${salidas(x.salidas)}`, grupo: x.region === 'nacional' ? 'Viajes por Argentina' : 'Viajes al exterior' }))));
        mejorarSelect($('#bMes', buscador), { variante: 'dsp-buscador', marcador: 'Buscar un mes…' });
        mejorarSelect($('#bCategoria', buscador), { variante: 'dsp-buscador', buscar: false });
        // Tocar cualquier parte del campo abre su control
        buscador.addEventListener('click', (e) => {
          const c = e.target.closest('.buscador-campo');
          if (c && !e.target.closest('input, button, label')) { const ctl = c.querySelector('input, .dsp-boton'); ctl?.focus(); if (ctl?.classList.contains('dsp-boton')) ctl.click(); }
        });
      }
      if (buscador) buscador.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = new URLSearchParams();
        for (const [k, v] of new FormData(e.target)) if (v) q.set(k, v);
        navegar('/sitio/viajes' + (q.toString() ? '?' + q : ''));
      });
    }
  },

  viajes: {
    nombre: 'Grilla de viajes',
    async datos(p) {
      const cantidad = Number(p.cantidad) || 6;
      const lista = p.fuente === 'proximos' ? (await viajesService.publicos()).filter((v) => !p.modalidad || (v.modalidad || 'turismo') === p.modalidad).slice(0, cantidad) : await viajesService.destacados(cantidad, p.modalidad);
      return { lista, categorias: await contenidoService.categorias() };
    },
    vacio: () => 'No hay viajes publicados que coincidan con este tipo de salida.',
    html(p, { lista, categorias }) {
      if (!lista.length) return '';
      const todos = p.modalidad === 'evento' ? ['#/sitio/eventos', 'Ver todos los eventos'] : p.modalidad === 'menores' ? ['#/sitio/viajes?modalidad=menores', 'Ver todas las salidas para chicos'] : p.modalidad === 'turismo' ? ['#/sitio/viajes?modalidad=turismo', 'Ver todos los viajes turísticos'] : ['#/sitio/viajes', 'Ver todos los viajes'];
      return seccion(p, cabecera(p, p.botonTodos ? `<a class="btn btn-borde" href="${todos[0]}">${todos[1]}${ico('arrow-right')}</a>` : '') +
        `<div class="grilla-viajes">${lista.map((v) => tarjetaViaje(v, categorias)).join('')}</div>`);
    }
  },

  // Agenda de los próximos eventos: fecha grande, horarios de salida y regreso, precio y disponibilidad
  agenda: {
    nombre: 'Agenda de próximos eventos',
    async datos(p) {
      const [publicos, categorias] = await Promise.all([viajesService.publicos(), contenidoService.categorias()]);
      return { lista: publicos.filter((v) => v.modalidad === 'evento').slice(0, Number(p.cantidad) || 5), categorias };
    },
    vacio: () => 'No hay traslados a eventos publicados.',
    html(p, { lista, categorias }) {
      if (!lista.length) return '';
      const dia = (iso) => aFecha(iso).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
      const mes = (iso) => aFecha(iso).toLocaleDateString('es-AR', { month: 'short' }).replace('.', '');
      return seccion(p, cabecera(p, p.botonTodos ? `<a class="btn btn-borde" href="#/sitio/eventos">Ver todos los eventos${ico('arrow-right')}</a>` : '') + `<ol class="agenda">
        ${lista.map((v) => { const cat = categorias.find((c) => c.id === v.categorias[0]); const punto = v.puntosEncuentro?.[0]; return `<li class="agenda-item revelar"><a href="#/sitio/viajes/${encodeURIComponent(v.slug)}">
          <div class="agenda-fecha" aria-label="${esc(fechaMedia(v.fechaSalida))}"><span>${esc(dia(v.fechaSalida))}</span><strong>${aFecha(v.fechaSalida).getDate()}</strong><span>${esc(mes(v.fechaSalida))}</span></div>
          <div class="agenda-foto"><img src="${imagen(v.imagen, true)}" alt="" loading="lazy"></div>
          <div class="agenda-info">
            <small>${cat ? `${ico(cat.icono)}${esc(cat.nombre)} · ` : ''}${esc(v.evento?.lugar || '')}, ${esc(v.destino)}</small>
            <h3>${esc(v.nombre)}</h3>
            <p><span>${ico('clock')}Sale ${esc(horaSalida(v))} h${punto ? ` de ${esc(punto.lugar)}` : ''}</span><span>${ico('rotate-ccw')}Regreso ${v.regreso?.llegada ? `${esc(v.regreso.llegada)} h` : 'en el día'}</span>${v.entrada === 'incluida' ? `<span class="agenda-entrada">${ico('ticket')}Con entrada</span>` : ''}</p>
          </div>
          <div class="agenda-precio"><div class="tv-precio ${v.promocion ? 'con-promo' : ''}">${precioViaje(v)}</div>${chipDisponibilidad(v.disponibilidad)}</div>
          <span class="agenda-ir" aria-hidden="true">${ico('arrow-right')}</span></a></li>`; }).join('')}
      </ol>`);
    }
  },

  // Pasos numerados (por ejemplo, «Cómo funciona un traslado») y, opcionalmente, los puntos de encuentro
  pasos: {
    nombre: 'Pasos y puntos de encuentro',
    vacio: () => 'Agregá al menos un paso.',
    html(p) {
      const pasos = p.pasos || [];
      if (!pasos.length) return '';
      return seccion(p, cabecera(p) + `<ol class="pasos">
        ${pasos.map((x, i) => `<li class="paso revelar"><span class="paso-numero">${i + 1}</span><span class="paso-icono">${ico(x.icono || 'check')}</span><h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p></li>`).join('')}
      </ol>
      ${p.puntos?.length ? `<div class="puntos revelar"><h3>${ico('map-pin')}${esc(p.puntosTitulo || 'Puntos de encuentro')}</h3><ul>
        ${p.puntos.map((x) => `<li><strong>${esc(x.lugar)}</strong><span>${esc(x.detalle || '')}</span></li>`).join('')}</ul>${p.puntosNota ? `<p>${esc(p.puntosNota)}</p>` : ''}</div>` : ''}`);
    }
  },

  categorias: {
    nombre: 'Tipos de viaje',
    async datos(p) {
      const [todas, publicos] = await Promise.all([contenidoService.categorias(), viajesService.publicos()]);
      const categorias = p.modalidad ? todas.filter((c) => (c.modalidad || 'turismo') === p.modalidad) : todas;
      return { categorias, cuenta: Object.fromEntries(categorias.map((c) => [c.id, publicos.filter((v) => v.categorias.includes(c.id)).length])) };
    },
    html(p, { categorias, cuenta }) {
      return seccion(p, cabecera(p) + `<div class="grilla-categorias ${categorias.length <= 5 ? 'grilla-categorias-5' : ''}">
        ${categorias.map((c) => `<a class="categoria revelar" href="${(c.modalidad || 'turismo') === 'evento' ? '#/sitio/eventos?' : c.modalidad === 'menores' ? '#/sitio/viajes?modalidad=menores&amp;' : '#/sitio/viajes?'}categoria=${esc(c.id)}">
          <span class="categoria-icono">${ico(c.icono)}</span><strong>${esc(c.nombre)}</strong>
          <small>${cuenta[c.id] ? `${cuenta[c.id]} ${cuenta[c.id] === 1 ? 'salida' : 'salidas'}` : 'Próximamente'}</small></a>`).join('')}
      </div>`);
    }
  },

  destinos: {
    nombre: 'Destinos populares',
    async datos(p) { return { destinos: (await viajesService.destinos()).slice(0, Number(p.cantidad) || 5) }; },
    vacio: () => 'No hay destinos con salidas publicadas.',
    html(p, { destinos }) {
      if (!destinos.length) return '';
      return seccion(p, cabecera(p) + `<div class="mosaico-destinos">
        ${destinos.map((d, i) => `<a class="destino revelar ${i === 0 ? 'destino-grande' : ''}" href="#/sitio/viajes?texto=${encodeURIComponent(d.destino)}">
          <img src="${imagen(d.imagen, i !== 0)}" alt="${esc(d.destino)}" loading="lazy">
          <div class="destino-info"><span class="chip chip-oscuro">${d.region === 'nacional' ? 'Argentina' : esc(d.pais)}</span>
          <h3>${esc(d.destino)}</h3><p>${d.salidas} ${d.salidas === 1 ? 'salida' : 'salidas'} · desde ${esc(dinero(d.desde, d.moneda))}</p></div>
          <span class="destino-flecha">${ico('arrow-right')}</span></a>`).join('')}
      </div>`);
    }
  },

  promociones: {
    nombre: 'Promociones vigentes',
    async datos(p) {
      const todas = await promocionesService.vigentes();
      const cantidad = Number(p.cantidad) || 0;
      return { lista: cantidad ? todas.slice(0, cantidad) : todas, total: todas.length };
    },
    vacio: () => 'No hay promociones vigentes: en el sitio este bloque no se muestra hasta que haya alguna.',
    html(p, { lista, total }) {
      // En la portada, sin promociones vigentes la sección no se muestra; en la página de promociones se avisa
      if (!lista.length) {
        return p.cantidad ? '' : seccion(p, cabecera(p) + `<div class="vacio tarjeta"><div class="vacio-ico">${ico('badge-percent')}</div><h3>No hay promociones vigentes en este momento</h3>
          <p>Mirá las próximas salidas o escribinos: te avisamos cuando haya una oportunidad.</p><div class="vacio-acciones"><a class="btn btn-marca btn-chico" href="#/sitio/viajes">Ver los viajes</a></div></div>`);
      }
      const boton = p.botonTodas && total > lista.length ? `<a class="btn btn-borde" href="#/sitio/promociones">Ver todas las promociones${ico('arrow-right')}</a>` : '';
      return seccion(p, cabecera(p, boton) + `<div class="grilla-promos">${lista.map((pr) => tarjetaPromocion(pr)).join('')}</div>`);
    },
    montar(el, p, { lista }) {
      $$('[data-promo-condiciones]', el).forEach((b) => b.addEventListener('click', () => {
        const pr = lista.find((x) => x.id === b.dataset.promoCondiciones);
        if (pr) abrirModal({ titulo: pr.titulo, subtitulo: `Válida hasta el ${fechaMedia(pr.fin)}`, contenido: `<p>${esc(pr.descripcion)}</p><h3 class="titulo-chico">Condiciones</h3><p>${esc(pr.condiciones)}</p>` });
      }));
    }
  },

  beneficios: {
    nombre: 'Beneficios',
    async datos() { return { beneficios: await contenidoService.beneficios() }; },
    html(p, { beneficios }) {
      return seccion(p, cabecera(p) + `<div class="grilla-beneficios">
        ${beneficios.map((b) => `<div class="beneficio revelar"><span class="beneficio-icono">${ico(b.icono)}</span><h3>${esc(b.titulo)}</h3><p>${esc(b.texto)}</p></div>`).join('')}
      </div>`);
    }
  },

  imagen_texto: {
    nombre: 'Imagen y texto',
    html(p) {
      const lista = (p.lista || []).filter(Boolean);
      const texto = `<div class="banner-texto">
          ${p.antetitulo ? `<span class="antetitulo">${esc(p.antetitulo)}</span>` : ''}
          <h2>${esc(p.titulo)}</h2>
          ${p.texto ? `<p>${esc(p.texto)}</p>` : ''}
          ${lista.length ? `<ul class="lista-check">${lista.map((t) => `<li>${ico('circle-check')}${esc(t)}</li>`).join('')}</ul>` : ''}
          ${(p.botones || []).length ? `<div class="banner-acciones">${botones(p.botones)}</div>` : ''}
        </div>`;
      const foto = `<div class="banner-foto"><img src="${imagen(p.imagen, true)}" alt="${esc(p.imagenTexto || p.titulo)}" loading="lazy"></div>`;
      const clases = ['banner-cuotas', 'revelar', p.variante === 'simple' ? 'banner-simple' : '', p.imagenLado === 'derecha' ? 'banner-invertido' : ''].filter(Boolean).join(' ');
      return `<section class="seccion ${fondo(p)}"><div class="contenedor ${clases}">${foto}${texto}</div></section>`;
    }
  },

  testimonios: {
    nombre: 'Testimonios',
    async datos(p) {
      // «primero»: los testimonios de esa modalidad (por ejemplo, eventos) van adelante; el resto conserva su orden
      const todos = await contenidoService.testimonios();
      const lista = p.primero ? todos.filter((t) => (t.modalidad || 'turismo') === p.primero).concat(todos.filter((t) => (t.modalidad || 'turismo') !== p.primero)) : todos;
      return { testimonios: lista.slice(0, Number(p.cantidad) || 6) };
    },
    html(p, { testimonios }) {
      return seccion(p, cabecera(p) + `<div class="grilla-testimonios">
        ${testimonios.map((t) => `<figure class="testimonio revelar">
          <span class="testimonio-comillas">${ico('quote')}</span>
          <div class="estrellas" aria-label="${t.puntuacion} de 5 estrellas">${estrellas(t.puntuacion)}</div>
          <blockquote>${esc(t.texto)}</blockquote>
          <figcaption><span class="avatar">${esc(t.nombre.charAt(0))}</span><span><strong>${esc(t.nombre)}</strong><small>${esc(t.ciudad)} · ${t.modalidad === 'evento' ? 'fue a' : 'viajó a'} ${esc(t.viaje)}</small></span></figcaption>
        </figure>`).join('')}
      </div>`);
    }
  },

  galeria: {
    nombre: 'Galería de fotos',
    async datos() { return { galeria: await contenidoService.galeria() }; },
    html(p, { galeria }) {
      return seccion(p, cabecera(p) + `<div class="galeria">
        ${galeria.map((g, i) => `<button type="button" class="galeria-item revelar g${i + 1}" data-foto="${i}" aria-label="Ver foto: ${esc(g.titulo)}">
          <img src="${imagen(g.imagen, true)}" alt="${esc(g.titulo)}" loading="lazy"><span>${esc(g.titulo)}</span></button>`).join('')}
      </div>`);
    },
    montar(el, p, { galeria }) {
      const fotos = galeria.map((g) => ({ src: imagen(g.imagen), titulo: g.titulo }));
      $$('[data-foto]', el).forEach((b) => b.addEventListener('click', () => abrirVisor(fotos, Number(b.dataset.foto))));
    }
  },

  contacto_banda: {
    nombre: 'Banda de contacto',
    async datos() { return { agencia: await contenidoService.agencia() }; },
    html(p, { agencia }) {
      return `<section class="seccion-contacto">
      <div class="contenedor contacto-banda revelar">
        <div>${p.antetitulo ? `<span class="antetitulo antetitulo-claro">${esc(p.antetitulo)}</span>` : ''}<h2>${esc(p.titulo)}</h2>
        <p>${ico('phone')}${esc(agencia.telefono)} · ${ico('mail')}${esc(agencia.email)}</p></div>
        <div class="contacto-banda-acciones">
          ${p.botonConsulta ? `<button type="button" class="btn btn-acento" data-consulta-general>${ico('send')}Hacer una consulta</button>` : ''}
          ${p.botonContacto ? `<a class="btn btn-vidrio" href="#/sitio/contacto">Ver datos de contacto</a>` : ''}
        </div>
      </div>
    </section>`;
    }
  },

  portada: {
    nombre: 'Portada de página',
    async datos(p, ctx) { return { vars: ctx.variables || {} }; },
    html(p, { vars }) {
      return `<section class="portada-chica" style="--foto:url('${imagen(p.imagen || 'planificacion')}')">
      <div class="contenedor">${p.antetitulo ? `<span class="antetitulo antetitulo-claro">${esc(p.antetitulo)}</span>` : ''}<h1>${esc(completar(p.titulo, vars))}</h1>
      ${p.texto ? `<p>${esc(completar(p.texto, vars))}</p>` : ''}</div>
    </section>`;
    }
  },

  cifras: {
    nombre: 'Cifras destacadas',
    vacio: () => 'Agregá al menos una cifra.',
    html(p) {
      const items = (p.items || []).filter((i) => i && i.valor);
      if (!items.length) return '';
      return seccion(p, `${p.titulo ? `<h2 class="cifras-titulo revelar">${esc(p.titulo)}</h2>` : ''}<div class="cifras">
        ${items.map((i) => `<div class="cifra revelar"><strong>${esc(i.valor)}</strong><span>${esc(i.texto)}</span></div>`).join('')}</div>`);
    }
  },

  contacto: {
    nombre: 'Formulario y datos de contacto',
    async datos(p, ctx) {
      const [agencia, publicos] = await Promise.all([contenidoService.agencia(), viajesService.publicos()]);
      return { agencia, publicos, viajeId: ctx.query?.get('viaje') || '' };
    },
    html(p, { agencia }) {
      return `<div class="contenedor contacto-grilla">
      <section class="tarjeta tarjeta-pad contacto-form" aria-labelledby="tituloForm">
        <h2 id="tituloForm">${esc(p.titulo || 'Envianos tu consulta')}</h2>
        ${p.texto ? `<p class="texto-suave">${esc(p.texto)}</p>` : ''}
        <div data-form></div>
      </section>
      <aside class="contacto-datos">
        <div class="dato-contacto"><span>${ico('phone')}</span><div><h3>Teléfono</h3><p>${esc(agencia.telefono)}</p></div></div>
        <div class="dato-contacto"><span>${ico('message-circle')}</span><div><h3>WhatsApp</h3><p>${esc(agencia.whatsapp)}</p><button type="button" class="enlace" data-whatsapp-contacto>Escribir por WhatsApp</button></div></div>
        <div class="dato-contacto"><span>${ico('mail')}</span><div><h3>Correo</h3><p>${esc(agencia.email)}</p></div></div>
        <div class="dato-contacto"><span>${ico('map-pin')}</span><div><h3>Oficina</h3><p>${esc(agencia.direccion)}</p></div></div>
        <div class="dato-contacto"><span>${ico('clock')}</span><div><h3>Horarios</h3><p>${esc(agencia.horarios)}</p></div></div>
        <div class="contacto-redes tarjeta tarjeta-pad">
          <h3>Seguinos</h3>
          ${agencia.redes.map((r) => `<a href="${esc(r.url)}" class="red" data-red-contacto="${esc(r.red)}">${ico(r.red)}<span><strong>${esc(r.red.charAt(0).toUpperCase() + r.red.slice(1))}</strong><small>${esc(r.usuario)}</small></span></a>`).join('')}
        </div>
      </aside>
    </div>`;
    },
    montar(el, p, { publicos, viajeId }) {
      $('[data-form]', el).replaceWith(formularioConsulta({ viajes: publicos, viajeId, origen: 'contacto' }));
      el.addEventListener('click', (e) => {
        const red = e.target.closest('[data-red-contacto]');
        if (red) { e.preventDefault(); abrirModal({ titulo: 'Redes sociales', contenido: `<p>En la demostración, el enlace a ${esc(red.dataset.redContacto)} no sale del sitio.</p>` }); }
      });
    }
  },

  preguntas: {
    nombre: 'Preguntas frecuentes',
    vacio: () => 'Agregá al menos una pregunta.',
    html(p) {
      const items = (p.items || []).filter((i) => i && i.pregunta);
      if (!items.length) return '';
      return `<section class="seccion ${fondo(p)}"><div class="contenedor preguntas">${cabecera(p)}
        <div class="acordeon">${items.map((i) => `<details class="pregunta"><summary>${esc(i.pregunta)}${ico('chevron-down')}</summary><p>${esc(i.respuesta)}</p></details>`).join('')}</div>
      </div></section>`;
    }
  },

  // Bloques agregados con el editor visual (etapa D)
  texto: {
    nombre: 'Texto',
    vacio: () => 'Escribí un título o un contenido.',
    html(p) {
      const cuerpo = textoEnriquecido(p.contenido);
      if (!cuerpo && !p.titulo && !p.antetitulo) return '';
      const clases = ['bloque-texto', 'revelar', p.alineacion === 'centro' ? 'bloque-texto-centro' : '', p.ancho === 'normal' ? '' : 'bloque-texto-angosto'].filter(Boolean).join(' ');
      return seccion(p, `<div class="${clases}">${cabecera({ ...p, texto: p.texto })}${cuerpo ? `<div class="texto-rico">${cuerpo}</div>` : ''}</div>`);
    }
  },

  columnas: {
    nombre: 'Columnas',
    vacio: () => 'Agregá al menos una columna.',
    html(p) {
      const items = (p.items || []).filter((i) => i && (i.titulo || i.texto));
      if (!items.length) return '';
      const cols = ['2', '3', '4'].includes(String(p.columnas)) ? ` columnas-${p.columnas}` : '';
      return seccion(p, cabecera(p) + `<div class="bloque-columnas${cols}">${items.map((i) => {
        const interior = `${i.icono ? `<span class="columna-icono">${ico(i.icono)}</span>` : ''}${i.titulo ? `<h3>${esc(i.titulo)}</h3>` : ''}${i.texto ? `<p>${esc(i.texto)}</p>` : ''}`;
        const destino = i.enlace ? enlaceSeguro(i.enlace) : '';
        return destino && !destino.startsWith('accion:') ? `<a class="columna columna-enlace revelar" href="${esc(destino)}">${interior}<span class="columna-ir">${ico('arrow-right')}</span></a>` : `<div class="columna revelar">${interior}</div>`;
      }).join('')}</div>`);
    }
  },

  botones: {
    nombre: 'Botones',
    vacio: () => 'Agregá al menos un botón con texto.',
    html(p) {
      const html = botones(p.botones);
      if (!html) return '';
      return `<section class="seccion seccion-botones ${fondo(p)}"><div class="contenedor bloque-botones ${p.alineacion === 'izquierda' ? '' : 'bloque-botones-centro'}">${html}</div></section>`;
    }
  },

  video: {
    nombre: 'Video',
    vacio: (p) => (p.url ? 'El enlace no es de YouTube ni de Vimeo: revisalo.' : 'Pegá el enlace de un video de YouTube o Vimeo.'),
    html(p) {
      const v = videoIncrustado(p.url);
      if (!v) return '';
      return seccion(p, cabecera(p) + `<div class="bloque-video revelar">
        <button type="button" class="video-fachada" data-video="${esc(v.src)}" aria-label="Reproducir el video${p.titulo ? ': ' + esc(p.titulo) : ''}">
          <img src="${imagen(p.imagen || 'festival-escenario')}" alt="" loading="lazy">
          <span class="video-play">${ico('play')}</span>
          <small>Video de ${v.proveedor} · se carga al tocarlo</small>
        </button></div>`);
    },
    montar(el, p) {
      const b = $('[data-video]', el);
      b?.addEventListener('click', () => {
        const marco = document.createElement('iframe');
        marco.src = b.dataset.video;
        marco.title = p.titulo || 'Video';
        marco.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        marco.allowFullscreen = true;
        marco.referrerPolicy = 'strict-origin-when-cross-origin';
        b.replaceWith(marco);
      });
    }
  },

  separador: {
    nombre: 'Separador',
    html(p) {
      const estilo = ['puntos', 'ola'].includes(p.estilo) ? p.estilo : 'linea';
      return `<div class="bloque-separador ${fondo(p)}" role="separator"><div class="contenedor"><span class="separador-${estilo} ${p.ancho === 'corto' ? 'separador-corto' : ''}"></span></div></div>`;
    }
  },

  espaciador: {
    nombre: 'Espacio',
    html(p) { return `<div class="bloque-espacio espacio-${['chico', 'grande'].includes(p.alto) ? p.alto : 'medio'} ${fondo(p)}" aria-hidden="true"></div>`; }
  },

  whatsapp: {
    nombre: 'Banda de WhatsApp',
    html(p) {
      return `<section class="seccion-contacto"><div class="contenedor whatsapp-banda revelar">
        <span class="whatsapp-banda-icono">${ico('message-circle')}</span>
        <div>${p.antetitulo ? `<span class="antetitulo">${esc(p.antetitulo)}</span>` : ''}<h2>${esc(p.titulo || '¿Hablamos por WhatsApp?')}</h2>${p.texto ? `<p>${esc(p.texto)}</p>` : ''}</div>
        <button type="button" class="btn btn-whatsapp" data-whatsapp-contacto>${ico('message-circle')}${esc(p.boton || 'Escribir por WhatsApp')}</button>
      </div></section>`;
    }
  }
};

// Tarjeta de una promoción (bloque de promociones)
export function tarjetaPromocion(pr) {
  const v = pr.viaje;
  return `<article class="tarjeta-promo revelar">
    <a class="tp-foto" href="#/sitio/viajes/${encodeURIComponent(v.slug)}" aria-label="Ver ${esc(v.nombre)}">
      <img src="${imagen(pr.imagen || v.imagen, true)}" alt="${esc(v.destino)}" loading="lazy" width="720" height="480">
      <span class="tp-descuento">${ico('badge-percent')}${pr.descuento} % off</span>
    </a>
    <div class="tp-cuerpo">
      <p class="tv-destino">${ico('map-pin')}${esc(v.destino)} · ${esc(v.region === 'nacional' ? 'Argentina' : v.pais)}</p>
      <h3>${esc(pr.titulo)}</h3>
      <p class="tp-texto">${esc(pr.textoComercial || pr.descripcion)}</p>
      <div class="tp-precios">
        <span class="tp-antes">${esc(dinero(v.precio, v.moneda))}</span>
        <strong>${esc(dinero(pr.precioFinal, v.moneda))}</strong><small>por persona</small>
      </div>
      <p class="tp-vence">${ico('clock')}Válida hasta el ${esc(fechaMedia(pr.fin))}</p>
      <div class="tp-acciones">
        <a class="btn btn-marca btn-chico" href="#/sitio/viajes/${encodeURIComponent(v.slug)}">Ver el viaje${ico('arrow-right')}</a>
        <button type="button" class="enlace" data-promo-condiciones="${esc(pr.id)}">Condiciones</button>
      </div>
    </div>
  </article>`;
}

// Aviso que el editor muestra en lugar de un bloque que no tiene nada para mostrar
function avisoEditor(s, motivo) {
  const nombre = ESQUEMAS[s.tipo]?.nombre || BLOQUES[s.tipo]?.nombre || s.tipo;
  return `<section class="previa-vacia"><div class="contenedor"><div>${ico('info')}<strong>${esc(nombre)}</strong><span>${esc(motivo)}</span></div></div></section>`;
}

// Arma una página a partir de su configuración publicada.
// Un bloque desconocido o con error no rompe la página: se omite y queda registrado en la consola.
// Con ctx.editor (vista previa del editor) se reciben también las secciones ocultas y los bloques vacíos muestran un aviso.
export async function renderPagina(pagina, ctx = {}) {
  const el = crear(`<div class="pagina-bloques pagina-${esc(pagina.id)}"></div>`);
  const preparadas = await Promise.all(pagina.secciones.map(async (s) => {
    const bloque = BLOQUES[s.tipo];
    if (!bloque) { console.warn('[WithYou] Bloque desconocido:', s.tipo); return ctx.editor ? { s, html: avisoEditor(s, 'Este tipo de bloque no existe en esta versión.') } : null; }
    try {
      const props = s.props || {};
      const datos = bloque.datos ? await bloque.datos(props, ctx) : {};
      const html = bloque.html(props, datos);
      if (html) return { s, bloque, props, datos, html };
      return ctx.editor ? { s, html: avisoEditor(s, bloque.vacio ? bloque.vacio(props) : 'Este bloque no tiene contenido para mostrar.') } : null;
    } catch (e) { console.error('[WithYou] Error en el bloque', s.id, e); return ctx.editor ? { s, html: avisoEditor(s, 'No se pudo mostrar este bloque.') } : null; }
  }));
  for (const item of preparadas.filter(Boolean)) {
    const nodo = crear(item.html);
    nodo.dataset.seccion = item.s.id;
    if (ctx.editor) { nodo.dataset.tipo = item.s.tipo; if (item.s.visible === false) nodo.classList.add('previa-oculta'); }
    el.appendChild(nodo);
    if (item.bloque?.montar) item.bloque.montar(nodo, item.props, item.datos, ctx);
  }
  // Botones «Hacer una consulta» de cualquier bloque
  $$('[data-consulta-general]', el).forEach((b) => b.addEventListener('click', async () => abrirConsultaViaje(null, await viajesService.publicos(), 'contacto')));
  // Enlace de WhatsApp de la página de contacto (lo resuelve el diseño del sitio)
  $$('[data-whatsapp-contacto]', el).forEach((b) => b.addEventListener('click', () => document.dispatchEvent(new CustomEvent('withyou:whatsapp'))));
  return el;
}
