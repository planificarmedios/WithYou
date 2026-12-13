// Detalle de una reserva propia: estado de la inscripción, pagos, documentación y datos del viaje.
// Si la reserva no existe o es de otra persona, se responde lo mismo: «no la encontramos».

import { imagen } from '../config.js';
import { crear, esc, ico } from '../components/dom.js';
import { dinero, fechaNumerica, fechaLarga, fechasViaje, duracionViaje, esTraslado } from '../components/format.js';
import { ENTRADA } from '../services/viajes.js';
import { portalService } from '../services/portal.js';
import { chip, cuandoVence, whatsAppAgencia, vacio, ESTADOS_CUOTA, ESTADOS_DOC, ESTADOS_PORTAL } from './comun.js';
import { textoDocumento } from './documentacion.js';

export async function render(ctx) {
  const r = await portalService.reserva(ctx.params.id);
  if (!r) {
    return crear(`<div class="pt-pagina"><a class="pt-volver" href="#/portal/viajes">${ico('chevron-left')}Mis viajes</a>${vacio('search', 'No encontramos esa reserva', 'Revisá tus viajes o escribinos si te parece un error.')}</div>`);
  }
  const v = r.viaje;
  const e = ESTADOS_PORTAL[r.estado];
  const avance = r.cuenta.total ? Math.round((r.cuenta.pagado / r.cuenta.total) * 100) : 0;
  const mensaje = `Hola WithYou, soy ${portalService.firma()}. Te escribo por mi reserva ${r.id} de «${v.nombre}». `;
  const evento = esTraslado(v);
  // Traslado a evento: dónde y a qué hora subir, y cuándo se vuelve (lo primero que necesita saber el pasajero)
  const traslado = evento ? `<section class="pt-tarjeta" aria-labelledby="ptTraslado">
      <h2 id="ptTraslado" class="pt-titulo">${ico('map-pin')}Dónde y cuándo subir</h2>
      <p class="texto-chico" style="margin:0 0 .5rem">${esc(fechaLarga(v.fechaSalida))}. Llegá 15 minutos antes.${r.puntoEncuentro ? ' Te esperamos en el punto marcado; si preferís otro, avisanos.' : ''}</p>
      <ol class="pt-puntos">${(v.puntosEncuentro || []).map((p) => `<li class="${p.lugar === r.puntoEncuentro ? 'tuyo' : ''}"><b>${esc(p.hora)}</b><span>${esc(p.lugar)}</span>${p.lugar === r.puntoEncuentro ? `<em>${ico('map-pin')}Tu punto</em>` : ''}</li>`).join('')}</ol>
      <dl class="pt-datos-viaje">
        <div><dt>${ico('ticket')}Evento</dt><dd>${esc(v.evento?.nombre || '')}${v.evento?.hora ? ` · empieza ${esc(v.evento.hora)} h` : ''}</dd></div>
        <div><dt>${ico('rotate-ccw')}Regreso</dt><dd>${v.regreso?.salida ? `Salimos ${esc(v.regreso.salida)} h · ` : ''}llegada estimada ${esc(v.regreso?.llegada || '—')} h${v.regreso?.lugar ? `, ${esc(v.regreso.lugar)}` : ''}${v.fechaRegreso !== v.fechaSalida ? ` (${esc(fechaNumerica(v.fechaRegreso))})` : ''}</dd></div>
        <div><dt>${ico('ticket')}Entrada</dt><dd>${esc(ENTRADA[v.entrada] || '—')}</dd></div>
      </dl>
    </section>` : '';
  const el = crear(`<div class="pt-pagina">
    <a class="pt-volver" href="#/portal/viajes${r.anterior ? '?ver=anteriores' : ''}">${ico('chevron-left')}Mis viajes</a>
    <header class="pt-reserva-cabeza" style="--foto:url('${imagen(v.imagen)}')">
      <div>
        ${chip(ESTADOS_PORTAL, r.estado)}
        <h1>${esc(v.nombre)}</h1>
        <p>${ico('calendar-days')}${esc(fechasViaje(v))} · ${esc(duracionViaje(v))}</p>
        <p>${evento ? `${ico('ticket')}${esc(v.evento?.lugar || '')}, ${esc(v.destino)}` : `${ico('map-pin')}${esc(v.destino)}, ${esc(v.provincia || v.pais)}`}</p>
      </div>
    </header>

    <section class="pt-tarjeta pt-estado ${esc(r.estado)}">
      <h2 class="pt-titulo">${ico('ticket')}Estado de tu inscripción</h2>
      <p>${esc(e.explicacion)}</p>
      <small>Reserva ${esc(r.id)} · desde el ${fechaNumerica(r.fecha)}${!r.anterior && r.dias >= 0 ? ` · ${r.dias === 0 ? 'sale hoy' : `faltan ${r.dias} días`}` : ''}</small>
    </section>

    ${traslado}

    ${r.cuotas.length ? `<section class="pt-tarjeta" aria-labelledby="ptPagosReserva">
      <h2 id="ptPagosReserva" class="pt-titulo">${ico('wallet')}Pagos</h2>
      <div class="pt-resumen-pago">
        <div><span>Total</span><strong>${dinero(r.cuenta.total, r.moneda)}</strong></div>
        <div><span>Pagaste</span><strong>${dinero(r.cuenta.pagado, r.moneda)}</strong></div>
        <div><span>Saldo</span><strong class="${r.cuenta.vencido ? 'monto-alerta' : ''}">${dinero(r.cuenta.saldo, r.moneda)}</strong></div>
      </div>
      <div class="pt-avance" aria-label="Pagaste el ${avance} %"><span style="width:${avance}%"></span></div>
      <ul class="pt-cuotas">${r.cuotas.map((c) => `<li class="${c.estado}"><div><strong>${esc(c.concepto)}</strong><span>${esc(cuandoVence(c))}${c.parcial ? ` · pagaste ${dinero(c.pagado, r.moneda)}` : ''}</span></div><div class="pt-cuota-monto"><b>${dinero(c.estado === 'pagada' || c.estado === 'anulada' ? c.importe : c.saldo, r.moneda)}</b>${c.estado === 'pendiente' ? '' : chip(ESTADOS_CUOTA, c.estado)}</div></li>`).join('')}</ul>
      ${r.pagos.length ? `<details class="pt-desplegable"><summary>Pagos registrados (${r.pagos.length})</summary><ul class="pt-pagos-lista">${r.pagos.map((p) => `<li><div><strong>${fechaNumerica(p.fecha)} · ${esc(p.medio)}</strong><span>${esc(p.concepto)}${p.comprobante ? ` · comprobante ${esc(p.comprobante)}` : ''}</span></div><b>${dinero(p.importe, r.moneda)}</b></li>`).join('')}</ul></details>` : ''}
      ${r.cuenta.saldo && r.activa ? `<a class="btn btn-borde btn-chico" href="#/portal/pagos">${ico('credit-card')}Cómo pagar</a>` : ''}
    </section>` : ''}

    ${r.documentos.length ? `<section class="pt-tarjeta" aria-labelledby="ptDocsReserva">
      <h2 id="ptDocsReserva" class="pt-titulo">${ico('file-text')}Documentación</h2>
      <ul class="pt-docs">${r.documentos.map((d) => `<li><div><strong>${esc(d.tipo)}</strong><span>${esc(textoDocumento(d))}</span>${['observada', 'rechazada', 'vencida'].includes(d.estado) && d.observaciones ? `<p class="pt-observacion">${ico('triangle-alert')}${esc(d.observaciones)}</p>` : ''}</div>${chip(ESTADOS_DOC, d.estado)}</li>`).join('')}</ul>
      ${r.documentos.some((d) => d.vigente && !['verificada', 'recibida', 'en_revision'].includes(d.estado)) ? `<a class="btn btn-borde btn-chico" href="#/portal/documentacion">${ico('upload')}Cómo enviarla</a>` : ''}
    </section>` : ''}

    <section class="pt-tarjeta" aria-labelledby="ptViaje">
      <h2 id="ptViaje" class="pt-titulo">${ico('route')}${evento ? 'Tu traslado' : 'Tu viaje'}</h2>
      ${v.resumen ? `<p>${esc(v.resumen)}</p>` : ''}
      <dl class="pt-datos-viaje">
        ${v.transporte ? `<div><dt>${ico('bus')}Transporte</dt><dd>${esc(v.transporte)}</dd></div>` : ''}
        ${v.alojamiento ? `<div><dt>${ico('hotel')}Alojamiento</dt><dd>${esc(v.alojamiento)}</dd></div>` : ''}
      </dl>
      ${evento && v.cronograma?.length ? `<details class="pt-desplegable" open><summary>Cronograma</summary><ol class="pt-itinerario">${v.cronograma.map((c) => `<li><span>${esc(c.hora)}</span><div><strong>${esc(c.titulo)}</strong>${c.descripcion ? `<p>${esc(c.descripcion)}</p>` : ''}</div></li>`).join('')}</ol></details>` : ''}
      ${v.itinerario?.length ? `<details class="pt-desplegable" open><summary>Itinerario día por día</summary><ol class="pt-itinerario">${v.itinerario.map((d) => `<li><span>Día ${d.dia}</span><div><strong>${esc(d.titulo)}</strong><p>${esc(d.descripcion)}</p></div></li>`).join('')}</ol></details>` : ''}
      ${v.incluye?.length ? `<details class="pt-desplegable"><summary>Qué incluye</summary><ul class="pt-incluye">${v.incluye.map((x) => `<li>${ico('check')}${esc(x)}</li>`).join('')}</ul>${v.noIncluye?.length ? `<p class="pt-subtitulo">No incluye</p><ul class="pt-incluye no">${v.noIncluye.map((x) => `<li>${ico('minus')}${esc(x)}</li>`).join('')}</ul>` : ''}</details>` : ''}
      ${v.condiciones ? `<details class="pt-desplegable"><summary>Condiciones</summary><p class="texto-chico">${esc(v.condiciones)}</p></details>` : ''}
    </section>

    <section class="pt-tarjeta pt-contacto">
      <h2 class="pt-titulo">${ico('headset')}¿Dudas sobre este viaje?</h2>
      <div class="pt-botones"><a class="btn btn-whatsapp" href="${esc(whatsAppAgencia(mensaje))}" target="_blank" rel="noopener">${ico('message-circle')}Consultar por WhatsApp</a>${v.slug && !r.anterior ? `<a class="btn btn-borde" href="#/sitio/viajes/${esc(v.slug)}">${ico('globe')}Ver en el sitio</a>` : ''}</div>
    </section>
  </div>`);
  return el;
}
