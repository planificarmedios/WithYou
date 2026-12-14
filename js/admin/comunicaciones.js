// Centro de comunicaciones: tareas generadas por las reglas o creadas a mano, para contactar por WhatsApp.
// Flujo: revisar el texto → abrir WhatsApp (queda «WhatsApp abierto») → confirmar a mano si se envió.
// También: historial, reglas, plantillas, vencimientos administrativos de WithYou y simulación del motor.

import { crear, esc, ico, $, $$, leerFormulario, mostrarErrores } from '../components/dom.js';
import { fechaNumerica, hoyISO, sumarDias, dinero } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { avisar, abrirModal, confirmar } from '../components/ui.js';
import { actualizarQuery } from '../router.js';
import { mejorarSelects } from '../components/desplegable.js';
import { comunicacionesService, ESTADOS_TAREA, PRIORIDADES, REGLAS, VARIABLES, TIPOS_MANUALES, PLANTILLAS_DEFECTO } from '../services/comunicaciones.js';
import { cabecera, chip, filtroSelect, opciones, ponerFiltros, campo, entrada, area, seleccion, formularioModal } from './comun.js';

const hora = (iso) => { const d = new Date(iso); return `${fechaNumerica(iso.slice(0, 10))} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const ESTADOS_OBLIGACION = {
  pendiente: { texto: 'Pendiente', clase: 'chip-sol', icono: 'clock' },
  vencida: { texto: 'Vencida sin pago', clase: 'chip-coral', icono: 'triangle-alert' },
  pagada: { texto: 'Pagada', clase: 'chip-mar', icono: 'circle-check' }
};
const VISTAS = [
  { id: 'hacer', texto: 'Para hacer', filtro: (t) => t.abierta && t.canal !== 'interno' },
  { id: 'confirmar', texto: 'Sin confirmar', filtro: (t) => t.estado === 'abierto' },
  { id: 'historial', texto: 'Historial', filtro: () => true },
  { id: 'reglas', texto: 'Reglas', panel: true },
  { id: 'plantillas', texto: 'Plantillas', panel: true },
  { id: 'mantenimiento', texto: 'Mantenimiento de WithYou', panel: true }
];
const textoEstado = (t) => (t.canal === 'interno' && t.estado === 'confirmada' ? { ...ESTADOS_TAREA.confirmada, texto: 'Visto' } : ESTADOS_TAREA[t.estado]);
const chipEstado = (t) => { const e = textoEstado(t); return `<span class="chip ${e.clase}" title="${esc(e.ayuda)}">${ico(e.icono)}${esc(e.texto)}</span>`; };

// ---------- ventana de una tarea ----------
// Revisar el texto, abrir WhatsApp y confirmar a mano. Devuelve una promesa: true si cambió algo.
export async function abrirTarea(id) {
  let t;
  try { t = await comunicacionesService.detalle(id); } catch (err) { avisar('No se puede abrir', err.message, 'error'); return false; }
  return new Promise((resolver) => {
    let cambio = false;
    const interno = t.canal === 'interno';
    const editable = t.abierta && !interno;
    const cuerpo = crear(`<div class="cm-tarea">
      <div class="cm-tarea-datos">
        ${chip(PRIORIDADES, t.prioridad)}${chipEstado(t)}<span class="texto-suave texto-chico">${esc(t.tipoTexto)} · generada el ${esc(hora(t.fecha))}${t.fechaLimite ? ` · límite ${esc(fechaNumerica(t.fechaLimite))}` : ''}</span>
      </div>
      <div class="mensaje-para">${ico(interno ? 'bell' : 'message-circle')}<div><strong>Para ${esc(t.destinatario?.nombre || '—')}</strong><span>${esc(t.destinatario?.vinculo || '')}${t.destinatario?.telefono ? ` · ${esc(t.destinatario.telefono)}` : interno ? ' · aviso interno, sin WhatsApp' : ''}</span></div></div>
      ${!interno && !t.telefonoValido && t.abierta ? `<form class="cm-telefono" data-form-tel novalidate><div class="campo" data-campo="telefono"><label for="cmTel">Teléfono para WhatsApp</label><input class="control" id="cmTel" name="telefono" type="tel" value="${esc(t.destinatario?.telefono || '')}" placeholder="Ej.: 223 555-0101"><small class="ayuda">Corrige el teléfono solo para este mensaje. Para cambiarlo siempre, editá la ficha.</small><span class="error"></span></div><button type="submit" class="btn btn-borde btn-chico">${ico('check')}Guardar teléfono</button></form>` : ''}
      <p class="cm-motivo">${ico('info')}<span><b>Motivo:</b> ${esc(t.motivo || '—')}${t.viaje ? ` · <a href="#/admin/viajes/${esc(t.viaje.id)}">${esc(t.viaje.nombre)}</a>` : ''}${t.reservaId ? ` · <a href="#/admin/reservas/${esc(t.reservaId)}">${esc(t.reservaId)}</a>` : ''}</span></p>
      <div class="campo" data-campo="texto"><label for="cmTexto">${interno ? 'Aviso' : 'Mensaje'}</label><textarea class="control" id="cmTexto" rows="6" ${editable ? '' : 'readonly'}>${esc(t.texto)}</textarea>
        ${editable ? '<small class="ayuda">Podés ajustarlo antes de abrir WhatsApp. No incluyas DNI, datos médicos ni otros datos sensibles: el texto viaja en el enlace.</small>' : ''}<span class="error"></span></div>
      ${!interno && t.abierta ? `<p class="aviso-form">${ico('info')}<span>Abrir WhatsApp no envía nada ni lo marca como enviado: lo mandás vos desde WhatsApp y después confirmás acá.</span></p>` : ''}
      <div class="cm-confirmar" ${t.estado === 'abierto' ? '' : 'hidden'}><p><strong>¿Pudiste enviar el mensaje?</strong> Confirmalo solo si lo mandaste desde WhatsApp.</p></div>
      <details class="cm-historial"><summary>Historial (${t.historial.length})</summary><ol>${t.historial.slice().reverse().map((h) => `<li><span>${esc(hora(h.fecha))}</span>${chip(ESTADOS_TAREA, h.estado)}<span>${esc(h.nota || '')}</span></li>`).join('')}</ol></details>
    </div>`);
    const m = abrirModal({ titulo: t.tipoTexto, subtitulo: t.pasajero ? `${t.pasajero.nombre}${t.viaje ? ` · ${t.viaje.nombre}` : ''}` : '', contenido: cuerpo, ancho: true, pie: '<div class="cm-pie"></div>', alCerrar: () => resolver(cambio) });
    const pie = $('.cm-pie', m.elemento);
    const texto = $('#cmTexto', cuerpo);
    const ok = (titulo, sub = '') => { cambio = true; avisar(titulo, sub); m.cerrar(); };
    const fallo = (err) => { if (err.errores) { mostrarErrores(cuerpo, err.errores); if (err.errores.texto || err.errores.telefono) return; } avisar('No se pudo', err.message, 'error'); };

    function botones(estado) {
      if (interno) {
        pie.innerHTML = `<button type="button" class="btn btn-borde" data-cerrar>Cerrar</button>${t.abierta ? `<button type="button" class="btn btn-marca" data-confirmar>${ico('check')}Marcar como visto</button>` : ''}`;
      } else if (estado === 'abierto') {
        pie.innerHTML = `<button type="button" class="btn btn-borde" data-cerrar>Todavía no (queda abierto)</button><button type="button" class="btn btn-borde" data-no-enviada>No lo envié</button><button type="button" class="btn btn-suave" data-abrir-wa>${ico('message-circle')}Abrir otra vez</button><button type="button" class="btn btn-marca" data-confirmar>${ico('check')}Sí, lo envié</button>`;
      } else if (t.abierta) {
        pie.innerHTML = `<button type="button" class="btn-texto cm-cancelar" data-cancelar>Cancelar la comunicación</button><span class="cm-pie-esp"></span>${estado !== 'pendiente' && t.tipo !== 'menores' ? '<button type="button" class="btn btn-borde" data-posponer>Posponer</button>' : ''}<button type="button" class="btn btn-borde" data-revisar>Guardar revisión</button><button type="button" class="btn btn-marca" data-abrir-wa ${t.telefonoValido ? '' : 'disabled title="Falta un teléfono válido"'}>${ico('send')}Abrir WhatsApp</button>`;
      } else if (estado === 'no_enviada') {
        pie.innerHTML = `<button type="button" class="btn btn-borde" data-cerrar>Cerrar</button><button type="button" class="btn btn-marca" data-reabrir>${ico('rotate-ccw')}Volver a preparar</button>`;
      } else pie.innerHTML = '<button type="button" class="btn btn-borde" data-cerrar>Cerrar</button>';
    }
    botones(t.estado);

    $('[data-form-tel]', cuerpo)?.addEventListener('submit', async (e) => {
      e.preventDefault(); mostrarErrores(e.target, {});
      try { await comunicacionesService.cambiarTelefono(t.id, leerFormulario(e.target).telefono); cambio = true; m.cerrar(); avisar('Teléfono guardado', 'Ya podés abrir WhatsApp.'); abrirTarea(t.id); } catch (err) { fallo(err); }
    });
    pie.addEventListener('click', async (e) => {
      mostrarErrores(cuerpo, {});
      try {
        if (e.target.closest('[data-abrir-wa]')) {
          const { enlace } = await comunicacionesService.abrirWhatsApp(t.id, texto.value);
          cambio = true;
          window.open(enlace, '_blank', 'noopener');
          texto.readOnly = true;
          $('.cm-confirmar', cuerpo).hidden = false;
          botones('abierto');
        } else if (e.target.closest('[data-confirmar]')) {
          await comunicacionesService.confirmar(t.id); ok(interno ? 'Aviso marcado como visto' : 'Envío confirmado', interno ? '' : 'Queda en el historial como enviado.');
        } else if (e.target.closest('[data-no-enviada]')) {
          await comunicacionesService.noEnviada(t.id); ok('Registrada como no enviada', 'Podés volver a prepararla desde el historial.');
        } else if (e.target.closest('[data-revisar]')) {
          const r = await comunicacionesService.revisar(t.id, texto.value); ok(r.estado === 'lista' ? 'Lista para contactar' : 'Texto guardado', r.estado === 'lista' ? '' : 'Falta un teléfono válido.');
        } else if (e.target.closest('[data-posponer]')) {
          await comunicacionesService.posponer(t.id); ok('Quedó pendiente');
        } else if (e.target.closest('[data-reabrir]')) {
          await comunicacionesService.reabrir(t.id); cambio = true; m.cerrar(); abrirTarea(t.id);
        } else if (e.target.closest('[data-cancelar]')) {
          if (!(await confirmar({ titulo: 'Cancelar la comunicación', texto: 'Queda en el historial como cancelada y no se vuelve a generar por la misma situación.', aceptar: 'Cancelar la comunicación', peligro: true }))) return;
          await comunicacionesService.cancelar(t.id); ok('Comunicación cancelada');
        }
      } catch (err) { fallo(err); }
    });
  });
}

// ---------- historial reutilizable (ficha del pasajero y de la salida) ----------
export function panelHistorial(lista, { recargar, vacio = 'Todavía no hay comunicaciones.', conPasajero = false } = {}) {
  const el = crear(`<div class="cm-lista-corta">${lista.length ? `<ul>${lista.map((t) => `<li>
      <div><strong>${esc(t.tipoTexto)}</strong><span>${esc(hora(t.fecha))} · a ${esc(t.destinatario?.nombre || '—')}${conPasajero && t.pasajero ? ` (por ${esc(t.pasajero.nombre)})` : ''}</span><span class="texto-suave">${esc(t.motivo || '')}</span></div>
      <div class="cm-lista-estado">${chipEstado(t)}<button type="button" class="btn-texto texto-chico" data-tarea="${esc(t.id)}">${t.abierta ? 'Gestionar' : 'Ver'}</button></div>
    </li>`).join('')}</ul>` : `<p class="texto-suave texto-chico" style="margin:0">${esc(vacio)}</p>`}
    <p class="texto-chico" style="margin:.6rem 0 0"><a href="#/admin/comunicaciones">${ico('send')}Ir al centro de comunicaciones</a></p></div>`);
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-tarea]'); if (b && (await abrirTarea(b.dataset.tarea))) recargar?.(); });
  return el;
}

// ---------- simulación del motor ----------
function abrirSimulacion() {
  const hoy = hoyISO();
  const cuerpo = crear(`<div class="cm-sim">
    <p class="texto-suave texto-chico" style="margin-top:0">${ico('flask-conical')}La simulación evalúa las reglas como si fuera otro día y muestra qué tareas se generarían y cuáles se cancelarían. <b>No guarda nada.</b> En producción, el servidor evalúa las reglas solo, todos los días (tarea programada).</p>
    <div class="cm-sim-barra">
      <div class="campo"><label for="cmSimFecha">Simular el día</label><input class="control" type="date" id="cmSimFecha" value="${hoy}"></div>
      <div class="cm-sim-rapidos" role="group" aria-label="Días rápidos">${[0, 3, 5, 7, 10, 15, 30].map((n) => `<button type="button" class="btn btn-borde btn-chico" data-dias="${n}">${n ? `+${n} días` : 'Hoy'}</button>`).join('')}</div>
      <button type="button" class="btn btn-marca" data-simular>${ico('play')}Simular</button>
    </div>
    <div class="cm-sim-resultado" aria-live="polite"></div>
  </div>`);
  abrirModal({ titulo: 'Simular el motor de reglas', contenido: cuerpo, ancho: true, pie: '<button type="button" class="btn btn-borde" data-cerrar>Cerrar</button>' });
  const fecha = $('#cmSimFecha', cuerpo), res = $('.cm-sim-resultado', cuerpo);
  async function simular() {
    const r = await comunicacionesService.ejecutar({ hoy: fecha.value || hoy, simular: true });
    const porRegla = {};
    for (const t of r.nuevas) porRegla[t.tipoTexto] = (porRegla[t.tipoTexto] || 0) + 1;
    res.innerHTML = `<div class="resumen-barra"><div><span>Día simulado</span><strong>${esc(fechaNumerica(r.hoy))}</strong></div><div><span>Tareas nuevas</span><strong>${r.nuevas.length}</strong></div><div><span>Se cancelarían</span><strong>${r.canceladas.length}</strong></div></div>
      ${r.nuevas.length ? `<ul class="cm-sim-reglas">${Object.entries(porRegla).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><b>${n}</b> ${esc(k)}</li>`).join('')}</ul>
      <ol class="cm-sim-lista">${r.nuevas.slice(0, 40).map((t) => `<li>${chip(PRIORIDADES, t.prioridad)}<div><strong>${esc(t.tipoTexto)} · ${esc(t.destinatario?.nombre || '—')}</strong><span>${esc(t.motivo)}</span></div></li>`).join('')}</ol>
      ${r.nuevas.length > 40 ? `<p class="texto-suave texto-chico">Y ${r.nuevas.length - 40} más.</p>` : ''}` : '<p class="texto-suave">Ese día no se generaría ninguna tarea nueva (las que corresponden ya existen o no hay situaciones).</p>'}
      ${r.canceladas.length ? `<h3 class="cm-sim-titulo">Se cancelarían porque ya no corresponden</h3><ul class="cm-sim-reglas">${r.canceladas.slice(0, 20).map((t) => `<li>${esc(t.tipoTexto)} · ${esc(t.destinatario?.nombre || '—')}</li>`).join('')}</ul>` : ''}`;
  }
  cuerpo.addEventListener('click', (e) => {
    const d = e.target.closest('[data-dias]'); if (d) { fecha.value = sumarDias(hoy, Number(d.dataset.dias)); simular(); }
    if (e.target.closest('[data-simular]')) simular();
  });
  simular();
}

