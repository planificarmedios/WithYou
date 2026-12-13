// Calendario público de salidas: navegación por mes, barras por viaje y detalle de cada salida.

import { imagen } from '../config.js';
import { crear, esc, ico, $ } from '../components/dom.js';
import { viajesService } from '../services/viajes.js';
import { calendarioMensual, COLORES_EVENTOS } from '../components/calendario.js';
import { chipDisponibilidad } from '../components/tarjetaViaje.js';
import { abrirModal } from '../components/ui.js';
import { abrirConsultaViaje } from '../components/formConsulta.js';
import { actualizarQuery } from '../router.js';
import { dinero, nombreMes, fechasViaje, duracionViaje, esEvento, esTraslado, esMenores, fechaLarga, diaDelMes, mesCorto, hoyISO, mesDe } from '../components/format.js';

export async function render({ query }) {
  const publicos = await viajesService.publicos();
  const color = Object.fromEntries(publicos.map((v, i) => [v.id, COLORES_EVENTOS[i % COLORES_EVENTOS.length]]));
  const meses = await viajesService.meses();
  const hoyMes = mesDe(hoyISO());
  let actual = query.get('mes') || meses.find((m) => m >= hoyMes) || hoyMes;
  let diaElegido = '';

  const el = crear(`
  <div class="pagina-calendario">
    <section class="portada-chica" style="--foto:url('${imagen('alpes-nubes')}')">
      <div class="contenedor"><span class="antetitulo antetitulo-claro">Calendario de viajes</span><h1>Todas las salidas, mes a mes</h1>
      <p>Tocá una salida para ver el detalle, o un día para ver qué viajes están en curso.</p></div>
    </section>
    <div class="contenedor calendario-pagina">
      <section class="tarjeta calendario-caja" aria-label="Calendario mensual">
        <div class="cal-navegacion">
          <button type="button" class="btn btn-borde btn-icono" data-mover="-1" aria-label="Mes anterior">${ico('chevron-left')}</button>
          <h2 class="cal-titulo" aria-live="polite"></h2>
          <button type="button" class="btn btn-borde btn-icono" data-mover="1" aria-label="Mes siguiente">${ico('chevron-right')}</button>
          <button type="button" class="btn btn-borde btn-chico" data-hoy>Hoy</button>
        </div>
        <div class="cal-contenedor"></div>
        <div class="cal-saltos" aria-label="Meses con salidas">${meses.map((m) => `<button type="button" class="chip" data-mes="${m}">${esc(nombreMes(m, false).slice(0, 3))} ${m.slice(2, 4)}</button>`).join('')}</div>
      </section>
      <aside class="salidas-mes">
        <div class="salidas-cabecera"><h2 class="salidas-titulo"></h2><button type="button" class="btn btn-borde btn-chico" data-quitar-dia hidden>${ico('x')}Ver todo el mes</button></div>
        <div class="salidas-lista"></div>
      </aside>
    </div>
  </div>`);

  const [anioDe, mesNum] = [(m) => Number(m.slice(0, 4)), (m) => Number(m.slice(5, 7))];

  async function dibujar() {
    const viajes = await viajesService.delMes(anioDe(actual), mesNum(actual));
    $('.cal-titulo', el).textContent = nombreMes(actual);
    $('.cal-contenedor', el).innerHTML = calendarioMensual({
      anio: anioDe(actual), mes: mesNum(actual), diaSeleccionado: diaElegido,
      eventos: viajes.map((v) => ({ id: v.id, desde: v.fechaSalida, hasta: v.fechaRegreso, titulo: v.nombre, color: color[v.id] }))
    });
    el.querySelectorAll('[data-mes]').forEach((b) => b.classList.toggle('activo', b.dataset.mes === actual));
    const visibles = diaElegido ? viajes.filter((v) => v.fechaSalida <= diaElegido && v.fechaRegreso >= diaElegido) : viajes.filter((v) => mesDe(v.fechaSalida) === actual || v.fechaSalida < actual + '-01');
    $('.salidas-titulo', el).textContent = diaElegido ? `Viajes el ${fechaLarga(diaElegido)}` : `Salidas de ${nombreMes(actual)}`;
    $('[data-quitar-dia]', el).hidden = !diaElegido;
    $('.salidas-lista', el).innerHTML = visibles.length ? visibles.map((v) => `
      <article class="salida" style="--color:${color[v.id]}" data-viaje="${esc(v.id)}">
        <div class="salida-fecha"><strong>${diaDelMes(v.fechaSalida)}</strong><span>${esc(mesCorto(v.fechaSalida))}</span></div>
        <div class="salida-info"><h3>${esc(v.nombre)}</h3><p>${ico(esEvento(v) ? 'ticket' : esMenores(v) ? 'baby' : 'map-pin')}${esc(esTraslado(v) ? v.evento?.lugar || v.destino : v.destino)} · ${esc(duracionViaje(v))}</p>
          <div class="salida-pie"><strong>${esc(dinero(v.precio, v.moneda))}</strong>${chipDisponibilidad(v.disponibilidad)}</div></div>
        <button type="button" class="btn btn-borde btn-icono btn-chico" data-detalle="${esc(v.id)}" aria-label="Ver detalle de ${esc(v.nombre)}">${ico('arrow-right')}</button>
      </article>`).join('')
      : `<div class="vacio tarjeta"><div class="vacio-ico">${ico('calendar')}</div><h3>${diaElegido ? 'No hay viajes ese día' : 'Sin salidas este mes'}</h3><p>Probá con otro mes o consultanos por un viaje a medida.</p></div>`;
    actualizarQuery({ mes: actual });
  }

  function detalle(id) {
    const v = publicos.find((x) => x.id === id);
    if (!v) return;
    const m = abrirModal({
      titulo: v.nombre, subtitulo: `${esTraslado(v) ? v.evento?.lugar || v.destino : v.destino} · ${fechasViaje(v)}`,
      contenido: `<div class="detalle-salida"><img src="${imagen(v.imagen, true)}" alt="${esc(v.nombre)}">
        <ul class="lista-datos"><li>${ico('calendar')}Sale el ${esc(fechaLarga(v.fechaSalida))}${esTraslado(v) && v.puntosEncuentro?.[0] ? `, ${esc(v.puntosEncuentro[0].hora)} h` : ''}</li><li>${ico('clock')}${esc(duracionViaje(v))}</li>
        <li>${ico('wallet')}${esc(dinero(v.precio, v.moneda))} por ${esEvento(v) ? 'pasajero' : esMenores(v) ? 'chico o chica' : 'persona'}</li><li>${ico('users')}${esc(v.disponibilidad.texto)}</li></ul>
        <p>${esc(v.resumen)}</p></div>`,
      pie: `<button type="button" class="btn btn-borde" data-consultar>${ico('message-circle')}Consultar</button><a class="btn btn-marca" href="#/sitio/viajes/${encodeURIComponent(v.slug)}">Ver el viaje${ico('arrow-right')}</a>`
    });
    m.elemento.querySelector('[data-consultar]').addEventListener('click', () => { m.cerrar(); abrirConsultaViaje(v, publicos, 'calendario'); });
    m.elemento.querySelector('a.btn').addEventListener('click', () => m.cerrar());
  }

  const mover = (n) => {
    const d = new Date(anioDe(actual), mesNum(actual) - 1 + n, 1);
    actual = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    diaElegido = '';
    dibujar();
  };

  el.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-mover]')) mover(Number(t.closest('[data-mover]').dataset.mover));
    else if (t.closest('[data-hoy]')) { actual = hoyMes; diaElegido = ''; dibujar(); }
    else if (t.closest('[data-mes]')) { actual = t.closest('[data-mes]').dataset.mes; diaElegido = ''; dibujar(); }
    else if (t.closest('[data-evento]')) detalle(t.closest('[data-evento]').dataset.evento);
    else if (t.closest('[data-dia]')) {
      const f = t.closest('[data-dia]').dataset.dia;
      if (mesDe(f) !== actual) { actual = mesDe(f); }
      diaElegido = diaElegido === f ? '' : f;
      dibujar();
    } else if (t.closest('[data-quitar-dia]')) { diaElegido = ''; dibujar(); }
    else if (t.closest('[data-detalle]')) detalle(t.closest('[data-detalle]').dataset.detalle);
  });

  await dibujar();
  return el;
}
