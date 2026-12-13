// Salidas para menores en el panel: pestaña «Menores» de la salida (requisitos, resumen, filtros e inscripciones),
// panel de inscripción y habilitación en la reserva, y mensajes al responsable por WhatsApp con confirmación manual.

import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { avisar, confirmar, abrirModal } from '../components/ui.js';
import { inscripcionesService, ESTADOS_HABILITACION, ESTADOS_MENSAJE, PIDE_A, ACOMPANAMIENTO, PLANTILLAS_DEFECTO, textoEdades } from '../services/inscripciones.js';
import { ESTADOS_DOC } from '../services/documentos.js';
import { menoresService } from '../services/menores.js';
import { ESTADOS_RESERVA } from '../services/reservas.js';
import { chip, formularioModal, campo, entrada, area, seleccion, opciones } from './comun.js';
import { abrirEstadoDocumento } from './acciones.js';

const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nombre = (p) => `${p?.nombre || ''} ${p?.apellido || ''}`.trim();
const hora = (iso) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const chipHab = (estado) => chip(ESTADOS_HABILITACION, estado);

// ---------- requisitos de la salida ----------
function abrirRequisito(viaje, req = null) {
  return new Promise((resolver) => {
    let ok = null;
    formularioModal({
      titulo: req ? 'Editar requisito' : 'Nuevo requisito', ancho: false, aceptar: req ? 'Guardar' : 'Agregar requisito',
      subtitulo: req ? 'Los cambios se aplican a todas las inscripciones de la salida.' : 'Se suma a todas las inscripciones de la salida, como «No solicitado».',
      cuerpo: `${campo('nombre', 'Requisito', entrada('nombre', req?.nombre || '', 'maxlength="90" placeholder="Ej.: Apto físico para actividades acuáticas"'), { ancho: true })}
        ${campo('pideA', 'A quién se le pide', seleccion('pideA', opciones(Object.entries(PIDE_A), req?.pideA || 'responsable')), { ancho: true })}
        ${campo('fuente', 'Fuente o fundamento', area('fuente', req?.fuente || '', 'rows="2" placeholder="Política de la agencia, pedido del lugar, de la institución…"'), { ancho: true, ayuda: 'Para qué se pide y quién lo define. Es información de la agencia, no una validación jurídica.' })}
        ${campo('fechaLimite', 'Fecha límite propia', entrada('fechaLimite', req?.fechaLimite || '', `type="date" max="${esc(viaje.fechaSalida)}"`), { opcional: true, ayuda: 'Si queda vacía, vale el límite de la salida.' })}
        <label class="casilla ancho-total"><input type="checkbox" name="obligatorio" ${req ? (req.obligatorio ? 'checked' : '') : 'checked'}>Obligatorio para habilitar al menor</label>`,
      async alEnviar(d) { d.obligatorio = Boolean(d.obligatorio); ok = await inscripcionesService.guardarRequisito(viaje.id, d, req?.id || null); return ok; },
      alCerrar: () => resolver(ok), exito: (r) => (req ? `Requisito «${r.nombre}» actualizado` : `Requisito «${r.nombre}» agregado`)
    });
  });
}

