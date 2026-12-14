// RoadMap de la presentación comercial: guía de 10 etapas para mostrar WithYou de punta a punta
// con un único ejemplo (Juan Pérez y su reserva para el «Festival Rock en el Río»).
// Cada etapa lleva a la pantalla real correspondiente; mientras dura la presentación, una píldora
// flotante permite volver al RoadMap desde el sitio, el panel o el portal (estado en sessionStorage).

import { crear, esc, ico, $ } from './dom.js';
import { abrirModal, avisar, confirmar } from './ui.js';
import { db } from '../services/db.js';
import { sesionService } from '../services/sesion.js';
import { presentacionService } from '../services/presentacion.js';

const CLAVE = 'withyou:roadmap:v1';
const leerEstado = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); } catch (e) { return null; } };
const guardarEstado = (e) => { try { sessionStorage.setItem(CLAVE, JSON.stringify(e)); } catch (err) { /* sin almacenamiento */ } };

// Destino interno: si la pantalla es de otra área que la sesión actual, pasa por el ingreso con el perfil de demostración
function destino(camino) {
  const s = sesionService.actual();
  const usuarios = db.contenido('usuarios');
  if (camino.startsWith('/admin') && s?.rol !== 'admin') {
    const u = usuarios.find((x) => x.rol === 'admin');
    return `#/ingreso?perfil=admin${u ? `&usuario=${encodeURIComponent(u.usuario)}` : ''}&volver=${encodeURIComponent(camino)}`;
  }
  if (camino.startsWith('/portal') && s?.rol !== 'pasajero') {
    const u = usuarios.find((x) => x.pasajeroId === presentacionService.estado()?.pasajeroId);
    return `#/ingreso?perfil=pasajero${u ? `&usuario=${encodeURIComponent(u.usuario)}` : ''}&volver=${encodeURIComponent(camino)}`;
  }
  return '#' + camino;
}