// ---------- comunicación manual ----------
async function abrirNueva(viajes, viajeInicial = '') {
  return new Promise((resolver) => {
    let creadas = false;
    let posibles = [];
    const tipo0 = TIPOS_MANUALES[0].id;
    const cuerpo = crear(`<form class="adm-form cm-nueva" novalidate><div class="grilla-form">
      ${campo('tipo', 'Tipo de comunicación', seleccion('tipo', opciones(TIPOS_MANUALES.map((x) => [x.id, x.titulo]), tipo0)))}
      ${campo('viajeId', 'Salida relacionada', seleccion('viajeId', opciones(viajes.map((v) => [v.id, `${v.nombre} · ${fechaNumerica(v.fechaSalida)}`]), viajeInicial, 'Sin salida (información general)')), { opcional: true })}
      ${campo('grupo', 'Destinatarios', seleccion('grupo', opciones([['reservas', 'Pasajeros con reserva en la salida'], ['todos', 'Todos los pasajeros activos']], viajeInicial ? 'reservas' : 'todos')))}
      ${campo('prioridad', 'Prioridad', seleccion('prioridad', opciones(Object.entries(PRIORIDADES).map(([k, p]) => [k, p.texto]), 'media')))}
      <div class="campo ancho-total" data-campo="destinatarios"><label>Elegí a quiénes <span class="texto-suave" data-cuantos></span></label>
        <div class="cm-dest-barra"><input class="control" type="search" placeholder="Buscar por nombre…" data-buscar-dest aria-label="Buscar destinatario"><button type="button" class="btn-texto" data-todos-dest>Todos</button><button type="button" class="btn-texto" data-ninguno-dest>Ninguno</button></div>
        <div class="cm-dest" data-dest></div><span class="error"></span></div>
      ${campo('texto', 'Mensaje', area('texto', PLANTILLAS_DEFECTO[tipo0].texto, 'rows="5"'), { ancho: true, ayuda: `Variables: ${['nombre', 'apellido', 'destino', 'fecha_viaje', 'nombre_menor', 'nombre_agencia'].map((v) => `<button type="button" class="cm-var" data-var="${v}">{${v}}</button>`).join(' ')}. Se completa para cada persona. Sin DNI ni datos sensibles.` })}
      <div class="ancho-total cm-vista-previa" hidden><span class="texto-chico texto-suave">Vista previa para <b data-previa-para></b>:</span><p data-previa></p></div>
    </div><div class="adm-form-error" role="alert" hidden></div>
    <p class="aviso-form">${ico('info')}<span>Se crea una tarea por destinatario, con su mensaje. Nada se envía solo: cada mensaje lo abrís y lo confirmás desde el centro.</span></p></form>`);
    const m = abrirModal({ titulo: 'Nueva comunicación', contenido: cuerpo, ancho: true, pie: `<button type="button" class="btn btn-borde" data-cerrar>Cancelar</button><button type="button" class="btn btn-marca" data-crear>${ico('plus')}Crear tareas</button>`, alCerrar: () => resolver(creadas) });
    mejorarSelects(cuerpo, { marcador: 'Escribí para buscar…' });
    const f = (n) => cuerpo.querySelector(`[name="${n}"]`);
    const caja = $('[data-dest]', cuerpo), buscar = $('[data-buscar-dest]', cuerpo);
    const marcados = () => $$('input[data-p]:checked', caja).map((x) => x.value);
    function contar() { const n = marcados().length; $('[data-cuantos]', cuerpo).textContent = `(${n} de ${posibles.length})`; previa(); }
    function previa() {
      const id = marcados()[0]; const caja2 = $('.cm-vista-previa', cuerpo);
      if (!id) { caja2.hidden = true; return; }
      caja2.hidden = false;
      $('[data-previa-para]', cuerpo).textContent = posibles.find((p) => p.id === id)?.nombre || '';
      $('[data-previa]', cuerpo).textContent = comunicacionesService.vistaPrevia({ texto: f('texto').value, viajeId: f('viajeId').value, pasajeroId: id });
    }
    async function cargarDestinatarios() {
      posibles = await comunicacionesService.destinatariosPosibles({ viajeId: f('viajeId').value, grupo: f('grupo').value });
      const porSalida = f('grupo').value === 'reservas';
      caja.innerHTML = posibles.length ? posibles.map((p) => `<label class="cm-dest-item ${p.telefonoValido ? '' : 'sin-tel'}" data-nombre="${esc(p.nombre.toLowerCase())}"><input type="checkbox" data-p value="${esc(p.id)}" ${porSalida && p.telefonoValido ? 'checked' : ''}><span>${esc(p.nombre)}<small>${p.destinatario?.deMenor ? `a ${esc(p.destinatario.nombre)} (${esc(p.destinatario.vinculo)})` : esc(p.destinatario?.telefono || 'sin teléfono')}${p.telefonoValido ? '' : ' · sin teléfono válido'}</small></span></label>`).join('')
        : `<p class="texto-suave texto-chico">${f('grupo').value === 'reservas' && !f('viajeId').value ? 'Elegí una salida para ver sus pasajeros.' : 'No hay pasajeros para mostrar.'}</p>`;
      buscar.value = ''; contar();
    }
    cuerpo.addEventListener('change', (e) => {
      const n = e.target.name;
      if (n === 'tipo') { f('texto').value = comunicacionesService.plantillas()[e.target.value].texto; previa(); }
      if (n === 'viajeId' || n === 'grupo') cargarDestinatarios();
      if (e.target.matches('input[data-p]')) contar();
    });
    f('texto').addEventListener('input', previa);
    buscar.addEventListener('input', () => { const q = buscar.value.trim().toLowerCase(); $$('.cm-dest-item', caja).forEach((l) => (l.hidden = q && !l.dataset.nombre.includes(q))); });
    cuerpo.addEventListener('click', (e) => {
      if (e.target.closest('[data-todos-dest]')) { $$('.cm-dest-item:not([hidden]) input', caja).forEach((x) => (x.checked = true)); contar(); }
      if (e.target.closest('[data-ninguno-dest]')) { $$('input[data-p]', caja).forEach((x) => (x.checked = false)); contar(); }
      const v = e.target.closest('[data-var]');
      if (v) { const ta = f('texto'); const i = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, i) + `{${v.dataset.var}}` + ta.value.slice(ta.selectionEnd ?? i); ta.focus(); previa(); }
    });
    $('[data-crear]', m.elemento).addEventListener('click', async (e) => {
      const err = $('.adm-form-error', cuerpo); err.hidden = true; mostrarErrores(cuerpo, {});
      e.target.disabled = true;
      try {
        const r = await comunicacionesService.crearManual({ tipo: f('tipo').value, viajeId: f('viajeId').value, prioridad: f('prioridad').value, texto: f('texto').value, pasajeroIds: marcados() });
        creadas = r.creadas.length > 0;
        avisar(r.creadas.length ? `${r.creadas.length} ${r.creadas.length === 1 ? 'tarea creada' : 'tareas creadas'}` : 'No se creó ninguna tarea', r.omitidas.length ? `${r.omitidas.length} ya tenían una comunicación igual abierta.` : 'Una por destinatario, para revisar y enviar desde el centro.', r.creadas.length ? 'exito' : 'info');
        m.cerrar();
      } catch (er) {
        if (er.errores) mostrarErrores(cuerpo, er.errores);
        err.innerHTML = `${ico('triangle-alert')}<span>${esc(er.message)}</span>`; err.hidden = false;
        e.target.disabled = false;
      }
    });
    cargarDestinatarios();
  });
}