// ---------- mensaje al responsable ----------
// Muestra el mensaje para revisarlo, abre WhatsApp y después pregunta si se envió (abrir WhatsApp no es «enviado»).
export async function abrirMensajeResponsable(reservaId, clave = null) {
  let vista;
  try { vista = await inscripcionesService.vistaPreviaMensaje(reservaId, clave); } catch (err) { avisar('No se puede preparar el mensaje', err.message, 'error'); return false; }
  if (!vista.responsable) { avisar('Falta el responsable', `${vista.menor} no tiene un responsable con teléfono: cargalo en su ficha.`, 'error'); return false; }
  return new Promise((resolver) => {
    let cambio = false;
    const cuerpo = crear(`<div class="mensaje-resp">
      <div class="mensaje-para">${ico('message-circle')}<div><strong>Para ${esc(vista.responsable.nombre)}</strong><span>${esc(vista.responsable.vinculo)} de ${esc(vista.menor)} · ${esc(vista.responsable.telefono)}</span></div></div>
      <div class="campo"><label for="mrPlantilla">Mensaje</label><select class="control" id="mrPlantilla">${opciones(Object.entries(PLANTILLAS_DEFECTO).map(([k, p]) => [k, p.titulo + (k === vista.sugerida ? ' (sugerido)' : '')]), vista.clave)}</select></div>
      <div class="campo"><label for="mrTexto">Texto</label><textarea class="control" id="mrTexto" rows="7">${esc(vista.texto)}</textarea><small class="ayuda">Podés ajustarlo. No incluyas DNI, datos médicos ni otros datos sensibles: el texto viaja en el enlace de WhatsApp.</small></div>
      <p class="aviso-form">${ico('info')}<span>Se abre WhatsApp con el mensaje listo. Abrirlo no lo marca como enviado: después confirmás si lo mandaste.</span></p>
      <div class="mensaje-confirmar" hidden><p><strong>¿Pudiste enviar el mensaje?</strong> Si lo confirmás, queda como «Enviado» en el historial.</p></div>
    </div>`);
    const m = abrirModal({
      titulo: 'Mensaje al responsable', subtitulo: vista.viaje, contenido: cuerpo,
      pie: `<button type="button" class="btn btn-borde" data-cerrar>Cancelar</button><button type="button" class="btn btn-marca" data-abrir-wa>${ico('send')}Abrir WhatsApp</button>`,
      alCerrar: () => resolver(cambio)
    });
    const sel = $('#mrPlantilla', cuerpo), texto = $('#mrTexto', cuerpo);
    sel.addEventListener('change', async () => { const v = await inscripcionesService.vistaPreviaMensaje(reservaId, sel.value); texto.value = v.texto; });
    $('[data-abrir-wa]', m.elemento).addEventListener('click', async (ev) => {
      try {
        const { registro, enlace } = await inscripcionesService.prepararMensaje(reservaId, sel.value, texto.value);
        cambio = true;
        window.open(enlace, '_blank', 'noopener');
        $('.mensaje-confirmar', cuerpo).hidden = false;
        sel.disabled = true; texto.readOnly = true;
        const pie = ev.target.closest('.modal-pie');
        pie.innerHTML = `<button type="button" class="btn btn-borde" data-cerrar>Todavía no (queda preparado)</button><button type="button" class="btn btn-marca" data-confirmar-envio>${ico('check')}Sí, lo envié</button>`;
        $('[data-confirmar-envio]', pie).addEventListener('click', async () => { await inscripcionesService.confirmarEnvio(registro.id); avisar('Mensaje registrado como enviado'); m.cerrar(); });
      } catch (err) { avisar('No se pudo preparar el mensaje', err.message, 'error'); }
    });
  });
}

// Historial de mensajes (de una reserva o de una salida), con confirmación de los preparados
function listaMensajes(lista, { conMenor = false } = {}) {
  if (!lista.length) return '<p class="texto-suave texto-chico" style="margin:0">Todavía no hay mensajes.</p>';
  return `<ul class="mensajes-lista">${lista.map((c) => `<li>
    <div><strong>${esc(PLANTILLAS_DEFECTO[c.plantilla]?.titulo || 'Mensaje')}</strong><span>${hora(c.fecha)} · a ${esc(c.destinatario?.nombre || '—')}${conMenor && c.menor ? ` (por ${esc(c.menor)})` : ''}</span><details><summary>Ver el texto</summary><p>${esc(c.texto)}</p></details></div>
    <div class="mensajes-estado">${chip(ESTADOS_MENSAJE, c.estado)}${c.estado === 'preparado' ? `<button type="button" class="btn-texto texto-chico" data-confirmar-msj="${esc(c.id)}">Confirmar envío</button><button type="button" class="btn-texto texto-chico" data-descartar-msj="${esc(c.id)}">Descartar</button>` : ''}</div>
  </li>`).join('')}</ul>`;
}
async function accionMensajes(e) {
  const c = e.target.closest('[data-confirmar-msj]');
  if (c) { await inscripcionesService.confirmarEnvio(c.dataset.confirmarMsj); avisar('Mensaje registrado como enviado'); return true; }
  const d = e.target.closest('[data-descartar-msj]');
  if (d) { await inscripcionesService.descartarMensaje(d.dataset.descartarMsj); avisar('Mensaje descartado', 'Queda en el historial como descartado.'); return true; }
  return false;
}

