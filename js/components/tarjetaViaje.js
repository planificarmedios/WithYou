// Tarjeta visual de un viaje (catálogo, portada y relacionados).

import { esc, ico } from './dom.js';
import { imagen } from '../config.js';
import { dinero, fechasViaje, duracionViaje, esEvento, esMenores, esTraslado, horaSalida } from './format.js';
import { configMenores, textoEdades, ACOMPANAMIENTO } from '../services/inscripciones.js';

export function chipDisponibilidad(d) {
  const clase = d.nivel === 'cerrado' ? 'chip-gris' : d.nivel === 'agotado' ? 'chip-coral' : d.nivel === 'ultimos' ? 'chip-sol' : 'chip-mar';
  const icono = d.nivel === 'cerrado' ? 'lock' : d.nivel === 'agotado' ? 'x' : d.nivel === 'ultimos' ? 'sparkles' : 'check';
  return `<span class="chip ${clase}">${ico(icono)}${esc(d.texto)}</span>`;
}

export function barraOcupacion(d, cupos) {
  return `<div class="ocupacion ${d.nivel !== 'disponible' ? 'casi-lleno' : ''}">
    <div class="ocupacion-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${d.porcentaje}" aria-label="Ocupación del viaje"><span style="width:${d.porcentaje}%"></span></div>
    <div class="ocupacion-texto"><span>${d.ocupados} de ${cupos} lugares reservados</span><span>${d.porcentaje}%</span></div>
  </div>`;
}

// Precio de la tarjeta: con promoción vigente muestra el anterior tachado y el final
export function precioViaje(v) {
  const quien = esEvento(v) ? 'por pasajero' : esMenores(v) ? 'por chico o chica' : 'por persona';
  if (!v.promocion) return `<small>${esTraslado(v) ? 'Ida y vuelta' : 'Desde'}</small><strong>${esc(dinero(v.precio, v.moneda))}</strong><small>${quien}</small>`;
  return `<small><s>${esc(dinero(v.precio, v.moneda))}</s></small><strong>${esc(dinero(v.promocion.precioFinal, v.moneda))}</strong><small>${quien} · ${v.promocion.descuento} % off</small>`;
}

// Lo que incluye, en pocas líneas y con la palabra clave destacada (sale de «Qué incluye» del viaje)
const EXCURSION = /excursi|visita|city tour|navegaci|crucero|trekking|paseo|circuito|ruta de|templos|degustaci/i;
export function destacadosViaje(v) {
  const inc = (v.incluye || []).map((x) => String(x));
  const tiene = (re) => inc.find((x) => re.test(x));
  const d = [];
  if (esMenores(v)) {
    const cfg = configMenores(v);
    d.push({ i: 'baby', t: `Para chicos y chicas · <b>${esc(textoEdades(cfg).toLowerCase())}</b>` });
    d.push({ i: 'bus', t: 'Traslado <b>ida y vuelta</b> desde Mar del Plata' });
    d.push({ i: 'users', t: `<b>${esc(ACOMPANAMIENTO[cfg.acompanamiento].corto)}</b> durante toda la salida` });
    if (tiene(/seguro/i)) d.push({ i: 'shield-check', t: '<b>Seguro</b> de pasajeros' });
    d.push({ i: 'list-checks', t: '<b>Inscripción</b> con datos y documentación de cada menor' });
  } else if (esEvento(v)) {
    d.push({ i: 'bus', t: /ida y vuelta/i.test(v.transporte || '') || tiene(/ida y vuelta/i) ? 'Traslado <b>ida y vuelta</b>' : 'Traslado <b>desde Mar del Plata</b>' });
    if (tiene(/coordinador/i)) d.push({ i: 'users', t: '<b>Coordinador</b> permanente' });
    if (v.entrada === 'incluida') d.push({ i: 'ticket', t: '<b>Entrada</b> incluida' });
    else if (v.entrada === 'opcional') d.push({ i: 'ticket', t: '<b>Entrada</b> opcional, te la conseguimos' });
    else if (v.entrada === 'no_incluida') d.push({ i: 'ticket', t: 'Entrada <b>no incluida</b>' });
    if (tiene(/seguro/i)) d.push({ i: 'shield-check', t: '<b>Seguro</b> de pasajeros' });
    if (tiene(/reencuentro/i)) d.push({ i: 'map-pin', t: '<b>Punto de reencuentro</b> para la vuelta' });
  } else {
    if (tiene(/pasajes? aéreo/i)) d.push({ i: 'plane', t: '<b>Aéreo</b> con equipaje' });
    else if (tiene(/motorhome/i)) d.push({ i: 'bus', t: '<b>Motorhome</b> con conductor' });
    else if (tiene(/(bus|micro).*ida y vuelta/i)) d.push({ i: 'bus', t: 'Bus <b>ida y vuelta</b>' });
    else if (tiene(/minibús/i)) d.push({ i: 'bus', t: '<b>Minibús</b> privado' });
    const noches = tiene(/^\d+ noches/i);
    if (noches) { const m = noches.match(/^(\d+) noches(?: de alojamiento)?(.*)$/i); d.push({ i: 'hotel', t: `<b>${esc(m[1])} noches</b>${esc(m[2] || ' de alojamiento')}` }); }
    else if (tiene(/pensión completa/i)) d.push({ i: 'hotel', t: '<b>Pensión</b> completa' });
    const exc = inc.filter((x) => EXCURSION.test(x)).length;
    if (exc) d.push({ i: 'compass', t: `<b>${exc} ${exc === 1 ? 'excursión' : 'excursiones'}</b> ${exc === 1 ? 'incluida' : 'incluidas'}` });
    if (tiene(/coordinador/i)) d.push({ i: 'users', t: '<b>Coordinador</b> permanente' });
    if (tiene(/asistencia/i)) d.push({ i: 'shield-check', t: '<b>Asistencia</b> al viajero' });
  }
  return d.slice(0, 5);
}