// Las etapas. `x` es el escenario armado (ids de la reserva, la consulta y la tarea).
const ETAPAS = [
  { titulo: 'El visitante descubre WithYou', minutos: 2, quien: 'Visitante', icono: 'globe',
    que: 'Juan entra al sitio, ve los traslados a eventos desde Mar del Plata y encuentra el «Festival Rock en el Río».',
    mostrar: ['Portada con el buscador de eventos y viajes', 'Próximos eventos y salidas con lugares disponibles', 'Ficha del viaje: precio, cupos, puntos de encuentro y horarios'],
    valor: 'El sitio muestra siempre lo que Natalia carga en el panel: precios, cupos y salidas al día, sin pedirle cambios a nadie.',
    acciones: (x) => [{ texto: 'Abrir el sitio', icono: 'globe', camino: '/sitio' }, { texto: 'Ficha del Festival', icono: 'ticket', camino: `/sitio/viajes/${x.slug}` }] },
  { titulo: 'Juan quiere reservar', minutos: 1, quien: 'Visitante', icono: 'message-circle',
    que: 'Desde la ficha toca «Quiero reservar mi lugar» y deja su consulta; también puede escribir por WhatsApp o desde Contacto.',
    mostrar: ['El formulario de reserva de la ficha (la consulta llega al panel con el viaje elegido)', 'El botón flotante de WhatsApp: abre la conversación con un mensaje armado', 'La página de Contacto'],
    valor: 'Cada interesado queda registrado con el viaje que le interesa: el contacto inicial es el comienzo de la gestión.',
    nota: 'Lo que se conversa dentro de WhatsApp no entra solo al sistema: las consultas del sitio sí.',
    acciones: (x) => [{ texto: 'Quiero reservar (ficha)', icono: 'ticket', camino: `/sitio/viajes/${x.slug}` }, { texto: 'Contacto', icono: 'mail', camino: '/sitio/contacto' }] },
  { titulo: 'Natalia recibe la consulta', minutos: 2, quien: 'Natalia', icono: 'clipboard-list',
    que: 'La consulta de Juan aparece en Consultas con su viaje. El sistema reconoce por el correo que Juan ya es pasajero.',
    mostrar: ['El detalle: mensaje, teléfono, viaje y cantidad de personas', '«Hay un pasajero con este correo»: Asociar a Juan sin duplicarlo', 'Estados: nueva, respondida, es pasajero o descartada'],
    valor: 'Las consultas no quedan perdidas entre el correo, el teléfono y los chats: todas en una bandeja, con su estado.',
    nota: 'La respuesta se da por WhatsApp o correo, fuera del sistema; Natalia marca la consulta como respondida.',
    acciones: (x) => [{ texto: 'Abrir la consulta de Juan', icono: 'clipboard-list', camino: `/admin/consultas${x.consultaId ? `?id=${x.consultaId}` : ''}` }] },
  { titulo: 'La ficha del pasajero', minutos: 1, quien: 'Natalia', icono: 'user',
    que: 'Juan Pérez ya está en la base: datos personales, contacto de emergencia, observaciones y todas sus reservas.',
    mostrar: ['La ficha de Juan con su historial de viajes', '«Nuevo pasajero» para mostrar el alta (avisa si el DNI o el correo ya existen)'],
    valor: 'Una sola ficha por pasajero, con toda su historia: no hay que volver a pedirle los datos en cada viaje.',
    acciones: (x) => [{ texto: 'Ficha de Juan', icono: 'user', camino: `/admin/pasajeros/${x.pasajeroId}` }, { texto: 'Listado de pasajeros', icono: 'users', camino: '/admin/pasajeros' }] },
  { titulo: 'La reserva', minutos: 2, quien: 'Natalia', icono: 'ticket',
    que: 'Juan tiene su reserva confirmada: precio, seña del 30 %, dos cuotas y el punto de subida en Plaza Mitre.',
    mostrar: ['Estado, importe, pagado y saldo', 'El plan de cuotas que arma el sistema según la fecha de salida', 'Punto de encuentro y lugares libres de la salida'],
    valor: 'El plan de pagos se calcula solo y el cupo se controla al reservar: no se vende un lugar que no existe.',
    acciones: (x) => [{ texto: 'Reserva de Juan', icono: 'ticket', camino: `/admin/reservas/${x.reservaId}` }, { texto: 'La salida del Festival', icono: 'bus', camino: `/admin/viajes/${x.viajeId}` }] },
  { titulo: 'Documentación', minutos: 1.5, quien: 'Natalia', icono: 'file-text',
    que: 'Juan mandó su DNI: está recibido, pero todavía falta revisarlo. El comprobante de la seña ya está verificado.',
    mostrar: ['La vista «Para revisar» con el DNI de Juan', 'Pasarlo a Verificada, u Observada con el motivo para que lo corrija', 'Fechas límite y alertas de lo que falta'],
    valor: 'Recibir un archivo no es aprobarlo: cada documento tiene su estado y Natalia ve de un vistazo qué falta y qué revisar.',
    acciones: (x) => [{ texto: 'Documentación para revisar', icono: 'file-text', camino: `/admin/documentacion?vista=recibida&viaje=${x.viajeId}` }] },
  { titulo: 'Pagos, cuotas y saldo', minutos: 2, quien: 'Natalia', icono: 'wallet',
    que: 'Juan pagó la seña por Mercado Pago. Natalia registra el pago de la primera cuota y el saldo se actualiza solo.',
    mostrar: ['El formulario ya trae la reserva de Juan y su próxima cuota', 'Medio de pago y comprobante', 'Cuotas vencidas, por vencer y pagos del período'],
    valor: 'La cobranza al día sin planillas: cada pago queda asociado a su cuota, con su medio y comprobante.',
    acciones: (x) => [{ texto: 'Registrar un pago de Juan', icono: 'wallet', camino: `/admin/pagos?registrar=1&reserva=${x.reservaId}` }, { texto: 'Ver la reserva y su saldo', icono: 'ticket', camino: `/admin/reservas/${x.reservaId}` }] },
  { titulo: 'Comunicaciones', minutos: 1.5, quien: 'Natalia', icono: 'send',
    que: 'El sistema propone los mensajes (confirmación, pago recibido, recordatorios) y hay uno listo para Juan con su punto de encuentro.',
    mostrar: ['«Preparar»: el mensaje completo con los datos de Juan', 'Abrir WhatsApp con el texto listo', 'Confirmar a mano si se envió: queda en el historial de Juan'],
    valor: 'Nadie se queda sin aviso y queda registro de qué se le dijo a cada pasajero.',
    nota: 'WhatsApp no se envía solo: Natalia lo manda y después confirma el envío.',
    acciones: (x) => [{ texto: 'Mensaje para Juan', icono: 'message-circle', camino: `/admin/comunicaciones${x.tareaId ? `?tarea=${x.tareaId}` : ''}` }, { texto: 'Mensajes del Festival', icono: 'send', camino: `/admin/comunicaciones?vista=historial&viaje=${x.viajeId}` }] },
  { titulo: 'Juan entra a su portal', minutos: 4, quien: 'Juan', icono: 'smartphone',
    que: 'Juan ingresa con juan.perez@ejemplo.com y ve exactamente lo que cargó Natalia.',
    mostrar: ['Su reserva confirmada, las cuotas y el saldo', 'La documentación: el DNI «recibido», en revisión', 'Pagos y novedades; se puede instalar en el celular'],
    valor: 'Menos consultas repetidas («¿cuánto debo?», «¿a qué hora sale?»): el pasajero lo ve solo, cuando quiere.',
    nota: 'Para entrar al portal se ingresa como Juan (un toque en su perfil de demostración); para volver al panel, como Natalia.',
    acciones: (x) => [{ texto: 'Entrar como Juan', icono: 'log-in', camino: `/portal/reservas/${x.reservaId}` }, { texto: 'Pagos', icono: 'wallet', camino: '/portal/pagos' }, { texto: 'Novedades', icono: 'bell', camino: '/portal/novedades' }] },
  { titulo: 'Todo integrado', minutos: 3, quien: 'Natalia', icono: 'layout-dashboard',
    que: 'Del primer contacto al regreso del viaje, todo en una misma plataforma.',
    mostrar: ['Sitio público autoadministrable → consultas → pasajeros → reservas', 'Documentación, pagos y comunicaciones → portal del pasajero', 'El tablero con lo que hay que atender hoy'],
    valor: 'Natalia deja de administrar información dispersa en planillas, conversaciones y archivos sueltos.',
    acciones: () => [{ texto: 'Tablero', icono: 'layout-dashboard', camino: '/admin' }, { texto: 'Contenido del sitio', icono: 'globe', camino: '/admin/contenido' }] }
];
const TOTAL_MIN = ETAPAS.reduce((s, e) => s + e.minutos, 0);
const minutos = (m) => (Number.isInteger(m) ? `${m} min` : `${String(m).replace('.', ',')} min`);