// ---------- pestaña «Menores» de una salida para menores ----------
export async function panelSalidaMenores(viaje, ctx, recargar) {
  const s = await inscripcionesService.deViaje(viaje.id);
  const cfg = s.config;
  const pasajeros = new Map(s.lista.map((x) => [x.pasajero.id, x.pasajero]));
  const mensajes = s.comunicaciones.map((c) => ({ ...c, menor: nombre(pasajeros.get(c.pasajeroId)) }));
  const filtros = { estado: '', requisito: '', texto: '' };
  const total = s.total;
  const el = crear(`<div class="salida-menores">
    <section class="panel">
      <div class="panel-cabecera"><h2>${ico('baby')}Inscripciones de menores</h2><span class="texto-suave texto-chico">${esc(textoEdades(cfg))} · límite ${cfg.fechaLimite ? fechaNumerica(cfg.fechaLimite) : '—'}</span></div>
      <div class="panel-cuerpo">
        <div class="cifras-habilitacion" role="group" aria-label="Filtrar por habilitación">
          <button type="button" class="cifra-hab activa" data-filtro-estado="" aria-pressed="true"><span>Inscriptos</span><strong>${total}</strong></button>
          ${Object.entries(ESTADOS_HABILITACION).map(([k, e]) => `<button type="button" class="cifra-hab ${k}" data-filtro-estado="${k}" aria-pressed="false"><span>${esc(e.corto)}</span><strong>${s.resumen[k]}</strong></button>`).join('')}
        </div>
        <dl class="datos datos-menores">
          <div><dt>Cómo viajan</dt><dd class="normal">${esc(ACOMPANAMIENTO[cfg.acompanamiento].texto)}</dd></div>
          <div><dt>Coordinación</dt><dd class="normal">${esc(cfg.coordinacion || '—')}</dd></div>
        </dl>
      </div>
    </section>
    <section class="panel">
      <div class="panel-cabecera"><h2>${ico('list-checks')}Requisitos de la salida</h2><button type="button" class="btn btn-borde btn-chico" data-req-nuevo>${ico('plus')}Agregar requisito</button></div>
      <div class="panel-cuerpo sin-pad">
        ${cfg.requisitos.length ? `<ul class="requisitos-salida">${s.porRequisito.map((q) => `<li>
          <div><strong>${esc(q.nombre)}</strong>${q.obligatorio ? '<span class="chip">Obligatorio</span>' : '<span class="chip chip-gris">Opcional</span>'}
            <span class="texto-chico">${esc(PIDE_A[q.pideA] || q.pideA)} · límite ${q.fechaLimite ? fechaNumerica(q.fechaLimite) : `${cfg.fechaLimite ? fechaNumerica(cfg.fechaLimite) : '—'} (de la salida)`}</span>
            <small class="fuente">${ico('info')}Fundamento: ${esc(q.fuente)}</small></div>
          <div class="req-cifras"><span title="Inscripciones en las que falta">${q.faltan} ${q.faltan === 1 ? 'pendiente' : 'pendientes'}</span>${q.revisar ? `<span class="revisar" title="Recibidos sin revisar">${q.revisar} para revisar</span>` : ''}</div>
          <div class="celda-acciones"><button type="button" class="btn-fila" data-req-editar="${esc(q.id)}" aria-label="Editar ${esc(q.nombre)}" title="Editar">${ico('pencil')}</button><button type="button" class="btn-fila peligro" data-req-quitar="${esc(q.id)}" aria-label="Quitar ${esc(q.nombre)}" title="Quitar">${ico('trash-2')}</button></div>
        </li>`).join('')}</ul>` : '<div class="vacio" style="padding:1.5rem"><p>La salida todavía no pide requisitos.</p></div>'}
        <p class="texto-suave texto-chico nota-legal">${ico('info')} Los requisitos y sus fundamentos los define la agencia según la actividad, el lugar y la institución. Son orientativos: no reemplazan una validación jurídica.</p>
      </div>
    </section>
    <section class="panel">
      <div class="panel-cabecera"><h2>${ico('users')}Chicos inscriptos</h2></div>
      <div class="panel-cuerpo filtros-menores">
        <label class="sr-only" for="fmTexto">Buscar</label><input class="control" id="fmTexto" type="search" placeholder="Buscar por chico o responsable…">
        <label class="sr-only" for="fmReq">Requisito pendiente</label><select class="control" id="fmReq"><option value="">Cualquier requisito</option><option value="datos">Faltan datos de inscripción</option>${cfg.requisitos.map((q) => `<option value="${esc(q.id)}">Falta: ${esc(q.nombre)}</option>`).join('')}</select>
      </div>
      <ul class="inscripciones-lista" data-lista></ul>
      <p class="texto-suave texto-chico" data-vacio hidden style="padding:0 1.2rem 1.2rem">Ningún chico coincide con los filtros.</p>
    </section>
    <section class="panel">
      <div class="panel-cabecera"><h2>${ico('message-circle')}Mensajes a los responsables</h2><span class="texto-suave texto-chico">${mensajes.length} en el historial</span></div>
      <div class="panel-cuerpo">${listaMensajes(mensajes.slice(0, 12), { conMenor: true })}</div>
    </section>
  </div>`);

  const fila = (x) => {
    const h = x.habilitacion;
    const faltan = [...x.datos.filter((d) => !d.ok).map((d) => d.texto), ...x.requisitos.filter((q) => q.obligatorio && !q.ok).map((q) => `${q.nombre}: ${ESTADOS_DOC[q.estado]?.texto.toLowerCase() || q.estado}`)];
    return `<li class="hab-${h.estado}" data-reserva="${esc(x.reserva.id)}">
      <div class="insc-quien"><a class="celda-principal" href="#/admin/reservas/${esc(x.reserva.id)}">${esc(nombre(x.pasajero))}</a>
        <span>${x.edad ?? '—'} años${x.enRango ? '' : ' (fuera de la edad de la salida)'} · ${x.responsable ? `${esc(x.responsable.vinculo)}: ${esc(x.responsable.nombre)}` : 'sin responsable con teléfono'} · ${esc(ACOMPANAMIENTO[x.acompanamiento].corto)}</span>
        ${faltan.length ? `<span class="menores-falta">${ico('triangle-alert')}${esc(faltan.join(' · '))}</span>` : ''}
        ${h.revocada ? `<span class="menores-falta">${ico('triangle-alert')}Estaba habilitado: algo cambió después.</span>` : ''}</div>
      <div class="insc-estado">${chipHab(h.estado)}<small>${esc(ESTADOS_RESERVA[x.reserva.estado]?.texto || x.reserva.estado)}</small></div>
      <div class="celda-acciones">
        ${h.puedeHabilitar ? `<button type="button" class="btn btn-marca btn-chico" data-habilitar="${esc(x.reserva.id)}">${ico('shield-check')}Habilitar</button>` : ''}
        ${x.responsable ? `<button type="button" class="btn-fila" data-mensaje="${esc(x.reserva.id)}" aria-label="Mensaje al responsable de ${esc(nombre(x.pasajero))}" title="Mensaje al responsable">${ico('message-circle')}</button>` : ''}
        <a class="btn-fila" href="#/admin/reservas/${esc(x.reserva.id)}" aria-label="Ver la inscripción de ${esc(nombre(x.pasajero))}" title="Ver inscripción">${ico('chevron-right')}</a>
      </div>
    </li>`;
  };
  const pintar = () => {
    const t = sinAcentos(filtros.texto);
    const lista = s.lista.filter((x) => (!filtros.estado || x.habilitacion.estado === filtros.estado)
      && (!filtros.requisito || (filtros.requisito === 'datos' ? !x.inscripcionCompleta : x.requisitos.some((q) => q.id === filtros.requisito && !q.ok)))
      && (!t || sinAcentos(`${nombre(x.pasajero)} ${x.responsable?.nombre || ''}`).includes(t)));
    $('[data-lista]', el).innerHTML = lista.map(fila).join('');
    $('[data-vacio]', el).hidden = lista.length > 0;
  };
  pintar();
  $('#fmTexto', el).addEventListener('input', (e) => { filtros.texto = e.target.value; pintar(); });
  $('#fmReq', el).addEventListener('change', (e) => { filtros.requisito = e.target.value; pintar(); });

  el.addEventListener('click', async (e) => {
    const fe = e.target.closest('[data-filtro-estado]');
    if (fe) { filtros.estado = fe.dataset.filtroEstado; $$('[data-filtro-estado]', el).forEach((b) => { b.classList.toggle('activa', b === fe); b.setAttribute('aria-pressed', String(b === fe)); }); pintar(); return; }
    if (e.target.closest('[data-req-nuevo]')) { if (await abrirRequisito(viaje)) recargar(); return; }
    const re = e.target.closest('[data-req-editar]');
    if (re) { if (await abrirRequisito(viaje, cfg.requisitos.find((q) => q.id === re.dataset.reqEditar))) recargar(); return; }
    const rq = e.target.closest('[data-req-quitar]');
    if (rq) {
      const q = cfg.requisitos.find((x) => x.id === rq.dataset.reqQuitar);
      if (!(await confirmar({ titulo: 'Quitar el requisito', texto: `«${q.nombre}» deja de pedirse en esta salida. Lo registrado para cada chico queda en su historial como «No corresponde».`, aceptar: 'Quitar requisito', peligro: true }))) return;
      await inscripcionesService.quitarRequisito(viaje.id, q.id); avisar('Requisito quitado', q.nombre); recargar(); return;
    }
    const hb = e.target.closest('[data-habilitar]');
    if (hb) {
      const x = s.lista.find((y) => y.reserva.id === hb.dataset.habilitar);
      if (!(await confirmar({ titulo: `Habilitar a ${nombre(x.pasajero)}`, texto: 'Revisaste los datos y la documentación: queda habilitado para viajar. Si después algo cambia (un documento vence o se rechaza), la habilitación deja de valer.', aceptar: 'Habilitar' }))) return;
      try { await inscripcionesService.habilitar(x.reserva.id); avisar('Inscripción habilitada', nombre(x.pasajero)); recargar(); } catch (err) { avisar('No se pudo habilitar', err.message, 'error'); }
      return;
    }
    const mj = e.target.closest('[data-mensaje]');
    if (mj) { if (await abrirMensajeResponsable(mj.dataset.mensaje)) recargar(); return; }
    if (await accionMensajes(e)) recargar();
  });
  return el;
}

