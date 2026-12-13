// Novedades de la agencia para el pasajero. Se ven al entrar al portal (sin notificaciones Push).

import { crear, esc, ico, $ } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { portalService } from '../services/portal.js';
import { encabezado, vacio } from './comun.js';

const ICONOS = { viaje: 'plane', pago: 'wallet', documentacion: 'file-text', novedad: 'sparkles' };

export async function render() {
  let lista = await portalService.novedades();
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Novedades', 'Mensajes de la agencia sobre tus viajes. Lo urgente también te lo avisamos por WhatsApp.')}
    <div data-lista></div>
  </div>`);
  function dibujar() {
    const sinLeer = lista.filter((n) => !n.leida).length;
    $('[data-lista]', el).innerHTML = lista.length ? `
      <div class="pt-titulo-fila"><p class="texto-suave texto-chico" style="margin:0">${sinLeer ? `${sinLeer} sin leer` : 'Leíste todas.'}</p>${sinLeer ? '<button type="button" class="btn-texto texto-chico" data-todas>Marcar todas como leídas</button>' : ''}</div>
      <ul class="pt-novedades">${lista.map((n) => `<li class="${n.leida ? '' : 'no-leida'}">
        <span class="pt-novedad-ico">${ico(ICONOS[n.tipo] || 'bell')}</span>
        <div><div class="pt-novedad-cabeza"><strong>${esc(n.titulo)}</strong><time datetime="${esc(n.fecha)}">${fechaNumerica(n.fecha.slice(0, 10))}</time></div>
          <p>${esc(n.mensaje)}</p>
          ${n.leida ? '' : `<button type="button" class="btn-texto texto-chico" data-leida="${esc(n.id)}">${ico('check')}Marcar como leída</button>`}</div>
      </li>`).join('')}</ul>` : `<section class="pt-tarjeta">${vacio('bell', 'Todavía no hay novedades')}</section>`;
  }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-leida]');
    if (b) { await portalService.marcarLeida(b.dataset.leida); lista = await portalService.novedades(); dibujar(); }
    if (e.target.closest('[data-todas]')) { await portalService.marcarTodasLeidas(); lista = await portalService.novedades(); dibujar(); }
  });
  dibujar();
  return el;
}