// ---------- vistas de configuración ----------
function vistaReglas(alGuardar) {
  const config = comunicacionesService.configReglas();
  const grupo = (g, titulo, texto) => `<section class="panel"><div class="panel-cabecera"><h2>${ico(g === 'agencia' ? 'send' : 'wrench')}${esc(titulo)}</h2></div><div class="panel-cuerpo"><p class="texto-suave texto-chico" style="margin-top:0">${texto}</p>
    <ul class="cm-reglas">${REGLAS.filter((r) => r.grupo === g).map((r) => `<li><form data-regla="${r.id}" novalidate>
      <label class="cm-interruptor"><input type="checkbox" name="activa" ${config[r.id].activa ? 'checked' : ''}><span class="sr-only">Regla activa: ${esc(r.titulo)}</span></label>
      <div class="cm-regla-texto"><strong>${ico(r.icono)}${esc(r.titulo)} ${chip(PRIORIDADES, r.prioridad)}</strong><span>${esc(r.descripcion)}</span></div>
      ${r.parametro ? `<div class="campo" data-campo="dias"><label for="cmDias-${r.id}">${esc(r.parametro)}</label><input class="control" id="cmDias-${r.id}" name="dias" type="number" min="0" max="365" value="${config[r.id].dias}"><span class="error"></span></div>` : '<div></div>'}
      <button type="submit" class="btn btn-borde btn-chico">Guardar</button>
    </form></li>`).join('')}</ul></div></section>`;
  const el = crear(`<div>
    ${grupo('agencia', 'Comunicaciones automáticas de la agencia', 'Cada regla detecta una situación y genera una tarea por evento y destinatario, sin duplicados. Si la situación se resuelve antes de abrir WhatsApp (por ejemplo, se registra el pago), la tarea se cancela sola. Al desactivar una regla, las tareas que ya generó no se tocan.')}
    ${grupo('administrativa', 'Avisos administrativos para Natalia', 'Avisos internos sobre los vencimientos de la plataforma. Se configuran en «Mantenimiento de WithYou».')}
  </div>`);
  el.addEventListener('submit', async (e) => {
    e.preventDefault(); const form = e.target; mostrarErrores(form, {});
    const d = leerFormulario(form);
    try { const r = await comunicacionesService.guardarRegla(form.dataset.regla, { activa: Boolean(d.activa), dias: d.dias }); avisar('Regla guardada', r.activa ? 'Activa.' : 'Desactivada: no genera tareas nuevas.'); alGuardar?.(); }
    catch (err) { if (err.errores) mostrarErrores(form, err.errores); else avisar('No se pudo guardar', err.message, 'error'); }
  });
  return el;
}