let abierto = null;

export async function abrirRoadmap(etapa) {
  if (abierto) return;
  let x;
  try { x = await presentacionService.preparar(); } catch (e) { avisar('No se pudo armar el recorrido', e.message, 'error'); return; }
  const previo = leerEstado();
  let i = Math.min(ETAPAS.length - 1, Math.max(0, Number(etapa ?? previo?.etapa ?? 0) || 0));
  guardarEstado({ activa: true, etapa: i });
  iniciarPildora();

  const cont = crear('<div class="roadmap"></div>');
  const m = abrirModal({ titulo: 'RoadMap de la presentación', subtitulo: `Juan Pérez · ${x.viaje} · unos ${TOTAL_MIN} minutos`, contenido: cont, ancho: true,
    pie: `<button type="button" class="btn btn-borde" data-rm-ant>${ico('chevron-left')}Anterior</button><span class="roadmap-pie-esp"></span><button type="button" class="btn btn-marca" data-rm-sig>Siguiente${ico('chevron-right')}</button>`,
    alCerrar: () => { abierto = null; actualizarPildora(); } });
  abierto = m;
  m.elemento.querySelector('.modal').classList.add('modal-roadmap');
  actualizarPildora();

  function pintar() {
    const e = ETAPAS[i];
    const transcurrido = ETAPAS.slice(0, i).reduce((s, y) => s + y.minutos, 0);
    cont.innerHTML = `
      <ol class="roadmap-pasos" aria-label="Etapas">${ETAPAS.map((y, k) => `<li><button type="button" data-rm-ir="${k}" class="${k === i ? 'actual' : k < i ? 'hecha' : ''}" aria-label="Etapa ${k + 1}: ${esc(y.titulo)}"${k === i ? ' aria-current="step"' : ''}>${k + 1}</button></li>`).join('')}</ol>
      <div class="roadmap-progreso" role="progressbar" aria-valuemin="1" aria-valuemax="${ETAPAS.length}" aria-valuenow="${i + 1}" aria-label="Progreso del recorrido"><span style="width:${((i + 1) / ETAPAS.length) * 100}%"></span></div>
      <div class="roadmap-etapa">
        <div class="roadmap-cabeza">
          <span class="roadmap-icono">${ico(e.icono)}</span>
          <div><p class="roadmap-meta">Etapa ${i + 1} de ${ETAPAS.length} · ${esc(e.quien)} · ${ico('clock')}${minutos(e.minutos)} <span>(minuto ${String(transcurrido).replace('.', ',')} de ${TOTAL_MIN})</span></p><h3>${esc(e.titulo)}</h3></div>
        </div>
        <p class="roadmap-que">${esc(e.que)}</p>
        <div class="roadmap-cols">
          <div><h4>${ico('eye')}Qué mostrar</h4><ul>${e.mostrar.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
          <div class="roadmap-valor"><h4>${ico('sparkles')}Valor para el negocio</h4><p>${esc(e.valor)}</p></div>
        </div>
        ${e.nota ? `<p class="roadmap-nota">${ico('info')}<span>${esc(e.nota)}</span></p>` : ''}
        <div class="roadmap-acciones">${e.acciones(x).map((a, k) => `<a class="btn ${k ? 'btn-borde' : 'btn-info'}" href="${esc(destino(a.camino))}" data-rm-nav>${ico(a.icono)}${esc(a.texto)}</a>`).join('')}</div>
      </div>
      <p class="roadmap-escenario"><span>${ico('user')}<span>Escenario: <strong>${esc(x.pasajero)}</strong> · reserva ${esc(x.reservaId)} · ${esc(x.viaje)}. Datos ficticios, guardados en este navegador.</span></span><button type="button" class="btn-texto texto-chico" data-rm-reiniciar>${ico('rotate-ccw')}Reiniciar escenario</button><button type="button" class="btn-texto texto-chico" data-rm-terminar>Terminar la presentación</button></p>`;
    $('[data-rm-ant]', m.elemento).disabled = i === 0;
    const sig = $('[data-rm-sig]', m.elemento);
    sig.disabled = i === ETAPAS.length - 1;
    guardarEstado({ activa: true, etapa: i });
  }
  pintar();

  m.elemento.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-rm-ant]') && i > 0) { i--; pintar(); }
    else if (ev.target.closest('[data-rm-sig]') && i < ETAPAS.length - 1) { i++; pintar(); }
    else if (ev.target.closest('[data-rm-ir]')) { i = Number(ev.target.closest('[data-rm-ir]').dataset.rmIr); pintar(); }
    else if (ev.target.closest('[data-rm-nav]')) { guardarEstado({ activa: true, etapa: i }); m.cerrar(); }
    else if (ev.target.closest('[data-rm-reiniciar]')) {
      const ok = await confirmar({ titulo: 'Reiniciar el escenario', texto: 'Se borra la reserva de Juan para el Festival (con sus cuotas, pagos, documentos y mensajes), su consulta y sus novedades, y se vuelven a crear como al principio. El resto de los datos no cambia.', aceptar: 'Reiniciar' });
      if (!ok) return;
      try { x = await presentacionService.reiniciar(); i = 0; pintar(); avisar('Escenario listo', 'Juan Pérez y su reserva volvieron al punto de partida.'); }
      catch (e) { avisar('No se pudo reiniciar', e.message, 'error'); }
    } else if (ev.target.closest('[data-rm-terminar]')) { try { sessionStorage.removeItem(CLAVE); } catch (e) { /* sin acción */ } m.cerrar(); }
  });
}

