// Inicio del portal: el próximo viaje, lo que hay que resolver, el saldo, las novedades y los próximos eventos.

import { imagen } from '../config.js';
import { crear, esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, fechasViaje, esEvento, esTraslado, esMenores, fechaCorta, hoyISO } from '../components/format.js';
import { db } from '../services/db.js';
import { viajesService } from '../services/viajes.js';
import { chipDisponibilidad, precioViaje } from '../components/tarjetaViaje.js';
import { portalService } from '../services/portal.js';
import { chip, montos, hayImporte, cuandoVence, whatsAppAgencia, ESTADOS_PORTAL } from './comun.js';
import { montarInstalar } from './instalar.js';

const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; };
const faltan = (d) => (d === 0 ? '¡Salís hoy!' : d === 1 ? '¡Salís mañana!' : `Faltan <b>${d}</b> días`);

export async function render() {
  const [d, publicos, mios] = await Promise.all([portalService.inicio(), viajesService.publicos(), portalService.viajes()]);
  // próximos eventos con traslado a los que todavía no se anotó
  const tengo = new Set(mios.proximos.map((r) => r.viaje?.id));
  const sugeridos = publicos.filter((v) => v.modalidad === 'evento' && !tengo.has(v.id) && v.disponibilidad.nivel !== 'cerrado').slice(0, 3);
  const a = db.contenido('agencia');
  const p = d.proximo;
  const avance = p && p.cuenta.total ? Math.round((p.cuenta.pagado / p.cuenta.total) * 100) : 0;
  const el = crear(`<div class="pt-pagina">
    <header class="pt-hola">
      <h1>${saludo()}, ${esc(d.yo.nombre)}</h1>
      <p>${d.viajes ? `Tenés ${d.viajes === 1 ? 'un viaje' : `${d.viajes} viajes`} en curso con WithYou.` : 'Por ahora no tenés viajes en curso.'}</p>
    </header>

    ${p ? `<a class="pt-proximo" href="#/portal/reservas/${esc(p.id)}" style="--foto:url('${imagen(p.viaje.imagen)}')">
      <span class="pt-proximo-etiqueta">${ico(esEvento(p.viaje) ? 'ticket' : esMenores(p.viaje) ? 'baby' : 'plane')}${esEvento(p.viaje) ? 'Tu próximo evento' : esMenores(p.viaje) ? 'Tu próxima salida' : 'Tu próximo viaje'}</span>
      <div class="pt-proximo-cuerpo">
        <h2>${esc(p.viaje.nombre)}</h2>
        <p>${esc(fechasViaje(p.viaje))} · ${esTraslado(p.viaje) && p.viaje.puntosEncuentro?.[0] ? `sale ${esc(p.viaje.puntosEncuentro[0].hora)} h de ${esc(p.viaje.puntosEncuentro[0].lugar)}` : esc(p.viaje.destino)}</p>
        <div class="pt-proximo-fila"><span class="pt-cuenta-atras">${faltan(p.dias)}</span>${chip(ESTADOS_PORTAL, p.estado)}</div>
        <div class="pt-avance" aria-label="Pagaste el ${avance} %"><span style="width:${avance}%"></span></div>
        <small>${p.cuenta.saldo ? `Pagaste ${dinero(p.cuenta.pagado, p.moneda)} de ${dinero(p.cuenta.total, p.moneda)}` : 'Viaje pago por completo'}</small>
      </div>
      <span class="pt-proximo-ir">Ver mi viaje${ico('arrow-right')}</span>
    </a>` : `<section class="pt-tarjeta pt-sin-viaje">${ico('compass')}<div><h2>¿Adónde vamos?</h2><p>Mirá los próximos eventos con traslado desde Mar del Plata y las salidas grupales, y consultanos por la que te guste.</p><div class="pt-botones"><a class="btn btn-marca btn-chico" href="#/sitio/eventos">${ico('ticket')}Ver eventos</a><a class="btn btn-borde btn-chico" href="#/sitio/viajes?modalidad=turismo">Viajes turísticos</a></div></div></section>`}

    <section class="pt-tarjeta" aria-labelledby="ptAtencion">
      <h2 id="ptAtencion" class="pt-titulo">${ico('list-checks')}Para tener en cuenta</h2>
      ${d.atencion.length ? `<ul class="pt-atencion">${d.atencion.map((x) => `<li class="${x.nivel}"><a href="${x.enlace}"><span class="pt-atencion-ico">${ico(x.icono)}</span><div><strong>${esc(x.titulo)}</strong><span>${esc(x.texto)}</span></div>${x.importes ? montos(x.importes) : ico('chevron-right', 'pt-flecha')}</a></li>`).join('')}</ul>`
        : `<p class="pt-todo-bien">${ico('circle-check')}Está todo al día. ¡Que lo disfrutes!</p>`}
    </section>

    ${d.menores ? `<a class="pt-tarjeta pt-menores-acceso" href="#/portal/menores"><span class="pt-atencion-ico">${ico('baby')}</span><div><strong>Salidas de tus chicos</strong><span>${d.menores === 1 ? 'Una inscripción' : `${d.menores} inscripciones`} en curso: qué falta y si ya pueden viajar.</span></div>${ico('chevron-right')}</a>` : ''}

    <div class="pt-dos">
      <a class="pt-tarjeta pt-cifra" href="#/portal/pagos">
        <span class="pt-cifra-titulo">${ico('wallet')}Saldo a pagar</span>
        <strong>${montos(d.saldo, 'Nada pendiente')}</strong>
        <small>${hayImporte(d.vencido) ? `<b class="monto-alerta">Vencido: ${['ARS', 'USD'].filter((m) => d.vencido[m]).map((m) => dinero(d.vencido[m], m)).join(' · ')}</b>` : d.proximaCuota ? `Próxima cuota: ${dinero(d.proximaCuota.saldo, d.proximaCuota.moneda)} · ${cuandoVence(d.proximaCuota).toLowerCase()}` : 'No tenés cuotas pendientes.'}</small>
      </a>
      <a class="pt-tarjeta pt-cifra" href="#/portal/documentacion">
        <span class="pt-cifra-titulo">${ico('file-text')}Documentación</span>
        <strong>${d.docsPendientes ? `${d.docsPendientes} ${d.docsPendientes === 1 ? 'pendiente' : 'pendientes'}` : 'Completa'}</strong>
        <small>${d.docsPendientes ? 'Revisá qué falta y cómo enviarla.' : 'Tenés todo lo que pedimos.'}</small>
      </a>
    </div>

    <div data-instalar></div>

    <section class="pt-tarjeta" aria-labelledby="ptNovedades">
      <div class="pt-titulo-fila"><h2 id="ptNovedades" class="pt-titulo">${ico('bell')}Novedades</h2><a href="#/portal/novedades">Ver todas</a></div>
      ${d.novedades.length ? `<ul class="pt-novedades-corta">${d.novedades.map((n) => `<li class="${n.leida ? '' : 'no-leida'}"><a href="#/portal/novedades"><span class="pt-fecha">${fechaCorta(n.fecha.slice(0, 10))}</span><div><strong>${esc(n.titulo)}</strong><span>${esc(n.mensaje)}</span></div></a></li>`).join('')}</ul>`
        : '<p class="texto-suave texto-chico" style="margin:0">Todavía no hay novedades.</p>'}
    </section>

    ${sugeridos.length ? `<section class="pt-tarjeta" aria-labelledby="ptEventos">
      <div class="pt-titulo-fila"><h2 id="ptEventos" class="pt-titulo">${ico('ticket')}Próximos eventos</h2><a href="#/sitio/eventos">Ver la agenda</a></div>
      <ul class="pt-sugeridos">${sugeridos.map((v) => `<li><a href="#/sitio/viajes/${encodeURIComponent(v.slug)}">
        <img src="${imagen(v.imagen, true)}" alt="" loading="lazy">
        <div><strong>${esc(v.nombre)}</strong><span>${esc(fechaCorta(v.fechaSalida))} · ${esc(v.destino)}${v.puntosEncuentro?.[0] ? ` · sale ${esc(v.puntosEncuentro[0].hora)} h` : ''}</span>${chipDisponibilidad(v.disponibilidad)}</div>
        <div class="pt-sugerido-precio tv-precio ${v.promocion ? 'con-promo' : ''}">${precioViaje(v)}</div></a></li>`).join('')}</ul>
    </section>` : ''}

    <section class="pt-tarjeta pt-contacto" aria-labelledby="ptContacto">
      <h2 id="ptContacto" class="pt-titulo">${ico('headset')}¿Necesitás ayuda?</h2>
      <p>Escribinos por WhatsApp y te respondemos en el horario de atención: ${esc(a.horarios || '')}.</p>
      <div class="pt-botones">
        <a class="btn btn-whatsapp" href="${esc(whatsAppAgencia(`Hola WithYou, soy ${portalService.firma()}. `))}" target="_blank" rel="noopener">${ico('message-circle')}Escribir por WhatsApp</a>
        <a class="btn btn-borde" href="tel:${esc(String(a.telefono).replace(/[^\d+]/g, ''))}">${ico('phone')}Llamar</a>
      </div>
    </section>
    <p class="pt-pie">Información al ${fechaNumerica(hoyISO())}. Los datos de esta demostración son ficticios.</p>
  </div>`);
  montarInstalar($('[data-instalar]', el));
  return el;
}