function vistaPlantillas() {
  const p = comunicacionesService.plantillas();
  const item = (k) => `<li><form data-plantilla="${k}" novalidate>
    <div class="campo" data-campo="texto"><label for="cmPl-${k}">${esc(p[k].titulo)}${p[k].propia ? ' <span class="chip chip-arena">Editada</span>' : ''}</label><textarea class="control" id="cmPl-${k}" name="texto" rows="3">${esc(p[k].texto)}</textarea><span class="error"></span></div>
    <div class="cm-plantilla-acciones"><button type="button" class="btn-texto texto-chico" data-original="${k}">Volver al texto original</button><button type="submit" class="btn btn-borde btn-chico">Guardar</button></div>
  </form></li>`;
  const el = crear(`<div>
    <section class="panel"><div class="panel-cabecera"><h2>${ico('braces')}Variables disponibles</h2></div><div class="panel-cuerpo"><dl class="cm-variables">${Object.entries(VARIABLES).map(([k, t]) => `<div><dt>{${esc(k)}}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
      <p class="texto-suave texto-chico" style="margin-bottom:0">Las variables nunca dan DNI, datos médicos ni observaciones internas. Los mensajes al responsable de las salidas para menores se editan en Configuración.</p></div></section>
    <section class="panel"><div class="panel-cabecera"><h2>${ico('zap')}Mensajes de las reglas</h2></div><div class="panel-cuerpo"><ul class="cm-plantillas">${Object.keys(p).filter((k) => !p[k].manual && k !== 'mantenimiento').map(item).join('')}</ul></div></section>
    <section class="panel"><div class="panel-cabecera"><h2>${ico('pencil')}Comunicaciones manuales</h2></div><div class="panel-cuerpo"><ul class="cm-plantillas">${Object.keys(p).filter((k) => p[k].manual).map(item).join('')}</ul></div></section>
  </div>`);
  el.addEventListener('submit', async (e) => {
    e.preventDefault(); const form = e.target; mostrarErrores(form, {});
    try { await comunicacionesService.guardarPlantilla(form.dataset.plantilla, leerFormulario(form).texto); avisar('Plantilla guardada', 'Se usa en las tareas que se generen desde ahora.'); }
    catch (err) { if (err.errores) mostrarErrores(form, err.errores); else avisar('No se pudo guardar', err.message, 'error'); }
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-original]'); if (!b) return;
    const r = await comunicacionesService.restaurarPlantilla(b.dataset.original);
    $(`#cmPl-${b.dataset.original}`, el).value = r.texto; avisar('Texto original restaurado');
  });
  return el;
}

