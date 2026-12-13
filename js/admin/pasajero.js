// Ficha del pasajero: datos, contacto de emergencia, viajes, cuenta corriente y documentación.

import { crear, esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, fechaMedia } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { pasajerosService, ESTADOS_PASAJERO } from '../services/pasajeros.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { documentosService, ESTADOS_DOC } from '../services/documentos.js';
import { porMoneda, RESERVA_ACTIVA } from '../services/cuentas.js';
import { db } from '../services/db.js';
import { menoresService, reglasMenores } from '../services/menores.js';
import { cabecera, chip, montos } from './comun.js';
import { abrirFormPasajero } from './pasajero-form.js';
import { panelHistorial } from './comunicaciones.js';
import { comunicacionesService } from '../services/comunicaciones.js';

const edad = (iso) => { if (!iso) return null; const h = new Date(), n = new Date(iso + 'T12:00:00'); let a = h.getFullYear() - n.getFullYear(); if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--; return a; };

export async function render(ctx) {
  const p = await pasajerosService.porId(ctx.params.id);
  if (!p) return crear(`<div class="vacio"><div class="vacio-ico">${ico('user')}</div><h3>No encontramos ese pasajero</h3><a class="btn btn-marca" href="#/admin/pasajeros">Volver a Pasajeros</a></div>`);
  const [todas, docs] = await Promise.all([reservasService.listar(), documentosService.dePasajero(p.id)]);
  const reservas = todas.filter((r) => r.pasajeroId === p.id);
  const activas = reservas.filter((r) => RESERVA_ACTIVA.includes(r.estado) && r.cuenta);
  const cuentas = activas.map((r) => r.cuenta);
  const viajes = new Map(reservas.map((r) => [r.viajeId, r.viaje]));
  const em = p.contactoEmergencia || {};
  const anios = edad(p.fechaNacimiento);
  const menor = anios !== null && anios < reglasMenores().edadMayoria;
  const reps = p.representantes || [];
  const autorizaciones = await menoresService.autorizacionesDe(p.id);
  // si es representante de algún menor, se muestra a quién representa
  const representa = db.filtrar('pasajeros', (x) => (x.representantes || []).some((r) => r.pasajeroId === p.id));

  const el = crear(`<div>
    ${cabecera({ titulo: `${p.nombre} ${p.apellido}`, migas: [{ texto: 'Pasajeros', enlace: '#/admin/pasajeros' }, { texto: `${p.nombre} ${p.apellido}` }], acciones: `<button type="button" class="btn btn-borde" data-editar>${ico('pencil')}Editar datos</button><a class="btn btn-marca" href="#/admin/reservas?nueva=1&pasajero=${esc(p.id)}">${ico('plus')}Nueva reserva</a>` })}
    <section class="panel">
      <div class="ficha-cabeza">
        <div class="ficha-titulo"><span class="adm-avatar">${esc(p.nombre.charAt(0))}${esc(p.apellido.charAt(0))}</span>
          <div><h2>${esc(p.apellido)}, ${esc(p.nombre)}</h2><p>${p.dni ? `DNI ${esc(p.dni)}` : 'Sin DNI cargado'}${anios !== null ? ` · ${anios} años` : ''} · Alta ${p.fechaAlta ? fechaNumerica(p.fechaAlta) : '—'}</p>
            <div class="ficha-etiquetas">${chip(ESTADOS_PASAJERO, p.estado)}${menor ? `<span class="chip chip-sol">${ico('baby')}Menor de edad</span>` : ''}${docs.some((d) => d.alerta) ? `<span class="chip chip-arena">${ico('file-text')}Documentación pendiente</span>` : ''}${cuentas.some((c) => c.vencido) ? `<span class="chip chip-coral">${ico('triangle-alert')}Cuotas vencidas</span>` : ''}</div></div></div>
      </div>
      <div class="cifras-ficha">
        <div><span>Viajes</span><strong>${activas.length} activos</strong><small class="texto-suave texto-chico" style="display:block">${reservas.length} reservas en total</small></div>
        <div><span>Pagado</span><strong>${montos(porMoneda(cuentas, 'pagado'), { vacio: '—' })}</strong></div>
        <div><span>Saldo</span><strong>${montos(porMoneda(cuentas, 'saldo'), { vacio: 'Sin saldo' })}</strong></div>
        <div><span>Vencido</span><strong>${montos(porMoneda(cuentas, 'vencido'), { vacio: 'Nada vencido', clase: 'monto-alerta' })}</strong></div>
      </div>
    </section>
    <div class="adm-grilla" style="margin-top:1.25rem">
      <div class="adm-columna">
        <section class="panel"><div class="panel-cabecera"><h2>${ico('ticket')}Viajes y reservas</h2></div><div data-reservas></div></section>
        <section class="panel"><div class="panel-cabecera"><h2>${ico('file-text')}Documentación</h2><a href="#/admin/documentacion?buscar=${encodeURIComponent(`${p.nombre} ${p.apellido}`)}">Gestionar</a></div>
          <div class="panel-cuerpo sin-pad">${docs.length ? `<ul class="lista-corta">${docs.map((d) => `<li><span class="dia">${ico('file-text')}</span><div style="flex:1"><strong>${esc(d.tipo)} · ${esc(viajes.get(reservas.find((r) => r.id === d.reservaId)?.viajeId)?.nombre || '')}</strong><span>Límite ${d.fechaLimite ? fechaNumerica(d.fechaLimite) : '—'}${d.observaciones ? ` · ${esc(d.observaciones)}` : ''}</span></div>${chip(ESTADOS_DOC, d.estado)}</li>`).join('')}</ul>` : '<div class="vacio"><p>Sin documentación pedida.</p></div>'}</div>
          <p class="panel-nota">${ico('shield-check')}Se registran solo el estado y las fechas: la demostración no guarda archivos ni números de documentos.</p></section>
        <section class="panel"><div class="panel-cabecera"><h2>${ico('send')}Comunicaciones</h2><a href="#/admin/comunicaciones?nueva=1">Nueva</a></div><div class="panel-cuerpo" data-comunicaciones></div></section>
      </div>
      <div class="adm-columna">
        <section class="panel"><div class="panel-cabecera"><h2>${ico('user')}Datos de contacto</h2></div><div class="panel-cuerpo"><dl class="datos">
          <div><dt>Teléfono</dt><dd>${esc(p.telefono || '—')}</dd></div>
          <div><dt>Correo</dt><dd>${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '—'}</dd></div>
          <div><dt>Nacimiento</dt><dd class="normal">${p.fechaNacimiento ? fechaMedia(p.fechaNacimiento) : '—'}</dd></div>
          <div><dt>Domicilio</dt><dd class="normal">${esc([p.domicilio, p.localidad, p.provincia].filter(Boolean).join(', ') || '—')}</dd></div>
        </dl></div></section>
        ${menor || reps.length ? `<section class="panel" data-representantes><div class="panel-cabecera"><h2>${ico('users')}Representantes</h2><button type="button" class="btn-texto" data-editar>Editar</button></div><div class="panel-cuerpo">
          ${reps.length ? `<ul class="lista-representantes">${reps.map((r) => `<li><strong>${r.pasajeroId ? `<a href="#/admin/pasajeros/${esc(r.pasajeroId)}">${esc(r.nombre)}</a>` : esc(r.nombre)}</strong><span>${esc(r.vinculo || 'Representante')}${r.dni ? ` · DNI ${esc(r.dni)}` : ''}</span><span>${r.telefono ? `${ico('phone')}${esc(r.telefono)}` : `<b class="monto-alerta">Sin teléfono</b>`}${r.email ? ` · ${esc(r.email)}` : ''}</span></li>`).join('')}</ul>`
            : `<p class="aviso-panel alerta">${ico('triangle-alert')}Es menor de edad y no tiene representantes cargados: no puede viajar hasta que se carguen.</p>`}
        </div></section>` : ''}
        ${menor || autorizaciones.length ? `<section class="panel"><div class="panel-cabecera"><h2>${ico('shield-check')}Autorizaciones de viaje</h2></div><div class="panel-cuerpo sin-pad">
          ${autorizaciones.length ? `<ul class="lista-corta">${autorizaciones.map((a) => `<li><span class="dia">${ico('shield-check')}</span><div style="flex:1"><strong>${esc(a.alcanceTexto)}</strong><span>${a.otorgadaPor ? `Firma ${esc(a.otorgadaPor)}` : 'Sin firmante registrado'}${a.fechaLimite ? ` · límite ${fechaNumerica(a.fechaLimite)}` : ''}${a.observaciones ? ` · ${esc(a.observaciones)}` : ''}</span></div>${chip(ESTADOS_DOC, a.estado)}</li>`).join('')}</ul>` : '<div class="vacio" style="padding:1.25rem"><p>Se piden al reservar una salida.</p></div>'}
        </div></section>` : ''}
        ${representa.length ? `<section class="panel"><div class="panel-cabecera"><h2>${ico('users')}Representa a</h2></div><div class="panel-cuerpo"><ul class="lista-representantes">${representa.map((x) => `<li><strong><a href="#/admin/pasajeros/${esc(x.id)}">${esc(x.nombre)} ${esc(x.apellido)}</a></strong><span>${esc((x.representantes || []).find((r) => r.pasajeroId === p.id)?.vinculo || '')}${x.fechaNacimiento ? ` · ${edad(x.fechaNacimiento)} años` : ''}</span></li>`).join('')}</ul></div></section>` : ''}
        <section class="panel"><div class="panel-cabecera"><h2>${ico('headset')}Contacto de emergencia</h2></div><div class="panel-cuerpo">
          ${em.nombre ? `<dl class="datos"><div><dt>Nombre</dt><dd>${esc(em.nombre)}</dd></div><div><dt>Teléfono</dt><dd>${esc(em.telefono || '—')}</dd></div><div><dt>Vínculo</dt><dd class="normal">${esc(em.vinculo || '—')}</dd></div></dl>` : `<p class="texto-suave" style="margin:0">${ico('triangle-alert')} Sin contacto de emergencia. Pedilo antes del viaje.</p>`}
        </div></section>
        <section class="panel"><div class="panel-cabecera"><h2>${ico('clipboard-list')}Observaciones</h2></div><div class="panel-cuerpo"><p style="margin:0" class="${p.observaciones ? '' : 'texto-suave'}">${esc(p.observaciones || 'Sin observaciones.')}</p></div></section>
      </div>
    </div>
  </div>`);

  const tabla = crearTabla({
    titulo: 'reservas', porPagina: 10,
    ordenInicial: { clave: 'salida', dir: 'desc' },
    alClic: (r) => ctx.navegar(`/admin/reservas/${r.id}`),
    vacio: { titulo: 'Sin reservas', texto: 'Todavía no se anotó en ningún viaje.', icono: 'ticket' },
    columnas: [
      { clave: 'salida', titulo: 'Viaje', orden: (r) => r.viaje?.fechaSalida, html: (r) => `<a class="celda-principal" href="#/admin/reservas/${esc(r.id)}">${esc(r.viaje?.nombre || '—')}</a><span class="celda-sub">Sale ${r.viaje ? fechaNumerica(r.viaje.fechaSalida) : '—'} · ${esc(r.id)}</span>` },
      { clave: 'estado', titulo: 'Estado', orden: (r) => r.estado, html: (r) => chip(ESTADOS_RESERVA, r.estado) },
      { clave: 'saldo', titulo: 'Saldo', alinear: 'der', orden: (r) => r.cuenta?.saldo ?? -1, html: (r) => (r.cuenta && RESERVA_ACTIVA.includes(r.estado) ? `<span class="monto celda-principal">${dinero(r.cuenta.saldo, r.moneda)}</span><span class="celda-sub">de ${dinero(r.importe, r.moneda)}${r.cuenta.vencido ? ` · <span class="monto-alerta">vencido ${dinero(r.cuenta.vencido, r.moneda)}</span>` : ''}</span>` : `<span class="celda-sub">${dinero(r.importe, r.moneda)}</span>`) }
    ]
  });
  $('[data-reservas]', el).appendChild(tabla.elemento);
  tabla.establecer(reservas);
  $('[data-comunicaciones]', el).appendChild(panelHistorial(await comunicacionesService.dePasajero(p.id), { recargar: () => ctx.navegar(`/admin/pasajeros/${p.id}`, { reemplazar: true }), vacio: 'Todavía no se le escribió por WhatsApp desde el sistema.' }));
  // Esta tabla es corta: sin barra de búsqueda
  $('.tb-barra', tabla.elemento).hidden = reservas.length <= 10;

  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-editar]')) {
      const g = await abrirFormPasajero({ pasajero: p });
      if (g) ctx.navegar(`/admin/pasajeros/${p.id}`, { reemplazar: true });
    }
  });
  return el;
}
