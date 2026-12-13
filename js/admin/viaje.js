// Ficha de un viaje: estado, ocupación, cobranza del grupo, pasajeros, itinerario y documentación.

import { imagen } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { dinero, fechaNumerica, fechasViaje, duracionViaje, esTraslado, esMenores, hoyISO, diasHasta } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { avisar, confirmar } from '../components/ui.js';
import { viajesService, ESTADOS_VIAJE, MODALIDADES, ENTRADA, modalidadDe, diasLimitePago } from '../services/viajes.js';
import { cuentasService, RESERVA_ACTIVA } from '../services/cuentas.js';
import { documentosService, ESTADOS_DOC } from '../services/documentos.js';
import { contenidoService } from '../services/contenido.js';
import { ESTADOS_RESERVA } from '../services/reservas.js';
import { menoresService } from '../services/menores.js';
import { cabecera, chip } from './comun.js';
import { panelSalidaMenores } from './inscripciones.js';
import { panelHistorial } from './comunicaciones.js';
import { comunicacionesService } from '../services/comunicaciones.js';
import { configMenores, textoEdades, ACOMPANAMIENTO } from '../services/inscripciones.js';

export async function render(ctx) {
  const v = await viajesService.porId(ctx.params.id);
  if (!v) return crear(`<div class="vacio"><div class="vacio-ico">${ico('plane')}</div><h3>No encontramos ese viaje</h3><p>Puede que se haya borrado o que la dirección esté mal.</p><a class="btn btn-marca" href="#/admin/viajes">Volver a Viajes</a></div>`);
  const hoy = hoyISO();
  const [inscriptos, resumenes, docs, categorias, menores] = await Promise.all([viajesService.inscriptos(v.id), cuentasService.resumenes(), documentosService.listar({ todos: true }), contenidoService.categorias(), menoresService.deViaje(v.id)]);
  const menoresPend = menores.filter((m) => !m.completo).length;
  const comunicaciones = await comunicacionesService.deViaje(v.id);
  const comAbiertas = comunicaciones.filter((c) => c.abierta).length;
  const activos = inscriptos.filter((r) => RESERVA_ACTIVA.includes(r.estado));
  const cuentas = activos.map((r) => resumenes.get(r.id)).filter(Boolean);
  const suma = (k) => cuentas.reduce((a, c) => a + c[k], 0);
  const docsViaje = docs.filter((d) => d.viaje?.id === v.id && RESERVA_ACTIVA.includes(d.reservaEstado));
  const verificados = docsViaje.filter((d) => d.estado === 'verificada').length;
  const estado = v.estado === 'publicado' && v.disponibilidad.libres === 0 ? 'completo' : v.estado;
  const salio = v.fechaSalida < hoy;
  const nombreCat = (id) => categorias.find((c) => c.id === id)?.nombre || id;
  const evento = esTraslado(v);
  const salidaMenores = esMenores(v);
  const cfgMenores = salidaMenores ? configMenores(v) : null;
  const mod = MODALIDADES[modalidadDe(v)];
  // Detalle de la salida: logística del traslado (eventos) o itinerario por día (viajes)
  const detalle = evento
    ? `<section class="panel"><div class="panel-cabecera"><h2>${ico(salidaMenores ? 'baby' : 'ticket')}El traslado</h2></div><div class="panel-cuerpo">
        <dl class="datos">
          <div><dt>${salidaMenores ? 'Actividad' : 'Evento'}</dt><dd class="normal">${esc(v.evento?.nombre || '—')}</dd></div>
          ${salidaMenores ? `<div><dt>Para quién</dt><dd class="normal">Chicos y chicas · ${esc(textoEdades(cfgMenores).toLowerCase())}</dd></div><div><dt>Cómo viajan</dt><dd class="normal">${esc(ACOMPANAMIENTO[cfgMenores.acompanamiento].texto)}</dd></div>` : ''}
          <div><dt>Lugar</dt><dd class="normal">${esc(v.evento?.lugar || '—')}${v.evento?.hora ? ` · ${esc(v.evento.hora)} h` : ''}</dd></div>
          <div><dt>Entrada</dt><dd class="normal">${esc(ENTRADA[v.entrada] || '—')}</dd></div>
          <div><dt>Pago completo</dt><dd class="normal">${diasLimitePago(v)} días antes de la salida</dd></div>
        </dl>
        <h3 class="sub-panel">${ico('map-pin')}Puntos de encuentro (${fechaNumerica(v.fechaSalida)})</h3>
        <ol class="puntos-adm">${(v.puntosEncuentro || []).map((p) => `<li><b>${esc(p.hora)}</b><span>${esc(p.lugar)}</span></li>`).join('') || '<li class="texto-suave">Sin puntos de encuentro.</li>'}</ol>
        <h3 class="sub-panel">${ico('rotate-ccw')}Regreso (${fechaNumerica(v.fechaRegreso)})</h3>
        <p class="texto-chico" style="margin:0">${v.regreso?.salida ? `Sale ${salidaMenores ? 'de la actividad' : 'del evento'} a las ${esc(v.regreso.salida)} h · ` : ''}llegada estimada ${esc(v.regreso?.llegada || '—')} h${v.regreso?.lugar ? ` a ${esc(v.regreso.lugar)}` : ''}.</p>
        ${v.cronograma?.length ? `<h3 class="sub-panel">${ico('clock')}Cronograma</h3><ol class="itinerario-adm">${v.cronograma.map((c) => `<li><b>${esc(c.hora)}</b><div><strong>${esc(c.titulo)}</strong>${c.descripcion ? `<span>${esc(c.descripcion)}</span>` : ''}</div></li>`).join('')}</ol>` : ''}
      </div></section>`
    : `<section class="panel"><div class="panel-cabecera"><h2>${ico('route')}Itinerario</h2></div><div class="panel-cuerpo">
          ${v.itinerario?.length ? `<ol class="itinerario-adm">${v.itinerario.map((d) => `<li><b>Día ${d.dia}</b><div><strong>${esc(d.titulo)}</strong><span>${esc(d.descripcion)}</span></div></li>`).join('')}</ol>` : '<p class="texto-suave">Sin itinerario cargado.</p>'}
        </div></section>`;

  const botones = [];
  if (['borrador', 'suspendido'].includes(v.estado) && !salio) botones.push(`<button type="button" class="btn btn-marca" data-estado="publicado">${ico('globe')}${v.estado === 'suspendido' ? 'Reanudar publicación' : 'Publicar'}</button>`);
  if (v.estado === 'publicado') botones.push(`<button type="button" class="btn btn-borde" data-inscripciones="${v.inscripcionesAbiertas === false ? '1' : '0'}">${ico(v.inscripcionesAbiertas === false ? 'check' : 'lock')}${v.inscripcionesAbiertas === false ? 'Abrir inscripciones' : 'Cerrar inscripciones'}</button>`);
  if (v.estado === 'publicado' && !salio) botones.push(`<button type="button" class="btn btn-borde" data-estado="suspendido">${ico('minus')}Suspender</button>`);
  if (['publicado', 'suspendido'].includes(v.estado) && !salio) botones.push(`<button type="button" class="btn btn-borde" data-estado="borrador">${ico('pencil')}Pasar a borrador</button>`);
  if (salio && v.estado !== 'finalizado') botones.push(`<button type="button" class="btn btn-borde" data-estado="finalizado">${ico('circle-check')}Marcar finalizado</button>`);

  const el = crear(`<div>
    ${cabecera({ titulo: v.nombre, migas: [{ texto: 'Viajes y traslados', enlace: '#/admin/viajes' }, { texto: v.nombre }], acciones: `${activos.length && v.estado !== 'borrador' ? `<a class="btn btn-borde" href="#/admin/viajes/${esc(v.id)}/embarque">${ico('clipboard-check')}Control de embarque</a>` : ''}${!salio && v.estado !== 'borrador' ? `<a class="btn btn-borde" href="#/admin/reservas?nueva=1&viaje=${esc(v.id)}">${ico('plus')}Nueva reserva</a>` : ''}<a class="btn btn-marca" href="#/admin/viajes/${esc(v.id)}/editar">${ico('pencil')}Editar</a>` })}
    <section class="panel">
      <div class="ficha-cabeza">
        <div class="ficha-titulo"><img src="${imagen(v.imagen, true)}" alt="">
          <div><h2>${evento ? `${esc(v.evento?.lugar || v.destino)}, ${esc(v.destino)}` : `${esc(v.destino)}, ${esc(v.provincia || v.pais)}`}</h2><p>${esc(fechasViaje(v))} · ${esc(duracionViaje(v))} · ${salio ? 'ya salió' : `sale en ${diasHasta(v.fechaSalida)} días`}</p>
            <div class="ficha-etiquetas"><span class="chip ${mod.clase}">${ico(mod.icono)}${esc(mod.corto)}</span>${chip(ESTADOS_VIAJE, estado)}${v.inscripcionesAbiertas === false ? `<span class="chip chip-gris">${ico('lock')}Inscripciones cerradas</span>` : ''}${v.destacado ? `<span class="chip">${ico('star')}Destacado</span>` : ''}${v.promocion ? `<span class="chip chip-coral">${ico('badge-percent')}${v.promocion.descuento} % hasta el ${fechaNumerica(v.promocion.fin)}</span>` : ''}<span class="chip chip-gris">${v.moneda === 'USD' ? 'En dólares' : 'En pesos'}</span></div></div></div>
        <div class="adm-acciones">${botones.join('')}</div>
      </div>
      <div class="cifras-ficha">
        <div><span>Ocupación</span><strong>${v.disponibilidad.ocupados} de ${v.cupos}</strong><div class="mini-ocupacion ocupacion ${v.disponibilidad.porcentaje >= 85 ? 'casi-lleno' : ''}" style="margin-top:.35rem"><div class="ocupacion-barra"><span style="width:${v.disponibilidad.porcentaje}%"></span></div></div></div>
        <div><span>Precio por pasajero</span><strong>${dinero(v.precio, v.moneda)}</strong>${v.promocion ? `<small class="texto-suave texto-chico" style="display:block">Con promoción: ${dinero(v.promocion.precioFinal, v.moneda)}</small>` : ''}</div>
        <div><span>Cobrado / saldo</span><strong>${dinero(suma('pagado'), v.moneda)}</strong><small class="texto-suave texto-chico" style="display:block">Saldo ${dinero(suma('saldo'), v.moneda)}${suma('vencido') ? ` · <span class="monto-alerta">vencido ${dinero(suma('vencido'), v.moneda)}</span>` : ''}</small></div>
        <div><span>Documentación</span><strong>${verificados} de ${docsViaje.length}</strong><small class="texto-suave texto-chico" style="display:block">verificados</small></div>
      </div>
    </section>
    <div class="pestanas" role="tablist">
      <button type="button" role="tab" aria-selected="true" data-pestana="pasajeros">${ico('users')}Pasajeros <b>${inscriptos.length}</b></button>
      <button type="button" role="tab" aria-selected="false" data-pestana="detalle">${ico(evento ? 'map-pin' : 'route')}${evento ? 'Traslado y servicios' : 'Itinerario y servicios'}</button>
      <button type="button" role="tab" aria-selected="false" data-pestana="docs">${ico('file-text')}Documentación <b>${docsViaje.length}</b></button>
      ${menores.length || salidaMenores ? `<button type="button" role="tab" aria-selected="false" data-pestana="menores">${ico('baby')}Menores <b class="${menoresPend ? 'b-alerta' : ''}">${menores.length}</b></button>` : ''}
      <button type="button" role="tab" aria-selected="false" data-pestana="comunicaciones">${ico('send')}Comunicaciones <b class="${comAbiertas ? 'b-alerta' : ''}">${comunicaciones.length}</b></button>
    </div>
    <section class="panel" data-panel="pasajeros"></section>
    <div data-panel="detalle" hidden>
      <div class="adm-grilla">
        ${detalle}
        <div class="adm-columna">
          <section class="panel"><div class="panel-cabecera"><h2>${ico('info')}Datos</h2></div><div class="panel-cuerpo"><dl class="datos">
            <div><dt>Modalidad</dt><dd>${esc(mod.texto)}</dd></div>
            <div><dt>Categorías</dt><dd>${esc(v.categorias.map(nombreCat).join(', '))}</dd></div>
            <div><dt>Transporte</dt><dd class="normal">${esc(v.transporte || '—')}</dd></div>
            ${evento ? '' : `<div><dt>Alojamiento</dt><dd class="normal">${esc(v.alojamiento || '—')}</dd></div>`}
            <div><dt>Dirección en el sitio</dt><dd class="normal">${['publicado'].includes(v.estado) ? `<a href="#/sitio/viajes/${esc(v.slug)}">/sitio/viajes/${esc(v.slug)}</a>` : `<span class="texto-suave">No visible (${esc(ESTADOS_VIAJE[v.estado]?.texto || v.estado)})</span>`}</dd></div>
            ${v.observaciones ? `<div style="grid-column:1/-1"><dt>Observaciones internas</dt><dd class="normal">${esc(v.observaciones)}</dd></div>` : ''}
          </dl></div></section>
          <section class="panel"><div class="panel-cabecera"><h2>${ico('check')}Incluye</h2></div><div class="panel-cuerpo"><ul class="lista-simple">${(v.incluye || []).map((x) => `<li>${ico('check')}${esc(x)}</li>`).join('') || '<li class="texto-suave">—</li>'}</ul>
            ${v.noIncluye?.length ? `<h3 style="font-size:.95rem;margin:1rem 0 .3rem">No incluye</h3><ul class="lista-simple no">${v.noIncluye.map((x) => `<li>${ico('x')}${esc(x)}</li>`).join('')}</ul>` : ''}</div></section>
          ${v.condiciones ? `<section class="panel"><div class="panel-cabecera"><h2>${ico('file-text')}Condiciones</h2></div><div class="panel-cuerpo"><p class="texto-chico" style="margin:0">${esc(v.condiciones)}</p></div></section>` : ''}
        </div>
      </div>
    </div>
    <section class="panel" data-panel="docs" hidden></section>
    <section class="panel" data-panel="comunicaciones" hidden><div class="panel-cabecera"><h2>${ico('send')}Comunicaciones de la salida</h2><a href="#/admin/comunicaciones?nueva=1&viaje=${esc(v.id)}">Nueva comunicación al grupo</a></div><div class="panel-cuerpo" data-com-viaje></div></section>
    ${salidaMenores ? '<div data-panel="menores" hidden></div>' : menores.length ? `<section class="panel" data-panel="menores" hidden>
      <div class="panel-cabecera"><h2>${ico('baby')}Menores en esta salida</h2><a href="#/admin/viajes/${esc(v.id)}/embarque">Control de embarque</a></div>
      <ul class="menores-lista">${menores.map((m) => `<li class="${m.completo ? 'ok' : m.critico ? 'critico' : 'falta'}">
        <div><a class="celda-principal" href="#/admin/reservas/${esc(m.reserva.id)}">${esc(m.pasajero?.nombre)} ${esc(m.pasajero?.apellido)}</a>
          <span>${m.edad} años · ${m.responsable ? `viaja con ${esc(m.responsable.nombre)}${m.responsable.representante ? ' (representante)' : ''}` : 'sin acompañante'}${m.representantes?.[0] ? ` · ${esc(m.representantes[0].vinculo || 'Representante')}: ${esc(m.representantes[0].nombre)}` : ''}</span>
          ${m.completo ? '' : `<span class="menores-falta">${ico('triangle-alert')}${esc(m.faltan.map((q) => q.texto).join(' · '))}</span>`}</div>
        <span class="chip ${m.completo ? 'chip-mar' : m.critico ? 'chip-coral' : 'chip-sol'}">${m.completo ? 'Puede viajar' : m.critico ? 'No puede viajar' : 'Pendiente'}</span>
      </li>`).join('')}</ul>
    </section>` : ''}
  </div>`);

  const tPas = crearTabla({
    titulo: 'reservas', marcador: 'Buscar pasajero…', porPagina: 25,
    buscar: (r) => [r.pasajero?.nombre, r.pasajero?.apellido, r.pasajero?.dni, r.id, ESTADOS_RESERVA[r.estado]?.texto].join(' '),
    ordenInicial: { clave: 'pasajero', dir: 'asc' },
    alClic: (r) => ctx.navegar(`/admin/reservas/${r.id}`),
    vacio: { titulo: 'Todavía no hay reservas', texto: 'Las reservas de este viaje aparecen acá.', icono: 'users' },
    columnas: [
      { clave: 'pasajero', titulo: 'Pasajero', orden: (r) => `${r.pasajero?.apellido} ${r.pasajero?.nombre}`, html: (r) => `<a class="celda-principal" href="#/admin/pasajeros/${esc(r.pasajeroId)}">${esc(r.pasajero ? `${r.pasajero.apellido}, ${r.pasajero.nombre}` : '—')}</a><span class="celda-sub">DNI ${esc(r.pasajero?.dni || '—')} · ${esc(r.pasajero?.telefono || '')}</span>` },
      { clave: 'reserva', titulo: 'Reserva', orden: (r) => r.estado, html: (r) => `${chip(ESTADOS_RESERVA, r.estado)}<span class="celda-sub">${esc(r.id)} · ${fechaNumerica(r.fecha)}</span>` },
      { clave: 'saldo', titulo: 'Saldo', alinear: 'der', orden: (r) => resumenes.get(r.id)?.saldo ?? -1, html: (r) => { const c = resumenes.get(r.id); if (!c || !RESERVA_ACTIVA.includes(r.estado)) return '<span class="texto-suave">—</span>'; return `<span class="monto celda-principal">${dinero(c.saldo, c.moneda)}</span><span class="celda-sub">${c.vencido ? `<span class="monto-alerta">Vencido ${dinero(c.vencido, c.moneda)}</span>` : c.saldo ? 'Al día' : 'Pagado'}</span>`; } },
      { clave: 'doc', titulo: 'Documentación', orden: (r) => docsViaje.find((d) => d.reservaId === r.id)?.estado || '', html: (r) => { const d = docsViaje.find((x) => x.reservaId === r.id); return d ? `${chip(ESTADOS_DOC, d.estado)}<span class="celda-sub">${esc(d.tipo)}${d.alerta === 'vencida' ? ' · fuera de término' : d.alerta === 'proxima' ? ` · vence en ${d.dias} días` : ''}</span>` : '<span class="texto-suave">—</span>'; } },
      { clave: 'ir', titulo: '', alinear: 'der', clase: 'celda-fin', html: (r) => `<div class="celda-acciones"><a class="btn-fila" href="#/admin/reservas/${esc(r.id)}" aria-label="Ver la reserva ${esc(r.id)}" title="Ver reserva">${ico('chevron-right')}</a></div>` }
    ]
  });
  $('[data-panel="pasajeros"]', el).appendChild(tPas.elemento);
  tPas.establecer(inscriptos);

  const tDocs = crearTabla({
    titulo: 'documentos', porPagina: 25, marcador: 'Buscar…',
    buscar: (d) => [d.pasajero?.nombre, d.tipo, ESTADOS_DOC[d.estado]?.texto].join(' '),
    ordenInicial: { clave: 'limite', dir: 'asc' },
    vacio: { titulo: 'Sin documentación pedida', texto: 'Se crea al pre-reservar o confirmar una reserva.', icono: 'file-text' },
    columnas: [
      { clave: 'pasajero', titulo: 'Pasajero', orden: (d) => d.pasajero?.nombre, html: (d) => `<a class="celda-principal" href="#/admin/pasajeros/${esc(d.pasajeroId)}">${esc(d.pasajero?.nombre || '—')}</a><span class="celda-sub">${esc(d.tipo)}</span>` },
      { clave: 'estado', titulo: 'Estado', orden: (d) => d.estado, html: (d) => chip(ESTADOS_DOC, d.estado) },
      { clave: 'limite', titulo: 'Fecha límite', orden: (d) => d.fechaLimite, html: (d) => `<span class="celda-principal">${d.fechaLimite ? fechaNumerica(d.fechaLimite) : '—'}</span>${d.alerta ? `<span class="celda-sub ${d.alerta === 'vencida' ? 'monto-alerta' : ''}">${d.alerta === 'vencida' ? 'Fuera de término' : `Faltan ${d.dias} días`}</span>` : ''}` },
      { clave: 'ir', titulo: '', alinear: 'der', clase: 'celda-fin', html: (d) => `<div class="celda-acciones"><a class="btn-fila" href="#/admin/documentacion?buscar=${encodeURIComponent(d.pasajero?.nombre || '')}" title="Gestionar" aria-label="Gestionar la documentación">${ico('chevron-right')}</a></div>` }
    ]
  });
  $('[data-panel="docs"]', el).appendChild(tDocs.elemento);
  tDocs.establecer(docsViaje);
  $('[data-com-viaje]', el).appendChild(panelHistorial(comunicaciones, { recargar: () => ctx.navegar(`/admin/viajes/${v.id}?pestana=comunicaciones`, { reemplazar: true }), vacio: 'Todavía no hay comunicaciones de esta salida.', conPasajero: true }));

  // salidas para menores: requisitos, inscripciones y habilitación (se recarga en la misma pestaña)
  const recargarMenores = () => ctx.navegar(`/admin/viajes/${v.id}?pestana=menores`, { reemplazar: true });
  if (salidaMenores) $('[data-panel="menores"]', el).appendChild(await panelSalidaMenores(v, ctx, recargarMenores));
  const elegirPestana = (nombre) => { const tab = $(`[data-pestana="${nombre}"]`, el); if (!tab) return; $$('[data-pestana]', el).forEach((b) => b.setAttribute('aria-selected', String(b === tab))); $$('[data-panel]', el).forEach((p) => (p.hidden = p.dataset.panel !== nombre)); };
  if (ctx.query?.get('pestana')) elegirPestana(ctx.query.get('pestana'));

  el.addEventListener('click', async (e) => {
    const tab = e.target.closest('[data-pestana]');
    if (tab) { elegirPestana(tab.dataset.pestana); return; }
    const be = e.target.closest('[data-estado]');
    if (be) {
      const nuevo = be.dataset.estado;
      const textos = { publicado: ['Publicar el viaje', 'El viaje se va a ver en el sitio y se podrán tomar reservas.', 'Publicar'], suspendido: ['Suspender el viaje', 'Deja de verse en el sitio y no admite reservas nuevas. Las reservas actuales no cambian.', 'Suspender'], borrador: ['Pasar a borrador', 'Deja de verse en el sitio. Las reservas actuales no cambian.', 'Pasar a borrador'], finalizado: ['Marcar como finalizado', 'El viaje pasa a «Anteriores». Las cuentas siguen disponibles.', 'Finalizar'] };
      const [titulo, texto, aceptar] = textos[nuevo];
      if (!(await confirmar({ titulo, texto, aceptar, peligro: nuevo === 'suspendido' }))) return;
      try { await viajesService.cambiarEstado(v.id, nuevo); avisar('Viaje actualizado', `${v.nombre}: ${ESTADOS_VIAJE[nuevo].texto}.`); ctx.navegar(`/admin/viajes/${v.id}`, { reemplazar: true }); }
      catch (err) { avisar('No se pudo cambiar el estado', err.message, 'error'); }
    }
    const bi = e.target.closest('[data-inscripciones]');
    if (bi) {
      const abrir = bi.dataset.inscripciones === '1';
      if (!abrir && !(await confirmar({ titulo: 'Cerrar inscripciones', texto: 'El viaje sigue visible en el sitio, pero no se pueden tomar lugares nuevos.', aceptar: 'Cerrar inscripciones' }))) return;
      await viajesService.inscripciones(v.id, abrir);
      avisar(abrir ? 'Inscripciones abiertas' : 'Inscripciones cerradas', v.nombre);
      ctx.navegar(`/admin/viajes/${v.id}`, { reemplazar: true });
    }
  });
  return el;
}