function formObligacion(ob, alGuardar) {
  formularioModal({
    titulo: ob ? 'Editar vencimiento' : 'Nuevo vencimiento administrativo', subtitulo: 'Avisos internos para Natalia: no se envían por WhatsApp.', aceptar: 'Guardar',
    cuerpo: `${campo('concepto', 'Concepto', entrada('concepto', ob?.concepto || 'Mantenimiento mensual de WithYou'), { ancho: true })}
      ${campo('importe', 'Importe (pesos)', entrada('importe', ob?.importe || '', 'inputmode="numeric"'))}
      ${campo('vencimiento', 'Vencimiento', entrada('vencimiento', ob?.vencimiento || '', 'type="date"'))}
      ${campo('avisos', 'Avisar con anticipación (días)', entrada('avisos', (ob?.avisos || [10, 5]).join(', ')), { ayuda: 'Separados por coma. Además se avisa el día del vencimiento y si queda impago.' })}
      ${campo('recurrente', 'Repetición', seleccion('recurrente', opciones([['mensual', 'Mensual: al pagarla se crea la del mes siguiente'], ['no', 'Una sola vez']], ob?.recurrente || 'mensual')))}
      ${campo('observaciones', 'Observaciones', area('observaciones', ob?.observaciones || '', 'rows="2"'), { opcional: true, ancho: true })}`,
    alEnviar: async (d) => { const r = await comunicacionesService.guardarObligacion({ ...d, id: ob?.id }); await comunicacionesService.ejecutar(); alGuardar?.(); return r; },
    exito: 'Vencimiento guardado'
  });
}

