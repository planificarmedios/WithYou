// Control de embarque de una salida: lista por punto de subida, presentes en la ida y en la vuelta,
// menores destacados con su acompañante y sus requisitos. Se puede imprimir como planilla.

import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { dinero, fechaLarga, fechaNumerica, esTraslado, hoyISO } from '../components/format.js';
import { avisar } from '../components/ui.js';
import { actualizarQuery } from '../router.js';
import { viajesService } from '../services/viajes.js';
import { cuentasService, RESERVA_ACTIVA } from '../services/cuentas.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { menoresService } from '../services/menores.js';
import { cabecera, chip } from './comun.js';

const SIN_PUNTO = 'Sin punto asignado';
const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '');

export async function render(ctx) {
  const v = await viajesService.porId(ctx.params.id);
  if (!v) return crear(`<div class="vacio"><div class="vacio-ico">${ico('bus')}</div><h3>No encontramos esa salida</h3><a class="btn btn-marca" href="#/admin/viajes">Volver a Viajes</a></div>`);
  const evento = esTraslado(v);
  let tramo = ctx.query.get('tramo') === 'vuelta' ? 'vuelta' : 'ida';
  let texto = '';
  let soloFaltan = false;
  const [inscriptos, resumenes, menores] = await Promise.all([viajesService.inscriptos(v.id), cuentasService.resumenes(), menoresService.deViaje(v.id)]);
  const menorDe = new Map(menores.map((m) => [m.reserva.id, m]));
  let filas = inscriptos.filter((r) => RESERVA_ACTIVA.includes(r.estado))
    .sort((a, b) => `${a.pasajero?.apellido} ${a.pasajero?.nombre}`.localeCompare(`${b.pasajero?.apellido} ${b.pasajero?.nombre}`, 'es'));
  // A cargo de: adultos que figuran como acompañantes de algún menor
  const aCargo = new Map();
  menores.forEach((m) => { if (m.responsable) aCargo.set(m.responsable.id, [...(aCargo.get(m.responsable.id) || []), m.pasajero]); });

  const puntos = evento ? (v.puntosEncuentro || []) : [{ hora: '', lugar: 'Salida' }];
  const grupoDe = (r) => (evento ? (puntos.some((p) => p.lugar === r.puntoEncuentro) ? r.puntoEncuentro : SIN_PUNTO) : 'Salida');
  const presente = (r) => Boolean(r.embarque?.[tramo]);

  const el = crear(`<div class="embarque">
    ${cabecera({
      titulo: 'Control de embarque',
      migas: [{ texto: 'Viajes y traslados', enlace: '#/admin/viajes' }, { texto: v.nombre, enlace: `#/admin/viajes/${esc(v.id)}` }, { texto: 'Embarque' }],
      subtitulo: `${esc(v.nombre)} · ${esc(fechaLarga(tramo === 'ida' ? v.fechaSalida : v.fechaRegreso))}`,
      acciones: `<button type="button" class="btn btn-borde" data-imprimir>${ico('printer')}Imprimir planilla</button>`
    })}
    <section class="panel embarque-barra">
      <div class="segmentos" role="group" aria-label="Tramo">
        <button type="button" data-tramo="ida">${ico('bus')}Ida · ${fechaNumerica(v.fechaSalida)}</button>
        <button type="button" data-tramo="vuelta">${ico('rotate-ccw')}Vuelta · ${fechaNumerica(v.fechaRegreso)}</button>
      </div>
      <div class="embarque-cifras" data-cifras aria-live="polite"></div>
      <div class="embarque-filtros">
        <label class="buscador-embarque">${ico('search')}<input type="search" class="control" placeholder="Buscar por nombre, DNI o reserva…" aria-label="Buscar pasajero" data-buscar></label>
        <label class="casilla-regla"><input type="checkbox" data-solo-faltan><span><strong>Solo los que faltan</strong></span></label>
      </div>
    </section>
    ${menores.length ? `<section class="panel embarque-menores" data-menores></section>` : ''}
    <div data-grupos></div>
    <p class="panel-nota embarque-nota">${ico('shield-check')}Demostración: la marca de presente guarda solo la hora en este navegador.</p>
  </div>`);

  function cifras() {
    const presentes = filas.filter(presente).length;
    const menoresFaltan = menores.filter((m) => !m.completo).length;
    $('[data-cifras]', el).innerHTML = `
      <div><span>Pasajeros</span><strong>${filas.length}</strong></div>
      <div class="ok"><span>A bordo</span><strong>${presentes}</strong></div>
      <div class="${filas.length - presentes ? 'falta' : 'ok'}"><span>Faltan</span><strong>${filas.length - presentes}</strong></div>
      <div class="${menoresFaltan ? 'critico' : ''}"><span>Menores</span><strong>${menores.length}</strong>${menoresFaltan ? `<small>${menoresFaltan} con requisitos pendientes</small>` : ''}</div>`;
  }

  function menoresHtml() {
    return `<div class="panel-cabecera"><h2>${ico('baby')}Menores en esta salida</h2><a href="#/admin/documentacion?vista=menores">Autorizaciones</a></div>
      <ul class="menores-lista">${menores.map((m) => `<li class="${m.completo ? 'ok' : m.critico ? 'critico' : 'falta'}">
        <div><a class="celda-principal" href="#/admin/reservas/${esc(m.reserva.id)}">${esc(m.pasajero?.nombre)} ${esc(m.pasajero?.apellido)}</a>
          <span>${m.edad} años · ${m.responsable ? `viaja con ${esc(m.responsable.nombre)}${m.responsable.representante ? ' (representante)' : ''}` : 'sin acompañante'}</span>
          ${m.completo ? '' : `<span class="menores-falta">${ico('triangle-alert')}${esc(m.faltan.map((q) => q.texto).join(' · '))}</span>`}</div>
        <span class="chip ${m.completo ? 'chip-mar' : m.critico ? 'chip-coral' : 'chip-sol'}">${m.completo ? 'Puede viajar' : m.critico ? 'No puede viajar' : 'Pendiente'}</span>
      </li>`).join('')}</ul>`;
  }

  function filaHtml(r) {
    const p = r.pasajero || {};
    const m = menorDe.get(r.id);
    const c = resumenes.get(r.id);
    const cargo = aCargo.get(r.pasajeroId) || [];
    const marcado = presente(r);
    return `<li class="embarque-fila ${marcado ? 'presente' : ''} ${m ? (m.completo ? 'menor' : 'menor alerta') : ''}" data-fila="${esc(r.id)}">
      <button type="button" class="embarque-check" data-marcar="${esc(r.id)}" aria-pressed="${marcado}" aria-label="${marcado ? 'Quitar presente de' : 'Marcar presente a'} ${esc(p.nombre)} ${esc(p.apellido)}">${ico(marcado ? 'check' : 'user')}</button>
      <div class="embarque-dato">
        <strong>${esc(p.apellido || '—')}, ${esc(p.nombre || '')}</strong>
        <span>DNI ${esc(p.dni || '—')} · ${esc(p.telefono || (m?.representantes?.[0]?.telefono ? `Rep. ${m.representantes[0].telefono}` : ''))}</span>
        <span class="embarque-marcas">
          ${m ? `<span class="chip ${m.completo ? 'chip-arena' : 'chip-coral'}">${ico('baby')}${m.edad} años${m.responsable ? ` · con ${esc(m.responsable.nombre.split(' ')[0])}` : ''}</span>` : ''}
          ${cargo.length ? `<span class="chip chip-gris">${ico('user-check')}A cargo de ${esc(cargo.map((x) => x?.nombre).join(', '))}</span>` : ''}
          ${r.estado !== 'confirmado' ? chip(ESTADOS_RESERVA, r.estado) : ''}
          ${c?.saldo ? `<span class="chip ${c.vencido ? 'chip-coral' : 'chip-gris'}">${ico('wallet')}Saldo ${dinero(c.saldo, c.moneda)}</span>` : ''}
        </span>
      </div>
      <span class="embarque-hora">${marcado ? `${ico('clock')}${esc(hora(r.embarque[tramo]))}` : ''}</span>
      <a class="btn-fila" href="#/admin/reservas/${esc(r.id)}" aria-label="Ver la reserva ${esc(r.id)}" title="Ver reserva">${ico('chevron-right')}</a>
      <span class="embarque-firma" aria-hidden="true"></span>
    </li>`;
  }

  function grupos() {
    const q = sinAcentos(texto);
    const visibles = filas.filter((r) => (!soloFaltan || !presente(r)) && (!q || sinAcentos([r.pasajero?.nombre, r.pasajero?.apellido, r.pasajero?.dni, r.id].join(' ')).includes(q)));
    const orden = [...puntos.map((p) => p.lugar), ...(evento ? [SIN_PUNTO] : [])];
    const html = orden.map((lugar) => {
      const todos = filas.filter((r) => grupoDe(r) === lugar);
      const lista = visibles.filter((r) => grupoDe(r) === lugar);
      if (!todos.length && lugar === SIN_PUNTO) return '';
      const pto = puntos.find((p) => p.lugar === lugar);
      const listos = todos.filter(presente).length;
      return `<section class="panel embarque-grupo ${lugar === SIN_PUNTO ? 'sin-punto' : ''}">
        <div class="panel-cabecera"><h2>${ico('map-pin')}${pto?.hora && tramo === 'ida' ? `<b class="embarque-hora-punto">${esc(pto.hora)}</b>` : ''}${esc(lugar)}</h2><span class="chip ${listos === todos.length && todos.length ? 'chip-mar' : 'chip-gris'}">${listos} de ${todos.length} a bordo</span></div>
        ${lista.length ? `<ul class="embarque-lista">${lista.map(filaHtml).join('')}</ul>` : `<p class="texto-suave texto-chico embarque-vacio">${todos.length ? 'Nadie coincide con el filtro.' : 'Nadie sube en este punto.'}</p>`}
      </section>`;
    }).join('');
    $('[data-grupos]', el).innerHTML = html || `<section class="panel"><div class="vacio"><div class="vacio-ico">${ico('users')}</div><h3>Todavía no hay pasajeros</h3><p>Las reservas activas de esta salida aparecen acá.</p></div></section>`;
  }

  function aplicar() {
    $$('[data-tramo]', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tramo === tramo)));
    $('.adm-cabecera p', el).textContent = `${v.nombre} · ${fechaLarga(tramo === 'ida' ? v.fechaSalida : v.fechaRegreso)}`;
    if (menores.length) $('[data-menores]', el).innerHTML = menoresHtml();
    cifras(); grupos();
    actualizarQuery({ tramo: tramo === 'ida' ? '' : 'vuelta' });
  }

  el.addEventListener('click', async (e) => {
    const bt = e.target.closest('[data-tramo]');
    if (bt) { tramo = bt.dataset.tramo; aplicar(); return; }
    if (e.target.closest('[data-imprimir]')) { window.print(); return; }
    const bm = e.target.closest('[data-marcar]');
    if (bm) {
      const r = filas.find((x) => x.id === bm.dataset.marcar);
      const nuevo = !presente(r);
      const m = menorDe.get(r.id);
      try {
        const act = await reservasService.marcarEmbarque(r.id, tramo, nuevo);
        filas = filas.map((x) => (x.id === r.id ? { ...x, embarque: act.embarque } : x));
        cifras(); grupos();
        $(`[data-marcar="${CSS.escape(r.id)}"]`, el)?.focus();
        if (nuevo && m && !m.completo) avisar('Menor con requisitos pendientes', `${m.pasajero?.nombre}: ${m.faltan.map((q) => q.texto).join(', ')}.`, m.critico ? 'error' : 'info');
      } catch (err) { avisar('No se pudo registrar', err.message, 'error'); }
    }
  });
  $('[data-buscar]', el).addEventListener('input', (e) => { texto = e.target.value; grupos(); });
  $('[data-solo-faltan]', el).addEventListener('change', (e) => { soloFaltan = e.target.checked; grupos(); });
  if (v.fechaRegreso < hoyISO() && !ctx.query.get('tramo')) tramo = 'vuelta';
  aplicar();
  return el;
}
