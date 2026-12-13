// Mis viajes: los que vienen (con su estado y saldo) y el historial.

import { imagen } from '../config.js';
import { crear, esc, ico, $ } from '../components/dom.js';
import { dinero, rangoFechas } from '../components/format.js';
import { actualizarQuery } from '../router.js';
import { portalService } from '../services/portal.js';
import { chip, encabezado, vacio, ESTADOS_PORTAL } from './comun.js';

function tarjeta(r) {
  const v = r.viaje;
  const avance = r.cuenta.total ? Math.round((r.cuenta.pagado / r.cuenta.total) * 100) : 0;
  const cuando = r.anterior ? (r.estado === 'cancelado' ? 'Reserva cancelada' : 'Viaje realizado') : r.dias === 0 ? 'Sale hoy' : r.dias === 1 ? 'Sale mañana' : `Faltan ${r.dias} días`;
  return `<li><a class="pt-viaje ${r.anterior ? 'anterior' : ''}" href="#/portal/reservas/${esc(r.id)}">
    <img src="${imagen(v?.imagen || 'hero-ruta-van', true)}" alt="" loading="lazy">
    <div class="pt-viaje-cuerpo">
      <div class="pt-viaje-fila">${chip(ESTADOS_PORTAL, r.estado)}<span class="pt-viaje-cuando">${esc(cuando)}</span></div>
      <h2>${esc(v?.nombre || 'Viaje')}</h2>
      <p>${v ? esc(rangoFechas(v.fechaSalida, v.fechaRegreso)) : ''}${v ? ` · ${esc(v.destino)}` : ''}</p>
      ${r.activa && !r.anterior ? `<div class="pt-avance chico"><span style="width:${avance}%"></span></div><small>${r.cuenta.saldo ? `Saldo ${dinero(r.cuenta.saldo, r.moneda)}${r.cuenta.vencido ? ` · <b class="monto-alerta">vencido ${dinero(r.cuenta.vencido, r.moneda)}</b>` : ''}` : 'Pagado por completo'}</small>` : ''}
    </div>
    ${ico('chevron-right', 'pt-flecha')}
  </a></li>`;
}

export async function render(ctx) {
  const { proximos, anteriores } = await portalService.viajes();
  let pestana = ctx.query.get('ver') === 'anteriores' ? 'anteriores' : 'proximos';
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Mis viajes', 'Tus reservas con WithYou: tocá una para ver el detalle, los pagos y la documentación.')}
    <div class="pt-segmentos" role="tablist" aria-label="Viajes">
      <button type="button" role="tab" data-ver="proximos">Próximos <b>${proximos.length}</b></button>
      <button type="button" role="tab" data-ver="anteriores">Historial <b>${anteriores.length}</b></button>
    </div>
    <div data-lista role="tabpanel"></div>
  </div>`);
  function dibujar() {
    el.querySelectorAll('[data-ver]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.ver === pestana)));
    const lista = pestana === 'proximos' ? proximos : anteriores;
    $('[data-lista]', el).innerHTML = lista.length ? `<ul class="pt-viajes">${lista.map(tarjeta).join('')}</ul>`
      : pestana === 'proximos' ? vacio('compass', 'No tenés viajes por delante', 'Mirá las próximas salidas en <a href="#/sitio/viajes">el sitio</a> y consultanos.') : vacio('luggage', 'Todavía no hay viajes en tu historial');
    actualizarQuery({ ver: pestana === 'anteriores' ? 'anteriores' : '' });
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-ver]'); if (b) { pestana = b.dataset.ver; dibujar(); } });
  dibujar();
  return el;
}
