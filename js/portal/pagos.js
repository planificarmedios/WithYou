// Mis pagos: saldo por moneda, cuotas con su vencimiento, cómo pagar y pagos registrados.
// El portal no cobra: el pasajero paga por los medios de la agencia y la agencia registra el pago.

import { crear, esc, ico } from '../components/dom.js';
import { dinero, fechaNumerica } from '../components/format.js';
import { db } from '../services/db.js';
import { portalService } from '../services/portal.js';
import { chip, montos, hayImporte, encabezado, cuandoVence, whatsAppAgencia, vacio, ESTADOS_CUOTA } from './comun.js';

export async function render() {
  const d = await portalService.pagos();
  const a = db.contenido('agencia');
  const firma = portalService.firma();
  const avisoPago = (c) => whatsAppAgencia(`Hola WithYou, soy ${firma}. Te envío el comprobante del pago de la ${c.concepto.toLowerCase()} de «${c.viaje}» (reserva ${c.reservaId}).`);
  // Por viaje: a la vista las vencidas y la próxima a pagar; el resto, plegado
  const grupos = [];
  d.cuotas.forEach((c) => { let g = grupos.find((x) => x.reservaId === c.reservaId); if (!g) grupos.push(g = { reservaId: c.reservaId, viaje: c.viaje, cuotas: [] }); g.cuotas.push(c); });
  grupos.forEach((g) => {
    const vencidas = g.cuotas.filter((c) => c.estado === 'vencida');
    const resto = g.cuotas.filter((c) => c.estado !== 'vencida');
    g.visibles = [...vencidas, ...resto.slice(0, 1)];
    g.siguientes = resto.slice(1);
  });
  const fila = (c, avisar) => `<li class="${c.estado}">
        <div><strong>${esc(c.concepto)}</strong><span>${esc(cuandoVence(c))}${c.parcial ? ` · pagaste ${dinero(c.pagado, c.moneda)}` : ''}</span>
          ${avisar ? `<a class="pt-avisar" href="${esc(avisoPago(c))}" target="_blank" rel="noopener">${ico('send')}Ya pagué: enviar comprobante</a>` : ''}</div>
        <div class="pt-cuota-monto"><b>${dinero(c.saldo, c.moneda)}</b>${c.estado === 'pendiente' ? '' : chip(ESTADOS_CUOTA, c.estado)}</div></li>`;
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Pagos', 'Tus cuotas y lo que ya pagaste. Los importes de viajes en pesos y en dólares se muestran por separado.')}

    <div class="pt-dos">
      <section class="pt-tarjeta pt-cifra ${hayImporte(d.vencido) ? 'alerta' : ''}">
        <span class="pt-cifra-titulo">${ico('wallet')}Saldo a pagar</span>
        <strong>${montos(d.saldo, 'Nada pendiente')}</strong>
        <small>${hayImporte(d.vencido) ? `Vencido: ${['ARS', 'USD'].filter((m) => d.vencido[m]).map((m) => dinero(d.vencido[m], m)).join(' · ')}` : 'Sin cuotas vencidas.'}</small>
      </section>
      <section class="pt-tarjeta pt-cifra">
        <span class="pt-cifra-titulo">${ico('circle-check')}Ya pagaste</span>
        <strong>${montos(d.pagado, 'Sin pagos todavía')}</strong>
        <small>${d.pagos.length} ${d.pagos.length === 1 ? 'pago registrado' : 'pagos registrados'}.</small>
      </section>
    </div>

    <section class="pt-tarjeta" aria-labelledby="ptCuotas">
      <h2 id="ptCuotas" class="pt-titulo">${ico('calendar-days')}Cuotas a pagar</h2>
      ${grupos.length ? grupos.map((g) => `<div class="pt-grupo-cuotas">
        <h3>${esc(g.viaje)}<small>Reserva ${esc(g.reservaId)}</small></h3>
        <ul class="pt-cuotas">${g.visibles.map((c) => fila(c, true)).join('')}</ul>
        ${g.siguientes.length ? `<details class="pt-desplegable"><summary>Ver ${g.siguientes.length === 1 ? 'la cuota siguiente' : `las ${g.siguientes.length} cuotas siguientes`}</summary><ul class="pt-cuotas">${g.siguientes.map((c) => fila(c, false)).join('')}</ul></details>` : ''}
      </div>`).join('')
        : vacio('circle-check', 'No tenés cuotas pendientes', '¡Estás al día!')}
    </section>

    <section class="pt-tarjeta pt-como-pagar" aria-labelledby="ptComoPagar">
      <h2 id="ptComoPagar" class="pt-titulo">${ico('credit-card')}Cómo pagar</h2>
      <p>Podés pagar por transferencia, Mercado Pago, tarjeta de crédito o débito, o en efectivo en la agencia. Pedinos los datos por WhatsApp y, después de pagar, mandanos el comprobante: lo registramos y lo vas a ver acá.</p>
      <p class="texto-chico texto-suave">${ico('map-pin')}${esc(a.direccion || '')} · ${esc(a.horarios || '')}</p>
      <div class="pt-botones"><a class="btn btn-whatsapp" href="${esc(whatsAppAgencia(`Hola WithYou, soy ${firma}. ¿Me pasan los datos para pagar mi cuota?`))}" target="_blank" rel="noopener">${ico('message-circle')}Pedir los datos de pago</a></div>
    </section>

    <section class="pt-tarjeta" aria-labelledby="ptHechos">
      <h2 id="ptHechos" class="pt-titulo">${ico('list-checks')}Pagos registrados</h2>
      ${d.pagos.length ? `<ul class="pt-pagos-lista">${d.pagos.map((p) => `<li><div><strong>${fechaNumerica(p.fecha)} · ${esc(p.medio)}</strong><span>${esc(p.concepto)} · ${esc(p.viaje)}${p.comprobante ? ` · ${esc(p.comprobante)}` : ''}</span></div><b>${dinero(p.importe, p.moneda)}</b></li>`).join('')}</ul>`
        : '<p class="texto-suave texto-chico" style="margin:0">Todavía no hay pagos registrados.</p>'}
    </section>
  </div>`);
  return el;
}
