// Ficha de un viaje o traslado: itinerario (o puntos de encuentro y horarios), servicios, galería,
// precio, disponibilidad y consulta. Los traslados a eventos muestran su logística en lugar del itinerario por día.

import { imagen } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { viajesService, ENTRADA, diasLimitePago } from '../services/viajes.js';
import { contenidoService } from '../services/contenido.js';
import { tarjetaViaje, chipDisponibilidad, barraOcupacion } from '../components/tarjetaViaje.js';
import { abrirVisor, avisar } from '../components/ui.js';
import { abrirConsultaViaje } from '../components/formConsulta.js';
import { dinero, fechaLarga, fechaMedia, duracionViaje, fechasViaje, esTraslado, esMenores, horaSalida, diasHasta } from '../components/format.js';
import { configMenores, textoEdades, ACOMPANAMIENTO, PIDE_A } from '../services/inscripciones.js';

// Inscripción de una salida para menores: edades, cómo viajan y los requisitos que pide la agencia (sin datos de nadie)
function seccionInscripcion(cfg) {
  const reqs = cfg.requisitos;
  return `<section id="inscripcion" class="viaje-bloque">
          <h2>Inscripción y requisitos</h2>
          <p>La reserva asegura el lugar; para viajar, cada chico o chica necesita la inscripción completa y la habilitación de la agencia.${cfg.fechaLimite ? ` La inscripción se completa hasta el <strong>${esc(fechaLarga(cfg.fechaLimite))}</strong>.` : ''}</p>
          <ol class="pasos-menores"><li><strong>Reserva</strong><span>Se toma el lugar con la seña.</span></li><li><strong>Inscripción</strong><span>Datos del menor, contacto de emergencia, personas autorizadas a retirarlo y documentación.</span></li><li><strong>Habilitación</strong><span>La agencia revisa todo y confirma que puede viajar.</span></li></ol>
          ${cfg.coordinacion ? `<p class="viaje-observaciones">${ico('users')}${esc(cfg.coordinacion)}</p>` : ''}
          ${reqs.length ? `<h3 class="viaje-subtitulo">${ico('list-checks')}Lo que se pide para esta salida</h3>
          <ul class="requisitos-publicos">${reqs.map((r) => `<li>${ico(r.obligatorio ? 'circle-check' : 'circle')}<span><strong>${esc(r.nombre)}</strong><small>${r.obligatorio ? 'Obligatorio' : 'Opcional'} · ${esc(PIDE_A[r.pideA] || '')}</small></span></li>`).join('')}</ul>` : ''}
          <p class="texto-chico">${ico('info')}Los requisitos los define la agencia para esta salida. No son una validación jurídica: ante dudas sobre exigencias legales, consultá con quien corresponda.</p>
        </section>`;
}

