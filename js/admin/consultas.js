// Consultas del sitio: seguimiento y paso a la base de pasajeros (sin duplicar personas).

import { crear, esc, ico, $ } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { abrirModal, avisar } from '../components/ui.js';
import { actualizarQuery } from '../router.js';
import { consultasService, ESTADOS_CONSULTA } from '../services/consultas.js';
import { cabecera, chip } from './comun.js';
import { abrirFormPasajero } from './pasajero-form.js';

const ORIGENES = { ficha: 'Ficha de un viaje', contacto: 'Página de contacto', calendario: 'Calendario', inicio: 'Página de inicio', promociones: 'Promociones' };
const VISTAS = [
  { id: 'abiertas', texto: 'Para responder', filtro: (c) => c.estado === 'nueva' },
  { id: 'respondidas', texto: 'Respondidas', filtro: (c) => c.estado === 'respondida' },
  { id: 'convertidas', texto: 'Ya son pasajeros', filtro: (c) => c.estado === 'convertida' },
  { id: 'todas', texto: 'Todas', filtro: () => true }
];
const hora = (iso) => String(iso).slice(11, 16);

export async function render(ctx) {
  let consultas = await consultasService.listar();
  let vista = VISTAS.find((x) => x.id === ctx.query.get('vista')) || (consultas.some((c) => c.estado === 'nueva') ? VISTAS[0] : VISTAS[3]);
  const el = crear(`<div>
    ${cabecera({ titulo: 'Consultas', subtitulo: 'Lo que llega desde los formularios del sitio. Al pasar una consulta a pasajero se controla que la persona no exista ya.' })}
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div data-tabla></div>
      <p class="panel-nota">${ico('info')}Las respuestas se envían por WhatsApp o correo desde la etapa 4. Por ahora, marcá la consulta como respondida al contestarla.</p></section>
  </div>`);
  const tabla = crearTabla({
    titulo: 'consultas', marcador: 'Buscar por nombre, correo, viaje o mensaje…',
    buscar: (c) => [c.nombre, c.email, c.telefono, c.viaje?.nombre, c.mensaje].join(' '),
    ordenInicial: { clave: 'fecha', dir: 'desc' },
    alClic: (c) => detalle(c),
    vacio: { titulo: 'No hay consultas en esta vista', icono: 'message-circle' },
    columnas: [
      { clave: 'fecha', titulo: 'Recibida', orden: (c) => c.fecha, html: (c) => `<span class="celda-principal">${fechaNumerica(c.fecha)}</span><span class="celda-sub">${hora(c.fecha)} h · ${esc(ORIGENES[c.origen] || c.origen || '')}</span>` },
      { clave: 'persona', titulo: 'Persona', orden: (c) => c.nombre, html: (c) => `<span class="celda-principal">${esc(c.nombre)}</span><span class="celda-sub">${esc(c.email)}${c.telefono ? ` · ${esc(c.telefono)}` : ''}</span>` },
      { clave: 'mensaje', titulo: 'Consulta', orden: (c) => c.viaje?.nombre || '', html: (c) => `<span class="celda-principal" style="font-weight:600">${esc(c.viaje?.nombre || 'Consulta general')}${c.pasajeros ? ` · ${c.pasajeros} pers.` : ''}</span><span class="celda-sub">${esc(c.mensaje.length > 90 ? c.mensaje.slice(0, 88) + '…' : c.mensaje)}</span>` },
      { clave: 'estado', titulo: 'Estado', orden: (c) => c.estado, html: (c) => `${chip(ESTADOS_CONSULTA, c.estado)}${c.pasajero ? `<span class="celda-sub"><a href="#/admin/pasajeros/${esc(c.pasajero.id)}">${esc(c.pasajero.nombre)}</a></span>` : ''}` },
      { clave: 'ir', titulo: '', alinear: 'der', clase: 'celda-fin', html: (c) => `<div class="celda-acciones"><button type="button" class="btn btn-suave btn-chico" data-ver="${esc(c.id)}">${ico('eye')}Ver</button></div>` }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);

  function aplicar(opc) {
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${consultas.filter(x.filtro).length}</b></button>`).join('');
    tabla.establecer(consultas.filter(vista.filtro), opc);
    actualizarQuery({ vista: vista.id === 'abiertas' ? '' : vista.id });
  }
  async function recargar() { consultas = await consultasService.listar(); aplicar({ conservarPagina: true }); }

  function detalle(c) {
    const cont = crear(`<div>
      <dl class="datos" style="margin-bottom:1rem">
        <div><dt>Recibida</dt><dd class="normal">${fechaNumerica(c.fecha)} · ${hora(c.fecha)} h</dd></div>
        <div><dt>Desde</dt><dd class="normal">${esc(ORIGENES[c.origen] || c.origen || '—')}</dd></div>
        <div><dt>Correo</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd></div>
        <div><dt>Teléfono</dt><dd>${esc(c.telefono || '—')}</dd></div>
        <div><dt>Viaje</dt><dd class="normal">${c.viaje ? `<a href="#/admin/viajes/${esc(c.viaje.id)}">${esc(c.viaje.nombre)}</a>` : 'Consulta general'}</dd></div>
        <div><dt>Personas</dt><dd class="normal">${c.pasajeros || '—'}</dd></div>
      </dl>
      <blockquote style="margin:0 0 1rem;padding:.9rem 1rem;border-radius:12px;background:var(--wy-lavanda-50);border-left:4px solid var(--wy-lavanda)">${esc(c.mensaje)}</blockquote>
      ${c.pasajero ? `<div class="aviso-form" style="margin-bottom:.5rem">${ico('user')}<span>${c.estado === 'convertida' ? 'Ya está en la base:' : 'Hay un pasajero con este correo:'} <a href="#/admin/pasajeros/${esc(c.pasajero.id)}">${esc(c.pasajero.nombre)}</a>.</span></div>` : ''}
    </div>`);
    const acciones = [];
    if (c.estado === 'nueva') acciones.push(`<button type="button" class="btn btn-borde" data-estado="respondida">${ico('check')}Marcar respondida</button>`);
    if (c.estado !== 'convertida') acciones.push(c.pasajero ? `<button type="button" class="btn btn-marca" data-vincular>${ico('user')}Asociar a ${esc(c.pasajero.nombre.split(' ')[0])}</button>` : `<button type="button" class="btn btn-marca" data-convertir>${ico('plus')}Crear pasajero</button>`);
    if (c.estado === 'nueva' || c.estado === 'respondida') acciones.push(`<button type="button" class="btn btn-borde" data-estado="descartada">Descartar</button>`);
    if (c.estado === 'descartada') acciones.push(`<button type="button" class="btn btn-borde" data-estado="nueva">Reabrir</button>`);
    const m = abrirModal({ titulo: c.nombre, subtitulo: `Consulta ${c.id}`, contenido: cont, ancho: true, pie: acciones.join('') || '<button type="button" class="btn btn-borde" data-cerrar>Cerrar</button>' });
    m.elemento.addEventListener('click', async (e) => {
      const be = e.target.closest('[data-estado]');
      if (be) { await consultasService.cambiarEstado(c.id, be.dataset.estado); m.cerrar(); avisar(`Consulta: ${ESTADOS_CONSULTA[be.dataset.estado].texto}`); recargar(); }
      if (e.target.closest('[data-vincular]')) { await consultasService.vincular(c.id, c.pasajero.id); m.cerrar(); avisar('Consulta asociada al pasajero', c.pasajero.nombre); recargar(); }
      if (e.target.closest('[data-convertir]')) {
        m.cerrar();
        const partes = c.nombre.trim().split(/\s+/);
        const p = await abrirFormPasajero({ titulo: 'Crear pasajero desde la consulta', inicial: { nombre: partes.slice(0, -1).join(' ') || partes[0], apellido: partes.length > 1 ? partes.at(-1) : '', email: c.email, telefono: c.telefono, estado: 'interesado', observaciones: `Consulta del ${fechaNumerica(c.fecha)}: ${c.mensaje}` } });
        if (p) { await consultasService.vincular(c.id, p.id); recargar(); }
      }
    });
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); }
    const v = e.target.closest('[data-ver]');
    if (v) detalle(consultas.find((x) => x.id === v.dataset.ver));
  });
  aplicar();
  const pedida = ctx.query.get('id') && consultas.find((c) => c.id === ctx.query.get('id'));
  if (pedida) setTimeout(() => detalle(pedida), 0);
  return el;
}