// Píldora flotante para volver al RoadMap (solo durante la presentación)
let pildora = null;
export function actualizarPildora() {
  const e = leerEstado();
  const oculta = !e?.activa || abierto || document.documentElement.classList.contains('es-previa') || /^#\/(ingreso)?(\?|$)/.test(location.hash || '#/');
  if (!pildora) {
    pildora = crear(`<button type="button" class="roadmap-pildora" hidden>${ico('route')}<span></span></button>`);
    pildora.addEventListener('click', () => abrirRoadmap());
    document.body.appendChild(pildora);
  }
  pildora.hidden = Boolean(oculta);
  if (!oculta) {
    const k = Math.min(ETAPAS.length - 1, Number(e.etapa) || 0);
    $('span', pildora).innerHTML = `RoadMap <strong>${k + 1}/${ETAPAS.length}</strong><em>${esc(ETAPAS[k].titulo)}</em>`;
    pildora.setAttribute('aria-label', `Volver al RoadMap: etapa ${k + 1} de ${ETAPAS.length}, ${ETAPAS[k].titulo}`);
  }
}
let escuchando = false;
export function iniciarPildora() {
  if (!escuchando) {
    // hashchange no se dispara cuando el router reemplaza la dirección (por ejemplo, después de ingresar): también se escucha cada vista montada
    window.addEventListener('hashchange', () => setTimeout(actualizarPildora, 0));
    document.addEventListener('vista-montada', () => setTimeout(actualizarPildora, 0));
    escuchando = true;
  }
  actualizarPildora();
}