// ---------- panel de la reserva: inscripción y habilitación ----------
export async function panelInscripcion(r, recargar) {
  const e = await inscripcionesService.deReserva(r.id);
  if (!e.aplica) return null;
  const p = r.pasajero, v = r.viaje, h = e.habilitacion;
  const mensajes = await inscripcionesService.mensajesDe(r.id);
  const salud = p.salud || {};
  const el = crear(`<section class="panel panel-inscripcion hab-${h.estado}" data-panel-inscripcion>
    <div class="panel-cabecera"><h2>${ico('baby')}Inscripción y habilitación</h2>${chipHab(h.estado)}</div>
    <div class="panel-cuerpo">
      <ol class="tres-pasos" aria-label="Reserva, inscripción y habilitación">
        <li class="${['pre_reservado', 'confirmado'].includes(r.estado) ? 'ok' : 'falta'}"><span>Reserva</span><strong>${esc(ESTADOS_RESERVA[r.estado]?.texto || r.estado)}</strong></li>
        <li class="${e.inscripcionCompleta ? 'ok' : 'falta'}"><span>Inscripción</span><strong>${e.inscripcionCompleta ? 'Datos completos' : 'Faltan datos'}</strong></li>
        <li class="${h.estado === 'completa' ? 'ok' : h.estado === 'no_habilitado' ? 'critico' : 'falta'}"><span>Habilitación</span><strong>${esc(ESTADOS_HABILITACION[h.estado].corto)}</strong></li>
      </ol>
      <p class="texto-chico" style="margin:.7rem 0 0">${esc(p.nombre)} tiene <strong>${e.edad ?? '—'} años</strong> el día de la salida (la salida es ${esc(textoEdades(e.config).toLowerCase())}). ${esc(h.motivo)}</p>
      ${h.revocada ? `<p class="aviso-form alerta">${ico('triangle-alert')}<span>Se había habilitado el ${fechaNumerica(h.guardada.fecha)}, pero algo cambió después: la habilitación ya no vale hasta que se vuelva a revisar.</span></p>` : ''}
      <div class="adm-acciones" style="margin-top:.75rem">
        ${h.puedeHabilitar ? `<button type="button" class="btn btn-marca btn-chico" data-habilitar>${ico('shield-check')}Habilitar</button>` : ''}
        ${h.estado === 'completa' || h.revocada ? `<button type="button" class="btn btn-borde btn-chico" data-quitar-hab>${ico('x')}Quitar habilitación</button>` : ''}
        ${e.responsable ? `<button type="button" class="btn btn-borde btn-chico" data-mensaje>${ico('message-circle')}Mensaje al responsable</button>` : ''}
      </div>

      <h3 class="sub-panel">${ico('list-checks')}Requisitos de la salida</h3>
      <ul class="requisitos">${e.requisitos.map((q) => `<li class="${q.ok ? 'ok' : q.grupo === 'bloquea' ? 'critico' : q.grupo === 'revisar' ? 'revisar' : 'falta'}">${ico(q.ok ? 'circle-check' : q.grupo === 'revisar' ? 'search' : 'triangle-alert')}
        <div><strong>${esc(q.nombre)}${q.obligatorio ? '' : ' <small class="texto-suave">(opcional)</small>'}</strong><span>${esc(PIDE_A[q.pideA] || '')}${q.fechaLimite ? ` · límite ${fechaNumerica(q.fechaLimite)}` : ''}${q.observaciones ? ` · ${esc(q.observaciones)}` : ''}</span></div>
        <div class="req-acciones">${chip(ESTADOS_DOC, q.estado)}${q.docId ? `<button type="button" class="btn-texto texto-chico" data-doc="${esc(q.docId)}">Actualizar</button>` : ''}</div></li>`).join('') || '<li class="texto-suave">La salida no pide requisitos.</li>'}</ul>

      <h3 class="sub-panel">${ico('clipboard-list')}Datos de inscripción</h3>
      <ul class="requisitos">${e.datos.map((d) => `<li class="${d.ok ? 'ok' : 'falta'}">${ico(d.ok ? 'circle-check' : 'triangle-alert')}<div><strong>${esc(d.texto)}</strong><span>${esc(d.detalle)}</span></div></li>`).join('')}</ul>
      <p class="texto-chico" style="margin:.6rem 0 0">Cómo viaja: <strong>${esc(ACOMPANAMIENTO[e.acompanamiento].texto)}</strong>${e.config.acompanamiento === 'mixto' ? ' · <button type="button" class="btn-texto texto-chico" data-acomp>Cambiar</button>' : ''}</p>
      <div class="adm-acciones" style="margin-top:.75rem">
        <button type="button" class="btn btn-borde btn-chico" data-datos>${ico('pencil')}Editar datos de inscripción</button>
        <button type="button" class="btn btn-borde btn-chico" data-salud>${ico('lock')}Ficha de salud${salud.declarada ? '' : ' (sin declarar)'}</button>
        <a class="btn btn-suave btn-chico" href="#/admin/pasajeros/${esc(p.id)}">${ico('users')}Representantes</a>
      </div>

      <h3 class="sub-panel">${ico('message-circle')}Mensajes al responsable</h3>
      ${listaMensajes(mensajes)}
    </div>
  </section>`);

  el.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-habilitar]')) {
      if (!(await confirmar({ titulo: `Habilitar a ${p.nombre}`, texto: 'Revisaste los datos y la documentación: queda habilitado para viajar. Si después algo cambia, la habilitación deja de valer.', aceptar: 'Habilitar' }))) return;
      try { await inscripcionesService.habilitar(r.id); avisar('Inscripción habilitada', `${p.nombre} ${p.apellido}`); recargar(); } catch (err) { avisar('No se pudo habilitar', err.message, 'error'); }
      return;
    }
    if (ev.target.closest('[data-quitar-hab]')) {
      if (!(await confirmar({ titulo: 'Quitar la habilitación', texto: 'La inscripción vuelve a quedar «Pendiente de revisión» (o en el estado que corresponda según sus requisitos).', aceptar: 'Quitar habilitación', peligro: true }))) return;
      await inscripcionesService.quitarHabilitacion(r.id); avisar('Habilitación quitada'); recargar(); return;
    }
    if (ev.target.closest('[data-mensaje]')) { if (await abrirMensajeResponsable(r.id)) recargar(); return; }
    const doc = ev.target.closest('[data-doc]');
    if (doc) { const q = e.requisitos.find((x) => x.docId === doc.dataset.doc); if (await abrirEstadoDocumento({ ...q.doc, pasajero: { nombre: `${p.nombre} ${p.apellido}` } })) recargar(); return; }
    if (ev.target.closest('[data-datos]')) { if (await abrirDatosInscripcion(p)) recargar(); return; }
    if (ev.target.closest('[data-salud]')) { if (await abrirSalud(p)) recargar(); return; }
    if (ev.target.closest('[data-acomp]')) { if (await abrirAcompanamiento(r, v)) recargar(); return; }
    if (await accionMensajes(ev)) recargar();
  });
  return el;
}

