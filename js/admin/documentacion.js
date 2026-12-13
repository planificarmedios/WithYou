// Documentación de los pasajeros: estado por reserva y alertas por fecha límite.
// Solo metadatos y estados: la demostración no recibe ni guarda archivos ni números de documento.

import { crear, esc, ico, $ } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { actualizarQuery } from '../router.js';
import { documentosService, ESTADOS_DOC, DIAS_AVISO_DOC, DOC_A_CORREGIR } from '../services/documentos.js';
import { TIPO_AUTORIZACION, textoAlcance } from '../services/menores.js';
import { cabecera, chip, filtroSelect, opciones, ponerFiltros } from './comun.js';
import { abrirEstadoDocumento } from './acciones.js';

const VISTAS = [
  { id: 'todas', texto: 'Requieren atención', filtro: (d) => Boolean(d.alerta) || DOC_A_CORREGIR.includes(d.estado) },
  { id: 'vencida', texto: 'Fuera de término', filtro: (d) => d.alerta === 'vencida' },
  { id: 'proxima', texto: `Vencen en ${DIAS_AVISO_DOC} días`, filtro: (d) => d.alerta === 'proxima' },
  { id: 'recibida', texto: 'Para revisar', filtro: (d) => d.estado === 'recibida' || d.estado === 'en_revision' },
  { id: 'observada', texto: 'Para corregir', filtro: (d) => DOC_A_CORREGIR.includes(d.estado) },
  { id: 'menores', texto: 'Autorizaciones de menores', filtro: (d) => d.tipo === TIPO_AUTORIZACION },
  { id: 'vigentes', texto: 'Todas las vigentes', filtro: () => true }
];

export async function render(ctx) {
  let docs = await documentosService.listar();
  const q = ctx.query;
  let vista = VISTAS.find((x) => x.id === (q.get('alerta') || q.get('estado') || q.get('vista'))) || VISTAS[0];
  if (q.get('buscar') && !q.get('alerta') && !q.get('vista')) vista = VISTAS.find((x) => x.id === 'vigentes');
  const filtros = { viaje: q.get('viaje') || '', tipo: '' };
  const viajes = [...new Map(docs.filter((d) => d.viaje).map((d) => [d.viaje.id, d.viaje])).values()].sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));
  const tipos = [...new Set(docs.map((d) => d.tipo))].sort();

  const el = crear(`<div>
    ${cabecera({ titulo: 'Documentación', subtitulo: `Estado de la documentación de cada reserva vigente. Avisa desde ${DIAS_AVISO_DOC} días antes de la fecha límite.` })}
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div data-tabla></div>
      <p class="panel-nota">${ico('shield-check')}Demostración: se registran solo estados, fechas y observaciones. No se piden ni se guardan documentos personales reales.</p></section>
  </div>`);
  const tabla = crearTabla({
    titulo: 'documentos', marcador: 'Buscar por pasajero, viaje o documento…',
    buscar: (d) => [d.pasajero?.nombre, d.viaje?.nombre, d.tipo, ESTADOS_DOC[d.estado]?.texto, d.observaciones].join(' '),
    ordenInicial: { clave: 'limite', dir: 'asc' },
    vacio: { titulo: 'Nada para revisar en esta vista', texto: 'La documentación está al día.', icono: 'circle-check' },
    columnas: [
      { clave: 'pasajero', titulo: 'Pasajero', orden: (d) => d.pasajero?.nombre, html: (d) => `<a class="celda-principal" href="#/admin/pasajeros/${esc(d.pasajeroId)}">${esc(d.pasajero?.nombre || '—')}</a><span class="celda-sub">${esc(d.pasajero?.telefono || '')}</span>` },
      { clave: 'viaje', titulo: 'Viaje', orden: (d) => d.viaje?.fechaSalida, html: (d) => `<span class="celda-principal" style="font-weight:600">${esc(d.viaje?.nombre || '—')}</span><span class="celda-sub">Sale ${d.viaje ? fechaNumerica(d.viaje.fechaSalida) : '—'} · <a href="#/admin/reservas/${esc(d.reservaId)}">${esc(d.reservaId)}</a></span>` },
      { clave: 'tipo', titulo: 'Documento', orden: (d) => d.tipo, html: (d) => `${esc(d.tipo)}${d.tipo === TIPO_AUTORIZACION ? `<span class="celda-sub">${ico('baby')}${esc(textoAlcance(d))}${d.otorgadaPor ? ` · ${esc(d.otorgadaPor)}` : ''}</span>` : ''}${d.observaciones ? `<span class="celda-sub" title="${esc(d.observaciones)}">${esc(d.observaciones.length > 60 ? d.observaciones.slice(0, 58) + '…' : d.observaciones)}</span>` : ''}` },
      { clave: 'limite', titulo: 'Fecha límite', orden: (d) => d.fechaLimite || '9999', html: (d) => `<span class="celda-principal">${d.fechaLimite ? fechaNumerica(d.fechaLimite) : '—'}</span>${d.alerta ? `<span class="celda-sub ${d.alerta === 'vencida' ? 'monto-alerta' : ''}">${d.alerta === 'vencida' ? `Venció hace ${-d.dias} días` : d.dias === 0 ? 'Vence hoy' : `Faltan ${d.dias} días`}</span>` : ''}` },
      { clave: 'estado', titulo: 'Estado', orden: (d) => d.estado, html: (d) => chip(ESTADOS_DOC, d.estado) },
      { clave: 'accion', titulo: '', alinear: 'der', clase: 'celda-fin', html: (d) => `<div class="celda-acciones"><button type="button" class="btn btn-suave btn-chico" data-doc="${esc(d.id)}">${ico('pencil')}Actualizar</button></div>` }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  ponerFiltros(tabla, filtroSelect('viaje', 'Viaje', opciones(viajes.map((v) => [v.id, v.nombre]), filtros.viaje, 'Todos los viajes')) + filtroSelect('tipo', 'Documento', opciones(tipos, '', 'Todos los documentos')));
  if (q.get('buscar')) tabla.buscarTexto(q.get('buscar'));

  function aplicar(opc) {
    const base = docs.filter((d) => (!filtros.viaje || d.viaje?.id === filtros.viaje) && (!filtros.tipo || d.tipo === filtros.tipo));
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${base.filter(x.filtro).length}</b></button>`).join('');
    tabla.establecer(base.filter(vista.filtro), opc);
    actualizarQuery({ vista: vista.id === 'todas' ? '' : vista.id, viaje: filtros.viaje });
  }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); return; }
    const bd = e.target.closest('[data-doc]');
    if (bd) { const d = docs.find((x) => x.id === bd.dataset.doc); if (await abrirEstadoDocumento(d)) { docs = await documentosService.listar(); aplicar({ conservarPagina: true }); } }
  });
  el.addEventListener('change', (e) => { const s = e.target.closest('[data-filtro]'); if (s) { filtros[s.dataset.filtro] = s.value; aplicar(); } });
  aplicar();
  return el;
}