export async function render({ params }) {
  const v = await viajesService.porSlug(params.slug);
  if (!v) {
    return crear(`<div class="contenedor seccion pagina-sin-portada"><div class="vacio tarjeta"><div class="vacio-ico">${ico('map')}</div>
      <h3>No encontramos este viaje</h3><p>Puede que la salida ya no esté disponible. Mirá las próximas salidas.</p>
      <a class="btn btn-marca" href="#/sitio/viajes">Ver viajes disponibles</a></div></div>`);
  }
  const [categorias, relacionados, publicos] = await Promise.all([contenidoService.categorias(), viajesService.relacionados(v, 3), viajesService.publicos()]);
  const cats = v.categorias.map((id) => categorias.find((c) => c.id === id)).filter(Boolean);
  const faltan = diasHasta(v.fechaSalida);
  const agotado = v.disponibilidad.nivel === 'agotado';
  const cerrado = v.disponibilidad.nivel === 'cerrado';
  const promo = v.promocion;
  const precioFinal = promo ? promo.precioFinal : v.precio;
  const senia = Math.round((precioFinal * 0.3) / (v.moneda === 'USD' ? 10 : 1000)) * (v.moneda === 'USD' ? 10 : 1000);
  // Botón principal según la situación del viaje
  const accion = cerrado ? { clase: 'btn-borde', icono: 'message-circle', texto: 'Consultar por próximas salidas', corto: 'Consultar' }
    : agotado ? { clase: 'btn-borde', icono: 'clock', texto: 'Anotarme en lista de espera', corto: 'Lista de espera' }
    : { clase: 'btn-acento', icono: 'ticket', texto: 'Quiero reservar mi lugar', corto: 'Reservar' };
  const fotos = v.galeria.map((g, i) => ({ src: imagen(g), titulo: `${v.nombre} · foto ${i + 1}` }));
  const evento = esTraslado(v);
  const menores = esMenores(v);
  const cfg = menores ? configMenores(v) : null;
  const regresoTexto = `${fechaLarga(v.fechaRegreso)}${v.regreso?.llegada ? `, llegada estimada ${v.regreso.llegada} h` : ''}`;
  // Datos de la portada, la sección central y la caja de reserva según la modalidad
  const datosPortada = evento
    ? `<li>${ico('calendar')}<span><small>Fecha</small>${esc(fechaLarga(v.fechaSalida))}</span></li>
          <li>${ico('clock')}<span><small>Salida</small>${esc(horaSalida(v))} h desde Mar del Plata</span></li>
          <li>${ico('rotate-ccw')}<span><small>Regreso</small>${v.regreso?.llegada ? `${esc(v.regreso.llegada)} h aprox.` : esc(duracionViaje(v))}</span></li>
          ${menores ? `<li>${ico('baby')}<span><small>Para</small>${esc(textoEdades(cfg))}</span></li>` : `<li>${ico('ticket')}<span><small>Entrada</small>${esc(v.entrada === 'incluida' ? 'Incluida' : v.entrada === 'opcional' ? 'Opcional' : 'No incluida')}</span></li>`}`
    : `<li>${ico('calendar')}<span><small>Salida</small>${esc(fechasViaje(v))}</span></li>
          <li>${ico('clock')}<span><small>Duración</small>${esc(duracionViaje(v))}</span></li>
          <li>${ico('plane')}<span><small>Transporte</small>${esc((v.transporte || '').split('+')[0].trim())}</span></li>
          <li>${ico('users')}<span><small>Grupo</small>Hasta ${v.cupos} viajeros</span></li>`;
  const bloqueCentral = evento
    ? `<section id="itinerario" class="viaje-bloque">
          <h2>Cómo es el traslado</h2>
          <h3 class="viaje-subtitulo">${ico('map-pin')}Puntos de encuentro · ${esc(fechaLarga(v.fechaSalida))}</h3>
          <ol class="puntos-encuentro">${(v.puntosEncuentro || []).map((p) => `<li><span class="pe-hora">${esc(p.hora)}</span><span>${esc(p.lugar)}</span></li>`).join('')}</ol>
          <h3 class="viaje-subtitulo">${ico('rotate-ccw')}Regreso</h3>
          <p>${v.regreso?.salida ? `Salimos ${menores ? 'de la actividad' : 'del evento'} a las ${esc(v.regreso.salida)} h. ` : ''}${v.regreso?.llegada ? `Llegada estimada a Mar del Plata: ${esc(fechaLarga(v.fechaRegreso))}, ${esc(v.regreso.llegada)} h` : `Regreso el ${esc(fechaLarga(v.fechaRegreso))}`}${v.regreso?.lugar ? `, a ${esc(v.regreso.lugar)}` : ''}.</p>
          ${v.cronograma?.length ? `<h3 class="viaje-subtitulo">${ico('clock')}Cronograma</h3><ol class="itinerario">${v.cronograma.map((c) => `<li><span class="itinerario-dia">${esc(c.hora)}</span><div><h3>${esc(c.titulo)}</h3>${c.descripcion ? `<p>${esc(c.descripcion)}</p>` : ''}</div></li>`).join('')}</ol>` : ''}
        </section>${menores ? seccionInscripcion(cfg) : ''}`
    : `<section id="itinerario" class="viaje-bloque">
          <h2>Itinerario día por día</h2>
          <ol class="itinerario">
            ${v.itinerario.map((d) => `<li><span class="itinerario-dia">Día ${d.dia}</span><div><h3>${esc(d.titulo)}</h3><p>${esc(d.descripcion)}</p></div></li>`).join('')}
          </ol>
        </section>`;

  const el = crear(`
  <article class="pagina-viaje">
    <header class="viaje-portada" style="--foto:url('${imagen(v.imagen)}')">
      <div class="contenedor viaje-portada-contenido">
        <nav class="migas" aria-label="Ruta de navegación"><a href="#/sitio">Inicio</a>${ico('chevron-right')}<a href="#/sitio/viajes">Viajes</a>${ico('chevron-right')}<span aria-current="page">${esc(v.nombre)}</span></nav>
        <div class="viaje-chips">${cats.map((c) => `<span class="chip chip-oscuro">${ico(c.icono)}${esc(c.nombre)}</span>`).join('')}${chipDisponibilidad(v.disponibilidad)}</div>
        <h1>${esc(v.nombre)}</h1>
        <p class="viaje-lugar">${evento ? `${ico(menores ? 'baby' : 'ticket')}${esc(v.evento?.nombre || '')} · ${esc(v.evento?.lugar || '')}, ${esc(v.destino)}${v.evento?.hora ? ` · ${esc(v.evento.hora)} h` : ''}` : `${ico('map-pin')}${esc(v.destino)}${v.provincia ? `, ${esc(v.provincia)}` : ''} · ${esc(v.pais)}`}</p>
        <ul class="viaje-datos">
          ${datosPortada}
        </ul>
      </div>
    </header>

    <div class="contenedor viaje-cuerpo">
      <div class="viaje-principal">
        <nav class="viaje-indice" aria-label="Secciones del viaje">
          <a href="#sobre">${evento ? 'Sobre el traslado' : 'Sobre el viaje'}</a><a href="#itinerario">${evento ? 'Horarios' : 'Itinerario'}</a>${menores ? '<a href="#inscripcion">Inscripción</a>' : ''}<a href="#servicios">Servicios</a><a href="#galeria">Galería</a><a href="#condiciones">Condiciones</a>
        </nav>
        <section id="sobre" class="viaje-bloque">
          <h2>${evento ? 'Sobre este traslado' : 'Sobre este viaje'}</h2>
          <p class="viaje-resumen">${esc(v.descripcion || v.resumen)}</p>
          <div class="viaje-destacados">
            ${menores
              ? `<div>${ico('baby')}<span><strong>Para quién</strong>Chicos y chicas · ${esc(textoEdades(cfg).toLowerCase())}</span></div><div>${ico('users')}<span><strong>Cómo viajan</strong>${esc(ACOMPANAMIENTO[cfg.acompanamiento].texto)}</span></div>`
              : evento
              ? `<div>${ico('ticket')}<span><strong>Entrada</strong>${esc(ENTRADA[v.entrada] || '—')}</span></div>`
              : `<div>${ico('bed-double')}<span><strong>Alojamiento</strong>${esc(v.alojamiento)}</span></div>`}
            <div>${ico(evento ? 'bus' : 'route')}<span><strong>${evento ? 'Transporte' : 'Traslados'}</strong>${esc(v.transporte)}</span></div>
          </div>
        </section>
        ${bloqueCentral}
        <section id="servicios" class="viaje-bloque">
          <h2>Servicios</h2>
          <div class="servicios">
            <div class="servicios-col incluye"><h3>${ico('circle-check')}Incluye</h3><ul>${v.incluye.map((s) => `<li>${ico('check')}${esc(s)}</li>`).join('')}</ul></div>
            <div class="servicios-col no-incluye"><h3>${ico('info')}No incluye</h3><ul>${v.noIncluye.map((s) => `<li>${ico('x')}${esc(s)}</li>`).join('')}</ul></div>
          </div>
        </section>
        <section id="galeria" class="viaje-bloque">
          <h2>Galería</h2>
          <div class="viaje-galeria">${v.galeria.map((g, i) => `<button type="button" class="vg-item" data-foto="${i}" aria-label="Ver foto ${i + 1}"><img src="${imagen(g, true)}" alt="${esc(v.nombre)}, foto ${i + 1}" loading="lazy"></button>`).join('')}</div>
        </section>
        <section id="condiciones" class="viaje-bloque">
          <h2>Precio y condiciones</h2>
          <p>${esc(v.condiciones)}</p>
          ${v.observaciones ? `<p class="viaje-observaciones">${ico('info')}${esc(v.observaciones)}</p>` : ''}
        </section>
      </div>

      <aside class="viaje-lateral">
        <div class="caja-reserva tarjeta">
          ${promo ? `<p class="cr-promo">${ico('badge-percent')}<span><strong>${esc(promo.titulo)}</strong>${promo.descuento} % de descuento hasta el ${esc(fechaMedia(promo.fin))}</span></p>` : ''}
          <p class="cr-desde">${menores ? 'Precio por chico o chica, ida y vuelta' : evento ? 'Precio por pasajero, ida y vuelta' : 'Precio por persona'}${v.moneda === 'USD' ? ' (en dólares)' : ''}</p>
          ${promo ? `<p class="cr-antes"><s>${esc(dinero(v.precio, v.moneda))}</s></p>` : ''}
          <p class="cr-precio">${esc(dinero(precioFinal, v.moneda))}</p>
          ${cerrado
            ? `<p class="cr-cerrado">${ico('lock')}Las inscripciones para esta salida están cerradas. Escribinos y te avisamos de las próximas fechas.</p>`
            : `<p class="cr-cuotas">${ico('wallet')}Seña de ${esc(dinero(senia, v.moneda))} y ${evento ? `el saldo hasta ${diasLimitePago(v) === 0 ? 'el día de la salida' : `${diasLimitePago(v)} días antes de salir`}` : 'el resto en cuotas'}</p>`}
          <dl class="cr-datos">
            <div><dt>Salida</dt><dd>${esc(fechaLarga(v.fechaSalida))}${evento ? `, ${esc(horaSalida(v))} h` : ''}</dd></div>
            <div><dt>Regreso</dt><dd>${esc(evento ? regresoTexto : fechaLarga(v.fechaRegreso))}</dd></div>
            <div><dt>Faltan</dt><dd>${faltan > 0 ? `${faltan} días` : 'Sale hoy'}</dd></div>
          </dl>
          ${barraOcupacion(v.disponibilidad, v.cupos)}
          <button type="button" class="btn ${accion.clase} btn-bloque" data-consultar>${ico(accion.icono)}${accion.texto}</button>
          <button type="button" class="btn btn-borde btn-bloque" data-compartir>${ico('share-2')}Compartir este viaje</button>
          <p class="cr-nota">${ico('headset')}Te respondemos en menos de 24 horas hábiles.</p>
        </div>
      </aside>
    </div>

    ${relacionados.length ? `<section class="seccion seccion-suave">
      <div class="contenedor">
        <div class="cabecera-seccion revelar"><div><span class="antetitulo">También te puede gustar</span><h2>Otros viajes parecidos</h2></div></div>
        <div class="grilla-viajes">${relacionados.map((r) => tarjetaViaje(r, categorias)).join('')}</div>
      </div></section>` : ''}

    <div class="barra-reserva-movil"><div><strong>${esc(dinero(precioFinal, v.moneda))}</strong><small>${promo ? `${promo.descuento} % off · ` : ''}${esc(v.disponibilidad.texto)}</small></div>
      <button type="button" class="btn ${cerrado || agotado ? 'btn-borde' : 'btn-acento'}" data-consultar>${accion.corto}</button></div>
  </article>`);

  $$('[data-consultar]', el).forEach((b) => b.addEventListener('click', () => abrirConsultaViaje(v, publicos, 'ficha')));
  $$('[data-foto]', el).forEach((b) => b.addEventListener('click', () => abrirVisor(fotos, Number(b.dataset.foto))));
  $('[data-compartir]', el).addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: v.nombre, text: v.resumen, url });
      else { await navigator.clipboard.writeText(url); avisar('Enlace copiado', 'Ya podés compartir este viaje.'); }
    } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo compartir', 'Copiá la dirección desde el navegador.', 'error'); }
  });
  // Índice de secciones: desplazamiento suave sin cambiar la ruta
  $$('.viaje-indice a', el).forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const destino = el.querySelector(a.getAttribute('href'));
    window.scrollTo({ top: destino.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' });
  }));
  return el;
}
