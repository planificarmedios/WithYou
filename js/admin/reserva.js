// Ficha de una reserva: estado, cuenta corriente (cuotas y pagos), documentación y observaciones.

import { crear, esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, rangoFechas, hoyISO } from '../components/format.js';
import { avisar, confirmar } from '../components/ui.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { cuentasService, ESTADOS_CUOTA, RESERVA_ACTIVA } from '../services/cuentas.js';
import { ESTADOS_DOC } from '../services/documentos.js';
import { menoresService, reglasMenores } from '../services/menores.js';
import { documentosService } from '../services/documentos.js';
import { cabecera, chip, formularioModal, campo, seleccion, opciones } from './comun.js';
import { abrirRegistrarPago, cambiarEstadoReserva, abrirEstadoDocumento, TRANSICIONES, TEXTO_ACCION } from './acciones.js';
import { panelInscripcion } from './inscripciones.js';
import { panelHistorial } from './comunicaciones.js';
import { comunicacionesService } from '../services/comunicaciones.js';
import { esTraslado } from '../components/format.js';

export async function render(ctx) {
  const r = await reservasService.detalle(ctx.params.id);
  if (!r) return crear(`<div class="vacio"><div class="vacio-ico">${ico('ticket')}</div><h3>No encontramos esa reserva</h3><a class="btn btn-marca" href="#/admin/reservas">Volver a Reservas</a></div>`);
  const p = r.pasajero, v = r.viaje, c = r.cuenta;
  const activa = RESERVA_ACTIVA.includes(r.estado);
  const pct = c.total ? Math.round((c.pagado / c.total) * 100) : 0;
  const recargar = () => ctx.navegar(`/admin/reservas/${r.id}`, { reemplazar: true });
  const m = await menoresService.deReserva(r.id);
  const evento = esTraslado(v);
  // salidas para menores: el panel propio de inscripción y habilitación reemplaza al de menores de los demás viajes
  const inscripcion = m.salidaMenores ? await panelInscripcion(r, recargar) : null;
  const docsGenerales = r.documentos.filter((d) => !d.requisitoId);
  const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '');
  const transiciones = (TRANSICIONES[r.estado] || []).filter((e) => !(v && v.fechaSalida < hoyISO() && RESERVA_ACTIVA.includes(e) && !activa));

  const el = crear(`<div>
    ${cabecera({ titulo: `Reserva ${r.id}`, migas: [{ texto: 'Reservas', enlace: '#/admin/reservas' }, { texto: r.id }], acciones: activa && c.saldo > 0 ? `<button type="button" class="btn btn-marca" data-pagar>${ico('wallet')}Registrar pago</button>` : '' })}
    <section class="panel">
      <div class="ficha-cabeza">
        <div class="ficha-titulo"><span class="adm-avatar">${esc(p?.nombre?.charAt(0) || '?')}${esc(p?.apellido?.charAt(0) || '')}</span>
          <div><h2><a href="#/admin/pasajeros/${esc(p?.id)}">${esc(p ? `${p.nombre} ${p.apellido}` : 'Pasajero')}</a></h2>
            <p><a href="#/admin/viajes/${esc(v?.id)}">${esc(v?.nombre || 'Viaje')}</a> · ${v ? esc(rangoFechas(v.fechaSalida, v.fechaRegreso)) : ''} · reservada el ${fechaNumerica(r.fecha)}</p>
            <div class="ficha-etiquetas">${chip(ESTADOS_RESERVA, r.estado)}<span class="chip chip-gris">${r.moneda === 'USD' ? 'En dólares' : 'En pesos'}</span>${m.menor ? `<span class="chip ${m.completo ? 'chip-mar' : m.critico ? 'chip-coral' : 'chip-sol'}">${ico('baby')}Menor · ${m.edad} años al viajar${m.salidaMenores ? (m.completo ? ' · habilitado' : ' · sin habilitar') : ''}</span>` : ''}${r.promocionId ? `<span class="chip chip-coral">${ico('badge-percent')}Con promoción</span>` : ''}</div></div></div>
        <div class="adm-acciones">${transiciones.map((e) => `<button type="button" class="btn ${e === 'cancelado' ? 'btn-peligro' : 'btn-borde'} btn-chico" data-estado="${e}">${esc(TEXTO_ACCION[e])}</button>`).join('')}</div>
      </div>
      <div class="cifras-ficha">
        <div><span>Importe del viaje</span><strong>${dinero(r.importe, r.moneda)}</strong>${v && r.importe !== v.precio ? `<small class="texto-suave texto-chico" style="display:block">Precio de lista ${dinero(v.precio, r.moneda)}</small>` : ''}</div>
        <div><span>Pagado</span><strong>${dinero(c.pagado, r.moneda)}</strong></div>
        <div><span>Saldo</span><strong>${activa ? dinero(c.saldo, r.moneda) : '—'}</strong>${c.proxima && activa ? `<small class="texto-suave texto-chico" style="display:block">Próxima: ${fechaNumerica(c.proxima.vencimiento)}</small>` : ''}</div>
        <div><span>Vencido</span><strong class="${c.vencido ? 'monto-alerta' : ''}">${c.vencido ? dinero(c.vencido, r.moneda) : 'Nada'}</strong></div>
      </div>
    </section>
    <p class="texto-suave texto-chico" style="margin:.8rem .2rem 0">${ico('info')} ${esc(ESTADOS_RESERVA[r.estado].ayuda)}</p>
    <div class="adm-grilla" style="margin-top:1rem">
      <div class="adm-columna">
        <section class="panel">
          <div class="panel-cabecera"><h2>${ico('wallet')}Plan de pagos</h2>${r.cuotas.length ? `<span class="texto-suave texto-chico">${r.cuotas.length} cuotas · seña ${r.plan?.senia ?? 30} %</span>` : ''}</div>
          ${r.cuotas.length ? `<div class="panel-cuerpo" style="padding-bottom:.5rem"><div class="avance"><div class="avance-barra"><span style="width:${pct}%"></span></div><div class="avance-texto"><span>${pct} % pagado</span><span>${dinero(c.pagado, r.moneda)} de ${dinero(c.total, r.moneda)}</span></div></div></div>
          <ul class="cuotas-lista">${r.cuotas.map((q) => `<li>
            <div><strong>${esc(q.concepto)}</strong><small>Vence ${fechaNumerica(q.vencimiento)}${q.parcial ? ` · pagado ${dinero(q.pagado, r.moneda)}` : ''}</small></div>
            <span class="monto">${dinero(q.importe, r.moneda)}</span>
            ${chip(ESTADOS_CUOTA, q.estado)}
            ${activa && q.saldo > 0 ? `<button type="button" class="btn btn-suave btn-chico" data-pagar="${esc(q.id)}">Registrar pago</button>` : '<span></span>'}
          </li>`).join('')}</ul>` : `<div class="panel-cuerpo"><p class="texto-suave" style="margin:0">Sin plan de cuotas: se genera al pre-reservar o confirmar.</p></div>`}
        </section>
        <section class="panel">
          <div class="panel-cabecera"><h2>${ico('credit-card')}Pagos registrados</h2></div>
          ${r.pagos.length ? `<ul class="cuotas-lista">${r.pagos.map((pg) => `<li>
            <div><strong>${fechaNumerica(pg.fecha)} · ${esc(pg.medio)}</strong><small>${esc(pg.concepto)}${pg.comprobante ? ` · Comp. ${esc(pg.comprobante)}` : ''}</small></div>
            <span class="monto" style="font-weight:700">${dinero(pg.importe, r.moneda)}</span><span></span>
            <button type="button" class="btn-fila peligro" data-borrar-pago="${esc(pg.id)}" aria-label="Borrar el pago del ${fechaNumerica(pg.fecha)}" title="Borrar (cargado por error)">${ico('trash-2')}</button>
          </li>`).join('')}</ul>` : '<div class="panel-cuerpo"><p class="texto-suave" style="margin:0">Todavía no hay pagos.</p></div>'}
        </section>
      </div>
      <div class="adm-columna">
        <div data-lugar-inscripcion></div>
        ${m.menor && !m.salidaMenores ? `<section class="panel panel-menor ${m.completo ? 'ok' : m.critico ? 'critico' : 'falta'}" data-panel-menor>
          <div class="panel-cabecera"><h2>${ico('baby')}Menor de edad</h2><span class="chip ${m.completo ? 'chip-mar' : m.critico ? 'chip-coral' : 'chip-sol'}">${m.completo ? 'Puede viajar' : `${m.faltan.length} ${m.faltan.length === 1 ? 'requisito pendiente' : 'requisitos pendientes'}`}</span></div>
          <div class="panel-cuerpo">
            <p class="texto-chico texto-suave" style="margin:0 0 .6rem">${esc(p.nombre)} tiene <strong>${m.edad} años</strong> el día de la salida. ${m.responsable ? `Viaja con <a href="#/admin/pasajeros/${esc(m.responsable.id)}">${esc(m.responsable.nombre)}</a>${m.responsable.representante ? ' (su representante)' : ''}.` : 'No viaja con un adulto anotado.'}</p>
            <ul class="requisitos">${m.requisitos.map((q) => `<li class="${q.ok ? 'ok' : q.critico ? 'critico' : 'falta'}">${ico(q.ok ? 'circle-check' : 'triangle-alert')}<div><strong>${esc(q.texto)}</strong><span>${esc(q.detalle || '')}</span></div>${q.docId && !q.ok ? `<button type="button" class="btn-texto texto-chico" data-doc="${esc(q.docId)}">Actualizar</button>` : ''}</li>`).join('')}</ul>
            <div class="adm-acciones" style="margin-top:.75rem"><button type="button" class="btn btn-borde btn-chico" data-acompanante>${ico('user-check')}${m.responsable ? 'Cambiar acompañante' : 'Asignar acompañante'}</button>${m.requisitos.some((q) => q.id === 'autorizacion' && !q.ok && !q.docId) ? `<button type="button" class="btn btn-borde btn-chico" data-pedir-autorizacion>${ico('shield-check')}Pedir autorización</button>` : ''}<a class="btn btn-suave btn-chico" href="#/admin/pasajeros/${esc(p.id)}">${ico('users')}Representantes</a></div>
          </div></section>` : ''}
        ${evento && activa ? `<section class="panel"><div class="panel-cabecera"><h2>${ico('map-pin')}Traslado</h2></div><div class="panel-cuerpo"><dl class="datos">
          <div><dt>Sube en</dt><dd class="normal">${esc(r.puntoEncuentro ? `${(v.puntosEncuentro || []).find((x) => x.lugar === r.puntoEncuentro)?.hora || ''} h · ${r.puntoEncuentro}` : 'Sin elegir')} <button type="button" class="btn-texto texto-chico" data-punto>Cambiar</button></dd></div>
          <div><dt>Embarque</dt><dd class="normal">${r.embarque?.ida ? `Subió a la ida (${hora(r.embarque.ida)})` : 'Ida sin marcar'} · ${r.embarque?.vuelta ? `subió a la vuelta (${hora(r.embarque.vuelta)})` : 'vuelta sin marcar'} · <a href="#/admin/viajes/${esc(v.id)}/embarque">Control de embarque</a></dd></div>
        </dl></div></section>` : ''}
        <section class="panel"><div class="panel-cabecera"><h2>${ico('file-text')}Documentación</h2></div>
          <div class="panel-cuerpo sin-pad">${docsGenerales.length ? `<ul class="lista-corta">${docsGenerales.map((d) => `<li><span class="dia">${ico('file-text')}</span><div style="flex:1"><strong>${esc(d.tipo)}</strong><span>Límite ${d.fechaLimite ? fechaNumerica(d.fechaLimite) : '—'}${d.alerta === 'vencida' ? ' · fuera de término' : ''}${d.observaciones ? ` · ${esc(d.observaciones)}` : ''}</span><button type="button" class="btn-texto texto-chico" data-doc="${esc(d.id)}">Actualizar estado</button></div>${chip(ESTADOS_DOC, d.estado)}</li>`).join('')}</ul>` : `<div class="vacio" style="padding:1.5rem"><p>${m.salidaMenores ? 'Los requisitos de la salida están en «Inscripción y habilitación».' : 'Se pide al pre-reservar o confirmar.'}</p></div>`}</div></section>
        <section class="panel"><div class="panel-cabecera"><h2>${ico('clipboard-list')}Observaciones</h2></div><div class="panel-cuerpo">
          <form data-obs><label class="sr-only" for="obs">Observaciones</label><textarea class="control" id="obs" rows="4">${esc(r.observaciones || '')}</textarea><div style="display:flex;justify-content:flex-end;margin-top:.6rem"><button type="submit" class="btn btn-borde btn-chico">${ico('check')}Guardar observaciones</button></div></form>
        </div></section>
        ${m.salidaMenores ? '' : `<section class="panel"><div class="panel-cabecera"><h2>${ico('send')}Comunicaciones</h2><a href="#/admin/comunicaciones">Centro</a></div><div class="panel-cuerpo"><p class="texto-suave texto-chico" style="margin-top:0">Recordatorios de cuotas, saldo, documentación y salida que generan las reglas, con confirmación manual del envío. Teléfono del pasajero: <strong>${esc(p?.telefono || '—')}</strong>.</p><div data-comunicaciones-reserva></div></div></section>`}
      </div>
    </div>
  </div>`);

  if (inscripcion) $('[data-lugar-inscripcion]', el).replaceWith(inscripcion); else $('[data-lugar-inscripcion]', el).remove();
  const lugarCom = $('[data-comunicaciones-reserva]', el);
  if (lugarCom) lugarCom.appendChild(panelHistorial(await comunicacionesService.deReserva(r.id), { recargar, vacio: 'Todavía no hay comunicaciones de esta reserva.' }));

  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-panel-inscripcion]')) return;
    const pagar = e.target.closest('[data-pagar]');
    if (pagar) { if (await abrirRegistrarPago({ reservaId: r.id, cuotaId: pagar.dataset.pagar || null })) recargar(); return; }
    const est = e.target.closest('[data-estado]');
    if (est) { if (await cambiarEstadoReserva(r, est.dataset.estado)) recargar(); return; }
    const doc = e.target.closest('[data-doc]');
    if (doc) { const d = r.documentos.find((x) => x.id === doc.dataset.doc) || (await documentosService.dePasajero(p.id)).find((x) => x.id === doc.dataset.doc); if (await abrirEstadoDocumento({ ...d, pasajero: { nombre: `${p?.nombre} ${p?.apellido}` } })) recargar(); return; }
    if (e.target.closest('[data-acompanante]')) {
      const adultos = await menoresService.acompanantesPosibles(v.id, p.id);
      const reps = new Set((p.representantes || []).map((x) => x.pasajeroId).filter(Boolean));
      let ok = null;
      formularioModal({
        titulo: 'Quién acompaña al menor', ancho: false, aceptar: 'Guardar',
        subtitulo: `Adultos con reserva activa en «${v.nombre}». ${m.edad < reglasMenores().edadSinAdulto ? 'Por su edad, tiene que viajar con un adulto.' : 'Por su edad, puede viajar sin adulto con la autorización de un representante.'}`,
        cuerpo: campo('responsableId', 'Viaja con', seleccion('responsableId', '<option value="">Sin adulto acompañante (a cargo del coordinador)</option>' + opciones(adultos.map((a) => [a.id, `${a.apellido}, ${a.nombre}${reps.has(a.id) ? ' · representante' : ''}`]), r.responsableId || '')), { ancho: true }),
        async alEnviar(d) { ok = await reservasService.asignarResponsable(r.id, d.responsableId); return ok; },
        alCerrar: () => { if (ok) recargar(); }, exito: () => 'Acompañante actualizado'
      });
      return;
    }
    if (e.target.closest('[data-pedir-autorizacion]')) { documentosService.pedirAutorizacion(r, v); avisar('Autorización de viaje pedida'); recargar(); return; }
    if (e.target.closest('[data-punto]')) {
      let ok = null;
      formularioModal({
        titulo: 'Punto de subida', ancho: false, aceptar: 'Guardar',
        cuerpo: campo('punto', 'Sube en', seleccion('punto', opciones((v.puntosEncuentro || []).map((x) => [x.lugar, `${x.hora} h · ${x.lugar}`]), r.puntoEncuentro || '')), { ancho: true }),
        async alEnviar(d) { ok = await reservasService.cambiarPunto(r.id, d.punto); return ok; },
        alCerrar: () => { if (ok) recargar(); }, exito: () => 'Punto de subida actualizado'
      });
      return;
    }
    const bp = e.target.closest('[data-borrar-pago]');
    if (bp) {
      const pg = r.pagos.find((x) => x.id === bp.dataset.borrarPago);
      if (!(await confirmar({ titulo: 'Borrar el pago', texto: `Se borra el pago de ${dinero(pg.importe, r.moneda)} del ${fechaNumerica(pg.fecha)} (${pg.concepto}). La cuota vuelve a quedar con saldo. Usalo solo si se cargó por error.`, aceptar: 'Borrar pago', peligro: true }))) return;
      await cuentasService.eliminarPago(pg.id); avisar('Pago borrado'); recargar();
    }
  });
  $('[data-obs]', el).addEventListener('submit', async (e) => { e.preventDefault(); await reservasService.actualizarObservaciones(r.id, $('#obs', el).value); avisar('Observaciones guardadas'); });
  return el;
}
