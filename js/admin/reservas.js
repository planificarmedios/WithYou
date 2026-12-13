// Reservas: inscripciones de pasajeros en viajes, con estado y avance de pago.

import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { dinero, fechaNumerica } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { actualizarQuery } from '../router.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { RESERVA_ACTIVA } from '../services/cuentas.js';
import { cabecera, chip, filtroSelect, opciones, ponerFiltros } from './comun.js';
import { abrirNuevaReserva } from './reserva-form.js';

const VISTAS = [
  { id: 'activas', texto: 'Activas', filtro: (r) => RESERVA_ACTIVA.includes(r.estado) },
  { id: 'pendiente', texto: 'Pendientes de seña', filtro: (r) => r.estado === 'pendiente' },
  { id: 'consulta', texto: 'Consultas', filtro: (r) => r.estado === 'consulta' },
  { id: 'cancelado', texto: 'Canceladas', filtro: (r) => r.estado === 'cancelado' },
  { id: 'todas', texto: 'Todas', filtro: () => true }
];

export async function render(ctx) {
  const reservas = await reservasService.listar();
  const q = ctx.query;
  let vista = VISTAS.find((x) => x.id === (q.get('vista') || q.get('estado'))) || VISTAS[0];
  const filtros = { viaje: q.get('viaje') && !q.get('nueva') ? q.get('viaje') : '' };
  const viajes = [...new Map(reservas.filter((r) => r.viaje).map((r) => [r.viaje.id, r.viaje])).values()].sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));

  const el = crear(`<div>
    ${cabecera({ titulo: 'Reservas', subtitulo: 'Pre-reservadas y confirmadas ocupan lugar y tienen plan de cuotas. Consultas y pendientes de seña, todavía no.', acciones: `<button type="button" class="btn btn-marca" data-nueva>${ico('plus')}Nueva reserva</button>` })}
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div data-tabla></div></section>
  </div>`);
  const tabla = crearTabla({
    titulo: 'reservas', marcador: 'Buscar por pasajero, DNI, viaje o número…',
    buscar: (r) => [r.id, r.pasajero?.nombre, r.pasajero?.dni, r.viaje?.nombre, ESTADOS_RESERVA[r.estado]?.texto].join(' '),
    ordenInicial: { clave: 'fecha', dir: 'desc' },
    alClic: (r) => ctx.navegar(`/admin/reservas/${r.id}`),
    vacio: { titulo: 'Sin reservas en esta vista', icono: 'ticket' },
    columnas: [
      { clave: 'fecha', titulo: 'Reserva', orden: (r) => r.fecha + r.id, html: (r) => `<a class="celda-principal" href="#/admin/reservas/${esc(r.id)}">${esc(r.id)}</a><span class="celda-sub">${fechaNumerica(r.fecha)}</span>` },
      { clave: 'pasajero', titulo: 'Pasajero', orden: (r) => r.pasajero?.nombre, html: (r) => `<span class="celda-principal" style="font-weight:600">${esc(r.pasajero?.nombre || '—')}</span><span class="celda-sub">${r.pasajero?.dni ? `DNI ${esc(r.pasajero.dni)}` : ''}</span>` },
      { clave: 'viaje', titulo: 'Viaje', orden: (r) => r.viaje?.fechaSalida, html: (r) => `<span class="celda-principal" style="font-weight:600">${esc(r.viaje?.nombre || '—')}</span><span class="celda-sub">Sale ${r.viaje ? fechaNumerica(r.viaje.fechaSalida) : '—'}</span>` },
      { clave: 'estado', titulo: 'Estado', orden: (r) => r.estado, html: (r) => chip(ESTADOS_RESERVA, r.estado) },
      { clave: 'pago', titulo: 'Pagado', orden: (r) => (r.cuenta && r.cuenta.total ? r.cuenta.pagado / r.cuenta.total : -1), html: (r) => {
        const c = r.cuenta;
        if (!c || !RESERVA_ACTIVA.includes(r.estado)) return `<span class="celda-sub">${dinero(r.importe, r.moneda)}</span>`;
        const pct = c.total ? Math.round((c.pagado / c.total) * 100) : 0;
        return `<div style="min-width:120px"><span class="celda-principal monto" style="font-weight:600">${dinero(c.pagado, r.moneda)} <small class="texto-suave">de ${dinero(c.total, r.moneda)}</small></span><div class="barra-pago"><span style="width:${pct}%"></span></div></div>`;
      } },
      { clave: 'saldo', titulo: 'Saldo', alinear: 'der', orden: (r) => (RESERVA_ACTIVA.includes(r.estado) && r.cuenta ? r.cuenta.saldo + (r.moneda === 'USD' ? 1e9 : 0) : -1), html: (r) => {
        const c = r.cuenta;
        if (!c || !RESERVA_ACTIVA.includes(r.estado)) return '<span class="texto-suave">—</span>';
        if (!c.saldo) return '<span class="chip chip-mar">Pagada</span>';
        return `<span class="celda-principal monto">${dinero(c.saldo, r.moneda)}</span><span class="celda-sub">${c.vencido ? `<span class="monto-alerta">${c.cuotasVencidas} vencida${c.cuotasVencidas > 1 ? 's' : ''}</span>` : c.proxima ? `Próx. ${fechaNumerica(c.proxima.vencimiento)}` : ''}</span>`;
      } }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  ponerFiltros(tabla, filtroSelect('viaje', 'Viaje', opciones(viajes.map((v) => [v.id, `${v.nombre} · ${fechaNumerica(v.fechaSalida)}`]), filtros.viaje, 'Todos los viajes')));

  function aplicar() {
    const base = reservas.filter((r) => !filtros.viaje || r.viajeId === filtros.viaje);
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${base.filter(x.filtro).length}</b></button>`).join('');
    tabla.establecer(base.filter(vista.filtro));
    actualizarQuery({ vista: vista.id === 'activas' ? '' : vista.id, viaje: filtros.viaje });
  }
  const nueva = async (inicial = {}) => { const r = await abrirNuevaReserva(inicial); if (r) ctx.navegar(`/admin/reservas/${r.id}`); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); }
    if (e.target.closest('[data-nueva]')) nueva();
  });
  $$('[data-filtro]', el).forEach((s) => s.addEventListener('change', () => { filtros[s.dataset.filtro] = s.value; aplicar(); }));
  aplicar();
  if (q.get('nueva')) setTimeout(() => nueva({ pasajeroId: q.get('pasajero') || '', viajeId: q.get('viaje') || '' }), 0);
  return el;
}
