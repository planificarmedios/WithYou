// Pasajeros: base centralizada de clientes e interesados, con saldo y documentación pendiente.

import { crear, esc, ico, $ } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { actualizarQuery } from '../router.js';
import { pasajerosService, ESTADOS_PASAJERO } from '../services/pasajeros.js';
import { cabecera, chip, montos } from './comun.js';
import { abrirFormPasajero } from './pasajero-form.js';

const tiene = (o) => Object.values(o || {}).some((x) => x > 0);
const VISTAS = [
  { id: 'todos', texto: 'Todos', filtro: (p) => p.estado !== 'inactivo' },
  { id: 'clientes', texto: 'Clientes', filtro: (p) => p.estado === 'confirmado' },
  { id: 'interesados', texto: 'Interesados', filtro: (p) => p.estado === 'interesado' },
  { id: 'deuda', texto: 'Con cuotas vencidas', filtro: (p) => tiene(p.vencido) },
  { id: 'documentacion', texto: 'Documentación pendiente', filtro: (p) => p.docsPendientes > 0 },
  { id: 'inactivos', texto: 'Inactivos', filtro: (p) => p.estado === 'inactivo' }
];

export async function render(ctx) {
  let pasajeros = await pasajerosService.listar();
  let vista = VISTAS.find((x) => x.id === ctx.query.get('vista')) || VISTAS[0];
  const el = crear(`<div>
    ${cabecera({ titulo: 'Pasajeros', subtitulo: 'Una sola ficha por persona: el DNI y el correo no se pueden repetir.', acciones: `<button type="button" class="btn btn-marca" data-nuevo>${ico('plus')}Nuevo pasajero</button>` })}
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div data-tabla></div></section>
  </div>`);
  const tabla = crearTabla({
    titulo: 'pasajeros', marcador: 'Buscar por nombre, DNI, correo o teléfono…',
    buscar: (p) => p.busqueda,
    ordenInicial: { clave: 'nombre', dir: 'asc' },
    alClic: (p) => ctx.navegar(`/admin/pasajeros/${p.id}`),
    vacio: { titulo: 'Sin pasajeros', texto: 'Cargá el primero con «Nuevo pasajero».', icono: 'users' },
    columnas: [
      { clave: 'nombre', titulo: 'Pasajero', orden: (p) => p.nombreCompleto, html: (p) => `<a class="celda-principal" href="#/admin/pasajeros/${esc(p.id)}">${esc(p.nombreCompleto)}</a><span class="celda-sub">${p.dni ? `DNI ${esc(p.dni)}` : 'Sin DNI'} · ${esc(p.localidad || '—')}</span>` },
      { clave: 'contacto', titulo: 'Contacto', orden: (p) => p.email, html: (p) => `<span class="celda-principal" style="font-weight:600">${esc(p.telefono || '—')}</span><span class="celda-sub">${esc(p.email || 'Sin correo')}</span>` },
      { clave: 'viaje', titulo: 'Próximo viaje', orden: (p) => p.proximoViaje?.fechaSalida || '', html: (p) => (p.proximoViaje ? `<a class="celda-principal" style="font-weight:600" href="#/admin/viajes/${esc(p.proximoViaje.id)}">${esc(p.proximoViaje.nombre)}</a><span class="celda-sub">${fechaNumerica(p.proximoViaje.fechaSalida)}${p.viajes > 1 ? ` · ${p.viajes} viajes` : ''}</span>` : '<span class="texto-suave">—</span>') },
      { clave: 'saldo', titulo: 'Saldo', alinear: 'der', orden: (p) => (p.saldo.ARS || 0) + (p.saldo.USD || 0) * 1000, html: (p) => (tiene(p.saldo) ? `${montos(p.saldo)}${tiene(p.vencido) ? `<span class="celda-sub monto-alerta">Vencido: ${montos(p.vencido)}</span>` : ''}` : '<span class="texto-suave">—</span>') },
      { clave: 'docs', titulo: 'Documentación', orden: (p) => p.docsPendientes, html: (p) => (p.docsPendientes ? `<span class="chip chip-arena">${ico('file-text')}${p.docsPendientes} pendiente${p.docsPendientes > 1 ? 's' : ''}</span>` : '<span class="texto-suave">Al día</span>') },
      { clave: 'estado', titulo: 'Situación', orden: (p) => p.estado, html: (p) => chip(ESTADOS_PASAJERO, p.estado) }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  if (ctx.query.get('buscar')) tabla.buscarTexto(ctx.query.get('buscar'));

  function aplicar(opc) {
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${pasajeros.filter(x.filtro).length}</b></button>`).join('');
    tabla.establecer(pasajeros.filter(vista.filtro), opc);
    actualizarQuery({ vista: vista.id === 'todos' ? '' : vista.id });
  }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); }
    if (e.target.closest('[data-nuevo]')) {
      const p = await abrirFormPasajero();
      if (p) ctx.navegar(`/admin/pasajeros/${p.id}`);
    }
  });
  aplicar();
  return el;
}
