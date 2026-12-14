// Pagos y cuotas: cobranza del día (vencidas y por vencer), cuotas abiertas y pagos registrados.
// Los importes se agrupan por moneda: pesos y dólares nunca se suman.

import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { dinero, fechaNumerica, hoyISO } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { actualizarQuery } from '../router.js';
import { cuentasService, ESTADOS_CUOTA, porMoneda } from '../services/cuentas.js';
import { cabecera, chip, montos, filtroSelect, opciones, nombreArchivo, ponerFiltros } from './comun.js';
import { abrirRegistrarPago } from './acciones.js';

const VISTAS = [
  { id: 'vencidas', texto: 'Vencidas', filtro: (c) => c.estado === 'vencida' },
  { id: 'por_vencer', texto: 'Vencen en 7 días', filtro: (c) => c.estado === 'por_vencer' },
  { id: 'abiertas', texto: 'Todas las cuotas a cobrar', filtro: () => true },
  { id: 'pagos', texto: 'Pagos registrados', pagos: true }
];

function descargarCSV(nombre, filas) {
  const csv = filas.map((f) => f.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nombre + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function render(ctx) {
  let [cuotas, pagos] = await Promise.all([cuentasService.cuotasAbiertas(), cuentasService.pagosRegistrados()]);
  let vista = VISTAS.find((x) => x.id === ctx.query.get('vista')) || (cuotas.some((c) => c.estado === 'vencida') ? VISTAS[0] : VISTAS[2]);
  const filtros = { moneda: ctx.query.get('moneda') || '' };

  const el = crear(`<div>
    ${cabecera({ titulo: 'Pagos y cuotas', subtitulo: 'Cada pago se imputa a una cuota; el estado de la cuota sale de lo pagado. Por vencer: dentro de los próximos 7 días.', acciones: `<button type="button" class="btn btn-borde" data-exportar>${ico('download')}Exportar</button><button type="button" class="btn btn-marca" data-registrar>${ico('plus')}Registrar pago</button>` })}
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div class="resumen-barra" aria-live="polite"></div><div data-tabla></div></section>
  </div>`);

  const tCuotas = crearTabla({
    titulo: 'cuotas', marcador: 'Buscar por pasajero, viaje o concepto…',
    buscar: (c) => [c.pasajero?.nombre, c.viaje?.nombre, c.concepto, c.reserva.id].join(' '),
    ordenInicial: { clave: 'vence', dir: 'asc' },
    alClic: (c) => ctx.navegar(`/admin/reservas/${c.reserva.id}`),
    vacio: { titulo: 'No hay cuotas en esta vista', texto: 'Todo al día.', icono: 'circle-check' },
    columnas: [
      { clave: 'vence', titulo: 'Vence', orden: (c) => c.vencimiento, html: (c) => `<span class="celda-principal">${fechaNumerica(c.vencimiento)}</span><span class="celda-sub ${c.estado === 'vencida' ? 'monto-alerta' : ''}">${c.dias < 0 ? `Hace ${-c.dias} días` : c.dias === 0 ? 'Hoy' : `En ${c.dias} días`}</span>` },
      { clave: 'pasajero', titulo: 'Pasajero', orden: (c) => c.pasajero?.nombre, html: (c) => `<a class="celda-principal" href="#/admin/pasajeros/${esc(c.pasajero?.id)}">${esc(c.pasajero?.nombre || '—')}</a><span class="celda-sub">${esc(c.pasajero?.telefono || '')}</span>` },
      { clave: 'viaje', titulo: 'Viaje y concepto', orden: (c) => c.viaje?.nombre, html: (c) => `<span class="celda-principal" style="font-weight:600">${esc(c.viaje?.nombre || '—')}</span><span class="celda-sub">${esc(c.concepto)} · <a href="#/admin/reservas/${esc(c.reserva.id)}">${esc(c.reserva.id)}</a></span>` },
      { clave: 'saldo', titulo: 'Saldo', alinear: 'der', orden: (c) => c.saldo + (c.moneda === 'USD' ? 1e9 : 0), html: (c) => `<span class="celda-principal monto">${dinero(c.saldo, c.moneda)}</span>${c.parcial ? `<span class="celda-sub">de ${dinero(c.importe, c.moneda)} (pago parcial)</span>` : ''}` },
      { clave: 'estado', titulo: 'Estado', orden: (c) => c.estado, html: (c) => chip(ESTADOS_CUOTA, c.estado) },
      { clave: 'accion', titulo: '', alinear: 'der', clase: 'celda-fin', html: (c) => `<div class="celda-acciones"><button type="button" class="btn btn-suave btn-chico" data-pagar="${esc(c.id)}" data-reserva="${esc(c.reserva.id)}">${ico('wallet')}Registrar pago</button></div>` }
    ]
  });
  const tPagos = crearTabla({
    titulo: 'pagos', marcador: 'Buscar por pasajero, viaje, medio o comprobante…',
    buscar: (p) => [p.pasajero?.nombre, p.viaje?.nombre, p.concepto, p.medio, p.comprobante, p.reservaId].join(' '),
    ordenInicial: { clave: 'fecha', dir: 'desc' },
    alClic: (p) => ctx.navegar(`/admin/reservas/${p.reservaId}`),
    vacio: { titulo: 'Sin pagos registrados', icono: 'wallet' },
    columnas: [
      { clave: 'fecha', titulo: 'Fecha', orden: (p) => p.fecha + p.id, html: (p) => `<span class="celda-principal">${fechaNumerica(p.fecha)}</span><span class="celda-sub">${esc(p.id)}</span>` },
      { clave: 'pasajero', titulo: 'Pasajero', orden: (p) => p.pasajero?.nombre, html: (p) => `<span class="celda-principal" style="font-weight:600">${esc(p.pasajero?.nombre || '—')}</span><span class="celda-sub">${esc(p.viaje?.nombre || '')}</span>` },
      { clave: 'concepto', titulo: 'Concepto', orden: (p) => p.concepto, html: (p) => `${esc(p.concepto)}<span class="celda-sub"><a href="#/admin/reservas/${esc(p.reservaId)}">${esc(p.reservaId)}</a></span>` },
      { clave: 'medio', titulo: 'Medio', orden: (p) => p.medio, html: (p) => `${esc(p.medio)}${p.comprobante ? `<span class="celda-sub">${esc(p.comprobante)}</span>` : ''}` },
      { clave: 'importe', titulo: 'Importe', alinear: 'der', orden: (p) => p.importe + (p.moneda === 'USD' ? 1e9 : 0), html: (p) => `<span class="celda-principal monto">${dinero(p.importe, p.moneda)}</span>` }
    ]
  });
  const marco = $('[data-tabla]', el);
  marco.append(tCuotas.elemento, tPagos.elemento);
  const filtroHtml = filtroSelect('moneda', 'Moneda', opciones([['ARS', 'Solo pesos'], ['USD', 'Solo dólares']], filtros.moneda, 'Pesos y dólares'));
  ponerFiltros(tCuotas, filtroHtml);
  ponerFiltros(tPagos, filtroHtml);

  const visiblesCuotas = () => cuotas.filter((c) => !vista.pagos && vista.filtro(c) && (!filtros.moneda || c.moneda === filtros.moneda));
  const visiblesPagos = () => pagos.filter((p) => !filtros.moneda || p.moneda === filtros.moneda);
  function aplicar(opc) {
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${x.pagos ? pagos.length : cuotas.filter(x.filtro).length}</b></button>`).join('');
    tCuotas.elemento.hidden = Boolean(vista.pagos);
    tPagos.elemento.hidden = !vista.pagos;
    $$('[data-filtro="moneda"]', el).forEach((s) => (s.value = filtros.moneda));
    if (vista.pagos) {
      const lista = visiblesPagos();
      tPagos.establecer(lista, opc);
      const mes = hoyISO().slice(0, 7);
      $('.resumen-barra', el).innerHTML = `<div><span>Cobrado en total</span><strong>${montos(porMoneda(lista, 'importe'))}</strong></div><div><span>Cobrado este mes</span><strong>${montos(porMoneda(lista.filter((p) => p.fecha.startsWith(mes)), 'importe'))}</strong></div><div><span>Pagos</span><strong>${lista.length}</strong></div>`;
    } else {
      const lista = visiblesCuotas();
      tCuotas.establecer(lista, opc);
      $('.resumen-barra', el).innerHTML = `<div><span>Saldo de la vista</span><strong>${montos(porMoneda(lista, 'saldo'), { vacio: 'Nada' })}</strong></div><div><span>Cuotas</span><strong>${lista.length}</strong></div><div><span>Reservas</span><strong>${new Set(lista.map((c) => c.reserva.id)).size}</strong></div>`;
    }
    actualizarQuery({ vista: vista.id, moneda: filtros.moneda });
  }
  async function recargar() { [cuotas, pagos] = await Promise.all([cuentasService.cuotasAbiertas(), cuentasService.pagosRegistrados()]); aplicar({ conservarPagina: true }); }

  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); return; }
    const pg = e.target.closest('[data-pagar]');
    if (pg) { if (await abrirRegistrarPago({ reservaId: pg.dataset.reserva, cuotaId: pg.dataset.pagar })) recargar(); return; }
    if (e.target.closest('[data-registrar]')) { if (await abrirRegistrarPago()) recargar(); return; }
    if (e.target.closest('[data-exportar]')) {
      if (vista.pagos) descargarCSV(nombreArchivo('withyou-pagos'), [['Fecha', 'Pago', 'Reserva', 'Pasajero', 'Viaje', 'Concepto', 'Medio', 'Comprobante', 'Moneda', 'Importe'], ...visiblesPagos().map((p) => [p.fecha, p.id, p.reservaId, p.pasajero?.nombre, p.viaje?.nombre, p.concepto, p.medio, p.comprobante, p.moneda, p.importe])]);
      else descargarCSV(nombreArchivo('withyou-cuotas-' + vista.id), [['Vencimiento', 'Reserva', 'Pasajero', 'Teléfono', 'Viaje', 'Concepto', 'Estado', 'Moneda', 'Importe', 'Pagado', 'Saldo'], ...visiblesCuotas().map((c) => [c.vencimiento, c.reserva.id, c.pasajero?.nombre, c.pasajero?.telefono, c.viaje?.nombre, c.concepto, ESTADOS_CUOTA[c.estado].texto, c.moneda, c.importe, c.pagado, c.saldo])]);
    }
  });
  el.addEventListener('change', (e) => { const s = e.target.closest('[data-filtro]'); if (s) { filtros[s.dataset.filtro] = s.value; aplicar(); } });
  aplicar();
  // ?registrar=1 abre el formulario; con &reserva=R-… trae esa reserva y su próxima cuota
  if (ctx.query.get('registrar')) setTimeout(async () => { if (await abrirRegistrarPago({ reservaId: (await import('../services/db.js')).db.buscar('reservas', ctx.query.get('reserva') || '')?.id || null })) recargar(); }, 0);
  return el;
}