export function tarjetaViaje(v, categorias = [], opciones = {}) {
  const cat = categorias.find((c) => c.id === v.categorias[0]);
  const enlace = `#/sitio/viajes/${encodeURIComponent(v.slug)}`;
  const evento = esTraslado(v);
  const menores = esMenores(v);
  const aereo = (v.transporte || '').toLowerCase().includes('aéreo');
  const destacados = destacadosViaje(v);
  return `
  <article class="tarjeta-viaje ${opciones.revelar === false ? '' : 'revelar'} ${['agotado', 'cerrado'].includes(v.disponibilidad.nivel) ? 'agotado' : ''}">
    <a class="tv-foto" href="${enlace}" aria-label="Ver ${esc(v.nombre)}">
      <img src="${imagen(v.imagen, true)}" alt="${esc(v.nombre)} — ${esc(v.destino)}" loading="lazy" width="720" height="480">
      <div class="tv-etiquetas">
        ${cat ? `<span class="chip chip-oscuro">${ico(cat.icono)}${esc(cat.nombre)}</span>` : ''}
        ${menores ? `<span class="chip chip-oscuro">${ico('baby')}${esc(textoEdades(configMenores(v)))}</span>` : evento ? '<span class="chip chip-oscuro">Desde Mar del Plata</span>' : v.region === 'nacional' ? '<span class="chip chip-oscuro">Argentina</span>' : ''}
      </div>
      ${esEvento(v) && v.entrada === 'incluida' ? `<span class="tv-entrada">${ico('ticket')}Con entrada</span>` : ''}
      ${v.promocion ? `<span class="tv-promo">${ico('badge-percent')}${v.promocion.descuento} % off</span>` : ''}
      <div class="tv-fecha"><strong>${esc(fechasViaje(v))}</strong></div>
    </a>
    <div class="tv-cuerpo">
      <p class="tv-destino">${ico(evento ? 'ticket' : 'map-pin')}${evento ? `${esc(v.evento?.lugar || '')} · ${esc(v.destino)}` : `${esc(v.destino)}${v.pais && v.pais !== v.destino ? ` · ${esc(v.pais)}` : ''}`}</p>
      <h3 class="tv-titulo"><a href="${enlace}">${esc(v.nombre)}</a></h3>
      <ul class="tv-datos">
        ${evento
          ? `<li>${ico('clock')}Sale ${esc(horaSalida(v))} h</li><li>${ico('rotate-ccw')}Regreso ${v.regreso?.llegada ? `${esc(v.regreso.llegada)} h` : 'en el día'}</li>`
          : `<li>${ico('clock')}${esc(duracionViaje(v))}</li><li>${ico(aereo ? 'plane' : 'bus')}${aereo ? 'Aéreo' : 'Terrestre'}</li>`}
      </ul>
      ${destacados.length ? `<ul class="tv-incluye" aria-label="Qué incluye">${destacados.map((x) => `<li>${ico(x.i)}<span>${x.t}</span></li>`).join('')}</ul>` : ''}
      <div class="tv-pie">
        <div class="tv-precio ${v.promocion ? 'con-promo' : ''}">${precioViaje(v)}</div>
        ${chipDisponibilidad(v.disponibilidad)}
      </div>
    </div>
  </article>`;
}