function abrirDatosInscripcion(p) {
  const em = p.contactoEmergencia || {};
  const ret = p.autorizadosRetiro || [];
  const fila = (i) => { const x = ret[i - 1] || {}; return `${campo(`retiro${i}Nombre`, `Persona ${i}: nombre y apellido`, entrada(`retiro${i}Nombre`, x.nombre || '', 'autocomplete="off"'), { opcional: i > 1 })}
    ${campo(`retiro${i}Vinculo`, 'Vínculo', entrada(`retiro${i}Vinculo`, x.vinculo || '', 'placeholder="Madre, abuelo, tía…"'), { opcional: true })}
    ${campo(`retiro${i}Telefono`, 'Teléfono', entrada(`retiro${i}Telefono`, x.telefono || '', 'type="tel"'), { opcional: true })}`; };
  return new Promise((resolver) => {
    let ok = null;
    formularioModal({
      titulo: `Datos de inscripción de ${p.nombre}`, subtitulo: 'Datos ficticios de demostración. Quien retira presenta su documento al llegar: no se cargan DNI.', aceptar: 'Guardar',
      cuerpo: `<h3 class="form-seccion">Contacto de emergencia</h3>
        ${campo('emergenciaNombre', 'Nombre', entrada('emergenciaNombre', em.nombre || ''))}
        ${campo('emergenciaTelefono', 'Teléfono', entrada('emergenciaTelefono', em.telefono || '', 'type="tel"'))}
        ${campo('emergenciaVinculo', 'Vínculo', entrada('emergenciaVinculo', em.vinculo || ''), { opcional: true })}
        <h3 class="form-seccion">Personas autorizadas a retirarlo</h3>
        ${fila(1)}
        <details class="form-mas" ${ret.length > 1 ? 'open' : ''}><summary>Más personas autorizadas</summary><div class="form-grilla-interna">${fila(2)}${fila(3)}</div></details>`,
      async alEnviar(d) { ok = await inscripcionesService.guardarDatos(p.id, d); return ok; },
      alCerrar: () => resolver(ok), exito: 'Datos de inscripción guardados'
    });
  });
}