function vistaMantenimiento(tareas, alCambiar) {
  const hoy = hoyISO();
  const lista = comunicacionesService.obligaciones();
  const estadoOb = (o) => (o.estado === 'pagada' ? 'pagada' : o.vencimiento < hoy ? 'vencida' : 'pendiente');
  const avisos = tareas.filter((t) => t.canal === 'interno').sort((a, b) => b.fecha.localeCompare(a.fecha));
  const el = crear(`<div>
    <section class="panel"><div class="panel-cabecera"><h2>${ico('wrench')}Vencimientos de la plataforma</h2><button type="button" class="btn btn-borde btn-chico" data-nueva-ob>${ico('plus')}Nuevo vencimiento</button></div><div class="panel-cuerpo">
      <p class="texto-suave texto-chico" style="margin-top:0">Natalia recibe avisos internos en el centro: los días configurados antes del vencimiento, el día del vencimiento y si queda impago. Al registrar el pago se cancelan los avisos pendientes de ese vencimiento. Datos ficticios de demostración.</p>
      ${lista.length ? `<ul class="cm-obligaciones">${lista.map((o) => `<li>
        <div><strong>${esc(o.concepto)}</strong><span>${esc(dinero(o.importe, o.moneda || 'ARS'))} · vence el ${esc(fechaNumerica(o.vencimiento))} · avisos ${esc((o.avisos || []).join(' y '))} días antes${o.recurrente === 'mensual' ? ' · mensual' : ''}${o.fechaPago ? ` · pagado el ${esc(fechaNumerica(o.fechaPago))}` : ''}</span>${o.observaciones ? `<span class="texto-suave">${esc(o.observaciones)}</span>` : ''}</div>
        <div class="cm-lista-estado">${chip(ESTADOS_OBLIGACION, estadoOb(o))}${o.estado !== 'pagada' ? `<button type="button" class="btn btn-suave btn-chico" data-pagar-ob="${esc(o.id)}">${ico('wallet')}Registrar pago</button><button type="button" class="btn-texto texto-chico" data-editar-ob="${esc(o.id)}">Editar</button>` : ''}</div>
      </li>`).join('')}</ul>` : '<p class="texto-suave">No hay vencimientos cargados.</p>'}
    </div></section>
    <section class="panel"><div class="panel-cabecera"><h2>${ico('bell')}Avisos para Natalia</h2></div><div class="panel-cuerpo" data-avisos></div></section>
  </div>`);
  $('[data-avisos]', el).appendChild(panelHistorial(avisos, { recargar: alCambiar, vacio: 'Todavía no hay avisos administrativos.' }));
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-nueva-ob]')) formObligacion(null, alCambiar);
    const ed = e.target.closest('[data-editar-ob]'); if (ed) formObligacion(lista.find((o) => o.id === ed.dataset.editarOb), alCambiar);
    const pg = e.target.closest('[data-pagar-ob]');
    if (pg) {
      const o = lista.find((x) => x.id === pg.dataset.pagarOb);
      if (!(await confirmar({ titulo: 'Registrar el pago', texto: `${o.concepto} (${dinero(o.importe, o.moneda || 'ARS')}) queda pagado hoy. Se cancelan sus avisos pendientes${o.recurrente === 'mensual' ? ' y se crea el vencimiento del mes siguiente' : ''}.`, aceptar: 'Registrar el pago' }))) return;
      try { const r = await comunicacionesService.registrarPagoObligacion(o.id); avisar('Pago registrado', r.siguiente ? `Próximo vencimiento: ${fechaNumerica(r.siguiente.vencimiento)}.` : ''); alCambiar(); }
      catch (err) { avisar('No se pudo registrar', err.message, 'error'); }
    }
  });
  return el;
}

