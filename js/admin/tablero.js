// Tablero: lo que hay que mirar hoy (indicadores, requiere atención, próximas salidas, cobros y agenda).

import { crear, esc, ico } from '../components/dom.js';
import { mesCorto, diaDelMes, dinero, rangoFechas } from '../components/format.js';
import { tableroService } from '../services/tablero.js';
import { sesionService } from '../services/sesion.js';
import { cabecera, montos } from './comun.js';

const saludo = () => { const h = new Date().getHours(); return h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; };

export async function render() {
  const d = await tableroService.datos();
  const i = d.indicadores;
  const nombre = (sesionService.actual()?.nombre || '').split(' ')[0];
  const kpi = ({ titulo, valor, pie, icono, enlace, tono = '' }) => `<a class="kpi ${tono}" href="${enlace}"><span class="kpi-cabeza">${esc(titulo)}<span class="kpi-icono">${ico(icono)}</span></span><span class="kpi-valor">${valor}</span><span class="kpi-pie">${pie}</span></a>`;

  const el = crear(`<div class="adm-tablero">
    ${cabecera({ titulo: `${saludo()}${nombre && nombre !== 'Administración' ? ', ' + esc(nombre) : ''}`, subtitulo: 'Esto es lo que pasa hoy en la agencia.', acciones: `<a class="btn btn-borde" href="#/admin/reservas?nueva=1">${ico('plus')}Nueva reserva</a><a class="btn btn-marca" href="#/admin/pagos?registrar=1">${ico('wallet')}Registrar pago</a>` })}
    <section class="kpis" aria-label="Indicadores">
      ${kpi({ titulo: 'Saldo a cobrar', valor: montos(i.aCobrar, { vacio: 'Sin saldo' }), pie: 'Cuotas abiertas de reservas activas', icono: 'wallet', enlace: '#/admin/pagos', tono: 'destacado' })}
      ${kpi({ titulo: 'Cuotas vencidas', valor: String(i.cuotasVencidas), pie: i.cuotasVencidas ? montos(i.vencido) : 'Todo al día', icono: 'triangle-alert', enlace: '#/admin/pagos?vista=vencidas', tono: i.cuotasVencidas ? 'tono-coral' : 'tono-mar' })}
      ${kpi({ titulo: 'Vencen esta semana', valor: String(i.cuotasPorVencer), pie: i.cuotasPorVencer ? montos(i.porVencerImporte) : 'Sin vencimientos cercanos', icono: 'clock', enlace: '#/admin/pagos?vista=por_vencer', tono: 'tono-sol' })}
      ${kpi({ titulo: 'Documentación', valor: String(i.documentacion), pie: i.docsObservados ? `${i.docsObservados} para corregir${i.menoresPendientes ? ` · ${i.menoresPendientes} de menores` : ''}` : 'Por vencer o fuera de término', icono: 'file-text', enlace: '#/admin/documentacion?alerta=todas', tono: i.documentacion ? 'tono-arena' : 'tono-mar' })}
      ${kpi({ titulo: 'Viajes publicados', valor: String(i.viajesPublicados), pie: 'Con salida próxima', icono: 'plane', enlace: '#/admin/viajes' })}
      ${kpi({ titulo: 'Reservas activas', valor: String(i.reservasActivas), pie: i.pendientesSenia ? `${i.pendientesSenia} esperan la seña` : 'Pre-reservadas y confirmadas', icono: 'ticket', enlace: '#/admin/reservas' })}
      ${kpi({ titulo: 'Pasajeros', valor: String(i.pasajeros), pie: 'Clientes e interesados', icono: 'users', enlace: '#/admin/pasajeros' })}
      ${kpi({ titulo: 'Consultas nuevas', valor: String(i.consultas), pie: `${i.promociones} ${i.promociones === 1 ? 'promoción' : 'promociones'} en el sitio`, icono: 'message-circle', enlace: '#/admin/consultas', tono: i.consultas ? 'tono-sol' : '' })}
    </section>
    <div class="adm-grilla">
      <div class="adm-columna">
        <section class="panel" aria-labelledby="tbAtencion">
          <div class="panel-cabecera"><h2 id="tbAtencion">${ico('bell')}Requiere atención</h2><span class="texto-suave texto-chico">${d.alertas.length} ${d.alertas.length === 1 ? 'tema' : 'temas'}</span></div>
          <div class="panel-cuerpo sin-pad">
            ${d.alertas.length ? `<ul class="atencion">${d.alertas.map((a) => `<li class="${a.nivel}"><a href="${a.enlace}"><span class="atencion-ico">${ico(a.icono)}</span><div><strong>${esc(a.titulo)}</strong><span>${esc(a.texto)}</span></div>${a.importes ? montos(a.importes) : `<span class="chevron">${ico('chevron-right')}</span>`}</a></li>`).join('')}</ul>`
              : `<div class="atencion-vacia">${ico('circle-check')}No hay nada pendiente. ¡Todo en orden!</div>`}
          </div>
          <p class="panel-nota">${ico('info')}Los mensajes a los pasajeros (cuotas, documentación, salidas) se preparan en <a href="#/admin/comunicaciones">Comunicaciones</a>: las reglas generan las tareas y el envío por WhatsApp se confirma a mano.</p>
        </section>
        <section class="panel" aria-labelledby="tbSalidas">
          <div class="panel-cabecera"><h2 id="tbSalidas">${ico('calendar-days')}Próximas salidas</h2><a href="#/admin/viajes">Ver todos los viajes</a></div>
          <div class="panel-cuerpo sin-pad">
            ${d.proximasSalidas.length ? `<ul class="salidas">${d.proximasSalidas.map((v) => {
              const pct = Math.round((v.disponibilidad.ocupados / v.cupos) * 100);
              return `<li><a href="#/admin/viajes/${esc(v.id)}"><span class="salida-fecha"><b>${diaDelMes(v.fechaSalida)}</b><small>${mesCorto(v.fechaSalida)}</small></span>
                <div><strong>${esc(v.nombre)}</strong><span>${esc(rangoFechas(v.fechaSalida, v.fechaRegreso))} · ${v.dias === 0 ? 'sale hoy' : `faltan ${v.dias} días`}${v.docsPendientes ? ` · ${v.docsPendientes} documentos sin verificar` : ''}</span></div>
                <div class="mini-ocupacion ocupacion ${pct >= 85 ? 'casi-lleno' : ''}"><div class="ocupacion-barra"><span style="width:${pct}%"></span></div><small>${v.disponibilidad.ocupados} de ${v.cupos} lugares</small></div></a></li>`;
            }).join('')}</ul>` : '<div class="vacio"><p>No hay salidas publicadas.</p></div>'}
          </div>
        </section>
      </div>
      <div class="adm-columna">
        ${d.menores.length ? `<section class="panel" aria-labelledby="tbMenores">
          <div class="panel-cabecera"><h2 id="tbMenores">${ico('baby')}Menores con requisitos pendientes</h2><a href="#/admin/documentacion?vista=menores">Autorizaciones</a></div>
          <div class="panel-cuerpo sin-pad">
            <ul class="lista-corta">${d.menores.map((m) => `<li><span class="dia"><b>${diaDelMes(m.viaje.fechaSalida)}</b>${mesCorto(m.viaje.fechaSalida)}</span><a href="#/admin/reservas/${esc(m.reserva.id)}"><strong>${esc(m.pasajero?.nombre)} ${esc(m.pasajero?.apellido)} · ${m.edad} años</strong><span>${esc(m.viaje.nombre)} · ${esc(m.faltan.map((q) => q.texto).join(', '))}</span></a><span class="chip ${m.critico ? 'chip-coral' : 'chip-sol'}">${m.critico ? 'No viaja' : 'Pendiente'}</span></li>`).join('')}</ul>
          </div>
        </section>` : ''}
        <section class="panel" aria-labelledby="tbCobros">
          <div class="panel-cabecera"><h2 id="tbCobros">${ico('wallet')}Próximos cobros</h2><a href="#/admin/pagos?vista=por_vencer">Ver todos</a></div>
          <div class="panel-cuerpo sin-pad">
            ${d.porVencer.length ? `<ul class="lista-corta">${d.porVencer.map((c) => `<li><span class="dia"><b>${diaDelMes(c.vencimiento)}</b>${mesCorto(c.vencimiento)}</span><a href="#/admin/reservas/${esc(c.reserva.id)}"><strong>${esc(c.pasajero?.nombre || '')}</strong><span>${esc(c.concepto)} · ${esc(c.viaje?.nombre || '')} · ${dinero(c.saldo, c.moneda)}</span></a></li>`).join('')}</ul>` : '<div class="atencion-vacia">' + ico('circle-check') + 'Nada vence en los próximos 7 días.</div>'}
          </div>
        </section>
        <section class="panel" aria-labelledby="tbAgenda">
          <div class="panel-cabecera"><h2 id="tbAgenda">${ico('calendar-check')}Agenda</h2></div>
          <div class="panel-cuerpo sin-pad">
            ${d.agenda.length ? `<ul class="lista-corta">${d.agenda.map((e) => `<li><span class="dia"><b>${diaDelMes(e.fecha)}</b>${mesCorto(e.fecha)}</span><div><strong>${esc(e.titulo)}</strong><span>${esc(e.descripcion || '')}</span></div></li>`).join('')}</ul>` : '<div class="vacio"><p>Sin eventos en los próximos 45 días.</p></div>'}
          </div>
        </section>
        <section class="panel" aria-labelledby="tbConsultas">
          <div class="panel-cabecera"><h2 id="tbConsultas">${ico('message-circle')}Consultas nuevas</h2><a href="#/admin/consultas">Ver todas</a></div>
          <div class="panel-cuerpo sin-pad">
            ${d.consultas.length ? `<ul class="lista-corta">${d.consultas.map((c) => `<li><span class="dia"><b>${diaDelMes(c.fecha)}</b>${mesCorto(c.fecha)}</span><a href="#/admin/consultas?id=${esc(c.id)}"><strong>${esc(c.nombre)}</strong><span>${esc(c.mensaje)}</span></a></li>`).join('')}</ul>` : '<div class="atencion-vacia">' + ico('circle-check') + 'Todas las consultas están respondidas.</div>'}
          </div>
        </section>
      </div>
    </div>
  </div>`);
  return el;
}