// Ficha de salud: se muestra solo a pedido, con aviso de acceso restringido
function abrirSalud(p) {
  const s = p.salud || {};
  return new Promise((resolver) => {
    let ok = null;
    formularioModal({
      titulo: `Ficha de salud de ${p.nombre}`, ancho: false, aceptar: 'Guardar',
      subtitulo: 'Acceso restringido: solo para la coordinación de la salida. No se muestra en listados, mensajes ni en el portal.',
      cuerpo: `<p class="aviso-form ancho-total">${ico('lock')}<span>Datos ficticios de demostración. En producción esta información requiere permisos especiales y queda registrada cada consulta.</span></p>
        <label class="casilla ancho-total"><input type="checkbox" name="declarada" ${s.declarada ? 'checked' : ''}>El responsable declaró la ficha de salud${s.fecha ? ` (el ${fechaNumerica(s.fecha)})` : ''}</label>
        ${campo('alergias', 'Alergias', area('alergias', s.alergias || '', 'rows="2"'), { ancho: true, opcional: true })}
        ${campo('medicacion', 'Medicación', area('medicacion', s.medicacion || '', 'rows="2"'), { ancho: true, opcional: true })}
        ${campo('cuidados', 'Cuidados o indicaciones', area('cuidados', s.cuidados || '', 'rows="2"'), { ancho: true, opcional: true })}
        ${campo('cobertura', 'Obra social o prepaga', entrada('cobertura', s.cobertura || ''), { ancho: true, opcional: true })}`,
      async alEnviar(d) { ok = await inscripcionesService.guardarSalud(p.id, d); return ok; },
      alCerrar: () => resolver(ok), exito: 'Ficha de salud guardada'
    });
  });
}

async function abrirAcompanamiento(r, v) {
  const adultos = await menoresService.acompanantesPosibles(v.id, r.pasajeroId);
  return new Promise((resolver) => {
    let ok = null;
    formularioModal({
      titulo: 'Cómo viaja', ancho: false, aceptar: 'Guardar',
      cuerpo: `${campo('acompanamiento', 'Viaja', seleccion('acompanamiento', opciones([['coordinacion', ACOMPANAMIENTO.coordinacion.texto], ['familiar', ACOMPANAMIENTO.familiar.texto]], r.acompanamiento || 'coordinacion')), { ancho: true })}
        ${campo('responsableId', 'Adulto de la familia', seleccion('responsableId', '<option value="">Elegí un adulto con reserva en la salida</option>' + opciones(adultos.map((a) => [a.id, `${a.apellido}, ${a.nombre}`]), r.responsableId || '')), { ancho: true, ayuda: 'Solo si viaja con un familiar: tiene que tener su propia reserva activa.' })}`,
      async alEnviar(d) { ok = await inscripcionesService.cambiarAcompanamiento(r.id, d.acompanamiento, d.responsableId); return ok; },
      alCerrar: () => resolver(ok), exito: 'Acompañamiento actualizado'
    });
  });
}