// ---------- página ----------
export async function render(ctx) {
  // al abrir el centro se evalúan las reglas (en producción lo haría el servidor todos los días)
  let corrida = null;
  try { corrida = await comunicacionesService.ejecutar(); } catch (err) { console.error(err); }
  let tareas = await comunicacionesService.listar();
  let vista = VISTAS.find((x) => x.id === ctx.query.get('vista')) || VISTAS[0];
  const filtros = { tipo: ctx.query.get('tipo') || '', prioridad: ctx.query.get('prioridad') || '', estado: ctx.query.get('estado') || '', viaje: ctx.query.get('viaje') || '' };
  const viajesFuturos = (await import('../services/viajes.js')).viajesService;
  const listaViajes = (await viajesFuturos.listarAdmin()).filter((v) => v.fechaSalida >= hoyISO() && v.estado !== 'finalizado').sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));

  const el = crear(`<div class="cm-pagina">
    ${cabecera({ titulo: 'Comunicaciones', subtitulo: 'Tareas para contactar a los pasajeros por WhatsApp. Nada se envía solo: revisás el mensaje, abrís WhatsApp y confirmás a mano si lo enviaste.', acciones: `<button type="button" class="btn btn-borde" data-simular-motor>${ico('flask-conical')}Simular</button><button type="button" class="btn btn-borde" data-ejecutar>${ico('refresh-cw')}Evaluar reglas</button><button type="button" class="btn btn-marca" data-nueva>${ico('plus')}Nueva comunicación</button>` })}
    <div data-natalia></div>
    <p class="cm-motor texto-chico" aria-live="polite"></p>
    <section class="panel"><div class="vistas" role="group" aria-label="Vistas"></div><div class="resumen-barra" aria-live="polite"></div><div data-tabla></div></section>
    <div data-config></div>
  </div>`);

  const tabla = crearTabla({
    titulo: 'comunicaciones', marcador: 'Buscar por pasajero, destinatario, motivo o salida…', porPagina: 25,
    buscar: (t) => [t.destinatario?.nombre, t.destinatario?.telefono, t.pasajero?.nombre, t.motivo, t.viaje?.nombre, t.tipoTexto, t.reservaId, textoEstado(t).texto].join(' '),
    ordenInicial: null,
    alClic: async (t) => { if (await abrirTarea(t.id)) recargar(); },
    vacio: { titulo: 'No hay comunicaciones en esta vista', texto: 'Cuando una regla detecte una situación, la tarea aparece acá.', icono: 'circle-check' },
    columnas: [
      { clave: 'prioridad', titulo: 'Prioridad', orden: (t) => PRIORIDADES[t.prioridad].orden, html: (t) => `${chip(PRIORIDADES, t.prioridad)}<span class="celda-sub">${esc(fechaNumerica(t.fecha.slice(0, 10)))}</span>` },
      { clave: 'tipo', titulo: 'Comunicación', orden: (t) => t.tipoTexto, html: (t) => `<span class="celda-principal" style="font-weight:600">${esc(t.tipoTexto)}</span><span class="celda-sub">${esc(t.motivo || '')}</span>` },
      { clave: 'destinatario', titulo: 'Para', orden: (t) => t.destinatario?.nombre, html: (t) => `<span class="celda-principal">${esc(t.destinatario?.nombre || '—')}</span><span class="celda-sub ${t.telefonoValido ? '' : 'monto-alerta'}">${t.canal === 'interno' ? 'Aviso interno' : t.telefonoValido ? `${esc(t.destinatario?.vinculo || '')} · ${esc(t.destinatario?.telefono || '')}` : 'Sin teléfono válido'}</span>` },
      { clave: 'viaje', titulo: 'Salida', orden: (t) => t.viaje?.fechaSalida || '9999', html: (t) => (t.viaje ? `<a class="celda-principal" href="#/admin/viajes/${esc(t.viaje.id)}">${esc(t.viaje.nombre)}</a><span class="celda-sub">${esc(fechaNumerica(t.viaje.fechaSalida))}</span>` : '<span class="texto-suave">—</span>') },
      { clave: 'limite', titulo: 'Límite', orden: (t) => t.fechaLimite || '9999', html: (t) => (t.fechaLimite ? `<span class="celda-principal">${esc(fechaNumerica(t.fechaLimite))}</span>` : '<span class="texto-suave">—</span>') },
      { clave: 'estado', titulo: 'Estado', orden: (t) => Object.keys(ESTADOS_TAREA).indexOf(t.estado), html: (t) => chipEstado(t) },
      { clave: 'accion', titulo: '', alinear: 'der', clase: 'celda-fin', html: (t) => `<div class="celda-acciones">${t.estado === 'abierto' ? `<button type="button" class="btn btn-marca btn-chico" data-tarea="${esc(t.id)}">${ico('check')}¿Se envió?</button>` : t.abierta ? `<button type="button" class="btn ${t.canal === 'interno' ? 'btn-suave' : 'btn-whatsapp'} btn-chico" data-tarea="${esc(t.id)}">${ico(t.canal === 'interno' ? 'eye' : 'message-circle')}${t.canal === 'interno' ? 'Ver' : 'Preparar'}</button>` : `<button type="button" class="btn-fila" data-tarea="${esc(t.id)}" aria-label="Ver la comunicación" title="Ver">${ico('chevron-right')}</button>`}</div>` }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  const viajesConTareas = () => [...new Map(tareas.filter((t) => t.viaje).map((t) => [t.viaje.id, t.viaje])).values()].sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));
  const tiposFiltro = () => [...REGLAS.map((r) => [r.id, r.titulo]), ['menores', 'Mensaje al responsable (menores)'], ['manual', 'Comunicaciones manuales']];
  function filtrosHtml() {
    return filtroSelect('tipo', 'Tipo', opciones(tiposFiltro(), filtros.tipo, 'Todos los tipos'))
      + filtroSelect('prioridad', 'Prioridad', opciones(Object.entries(PRIORIDADES).map(([k, p]) => [k, `Prioridad ${p.texto.toLowerCase()}`]), filtros.prioridad, 'Todas las prioridades'))
      + filtroSelect('estado', 'Estado', opciones(Object.entries(ESTADOS_TAREA).map(([k, e]) => [k, e.texto]), filtros.estado, 'Todos los estados'))
      + filtroSelect('viaje', 'Salida', opciones(viajesConTareas().map((v) => [v.id, v.nombre]), filtros.viaje, 'Todas las salidas'));
  }
  const coincide = (t) => (!filtros.tipo || (filtros.tipo === 'manual' ? t.origen === 'manual' : filtros.tipo === 'menores' ? t.tipo === 'menores' : t.regla === filtros.tipo))
    && (!filtros.prioridad || t.prioridad === filtros.prioridad) && (!filtros.estado || t.estado === filtros.estado) && (!filtros.viaje || t.viaje?.id === filtros.viaje);

  function natalia() {
    const caja = $('[data-natalia]', el);
    const avisos = tareas.filter((t) => t.canal === 'interno' && t.abierta);
    caja.innerHTML = avisos.length ? `<section class="cm-natalia" aria-label="Avisos para Natalia">${avisos.map((t) => `<div class="cm-natalia-item p-${esc(t.prioridad)}">${ico('wrench')}<div><strong>${esc(t.motivo)}</strong><span>${esc(t.texto)}</span></div>
      <div class="cm-natalia-acciones">${t.obligacionId ? `<button type="button" class="btn btn-suave btn-chico" data-ir-mant>${ico('wallet')}Registrar pago</button>` : ''}<button type="button" class="btn-texto texto-chico" data-visto="${esc(t.id)}">Marcar como visto</button></div></div>`).join('')}</section>` : '';
  }
  function motor() {
    const u = comunicacionesService.ultimaEjecucion();
    $('.cm-motor', el).innerHTML = u ? `${ico('zap')}Reglas evaluadas ${esc(hora(u.ultimaEjecucion))}${corrida ? `: ${corrida.nuevas.length} ${corrida.nuevas.length === 1 ? 'tarea nueva' : 'tareas nuevas'} y ${corrida.canceladas.length} ${corrida.canceladas.length === 1 ? 'cancelada' : 'canceladas'} por ya no corresponder` : ''}. En producción, el servidor las evalúa solo, todos los días.` : '';
  }
  function aplicar(opc) {
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}${x.panel ? '' : `<b>${tareas.filter(x.filtro).length}</b>`}</button>`).join('');
    const config = $('[data-config]', el);
    config.innerHTML = '';
    tabla.elemento.hidden = Boolean(vista.panel);
    $('.resumen-barra', el).hidden = Boolean(vista.panel);
    if (vista.panel) {
      config.appendChild(vista.id === 'reglas' ? vistaReglas(() => recargar()) : vista.id === 'plantillas' ? vistaPlantillas() : vistaMantenimiento(tareas, () => recargar({ correr: false })));
    } else {
      ponerFiltros(tabla, filtrosHtml());
      const lista = tareas.filter((t) => vista.filtro(t) && coincide(t));
      tabla.establecer(lista, opc);
      const abiertas = tareas.filter((t) => t.abierta && t.canal !== 'interno');
      $('.resumen-barra', el).innerHTML = `<div><span>En esta vista</span><strong>${lista.length}</strong></div><div><span>Para hacer</span><strong>${abiertas.length}</strong></div><div><span>Prioridad alta</span><strong>${abiertas.filter((t) => t.prioridad === 'alta').length}</strong></div><div><span>WhatsApp abierto sin confirmar</span><strong>${tareas.filter((t) => t.estado === 'abierto').length}</strong></div>`;
    }
    natalia(); motor();
    actualizarQuery({ vista: vista.id, ...filtros });
  }
  async function recargar({ correr = false } = {}) {
    if (correr) corrida = await comunicacionesService.ejecutar();
    tareas = await comunicacionesService.listar(); aplicar({ conservarPagina: true });
  }

  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vista]');
    if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); return; }
    const t = e.target.closest('[data-tarea]');
    if (t && !e.target.closest('[data-config]')) { if (await abrirTarea(t.dataset.tarea)) recargar(); return; }
    const vi = e.target.closest('[data-visto]');
    if (vi) { await comunicacionesService.confirmar(vi.dataset.visto); avisar('Aviso marcado como visto'); recargar(); return; }
    if (e.target.closest('[data-ir-mant]')) { vista = VISTAS.find((x) => x.id === 'mantenimiento'); aplicar(); return; }
    if (e.target.closest('[data-simular-motor]')) { abrirSimulacion(); return; }
    if (e.target.closest('[data-ejecutar]')) { await recargar({ correr: true }); avisar('Reglas evaluadas', `${corrida.nuevas.length} ${corrida.nuevas.length === 1 ? 'tarea nueva' : 'tareas nuevas'}, ${corrida.canceladas.length} ${corrida.canceladas.length === 1 ? 'cancelada' : 'canceladas'}.`, 'info'); return; }
    if (e.target.closest('[data-nueva]')) { if (await abrirNueva(listaViajes, filtros.viaje)) { vista = VISTAS[0]; recargar(); } }
  });
  el.addEventListener('change', (e) => { const s = e.target.closest('[data-filtro]'); if (s) { filtros[s.dataset.filtro] = s.value; aplicar(); } });
  aplicar();
  if (ctx.query.get('nueva')) setTimeout(async () => { if (await abrirNueva(listaViajes, ctx.query.get('viaje') || '')) recargar(); }, 0);
  // acceso directo a una tarea (por ejemplo, desde el RoadMap de la presentación)
  else if (ctx.query.get('tarea') && tareas.some((t) => t.id === ctx.query.get('tarea'))) setTimeout(async () => { if (await abrirTarea(ctx.query.get('tarea'))) recargar(); }, 0);
  return el;
}
