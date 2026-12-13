// Mi documentación: qué pide la agencia para cada viaje, en qué estado está y cómo enviarla.
// En esta demostración no se suben archivos ni se guardan datos de documentos: solo estados y fechas.

import { crear, esc, ico } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { portalService } from '../services/portal.js';
import { chip, encabezado, whatsAppAgencia, vacio, ESTADOS_DOC } from './comun.js';

// Qué significa cada estado y qué tiene que hacer el pasajero
const QUE_HACER = {
  solicitada: 'Te la pedimos para este viaje: envianosla antes de la fecha límite.',
  pendiente: 'Todavía no la recibimos.',
  recibida: 'La recibimos y la estamos revisando.',
  en_revision: 'La estamos revisando: te avisamos si falta algo.',
  observada: 'Hay algo para corregir: mirá el detalle y volvé a enviarla.',
  verificada: 'Revisada y aprobada. No tenés que hacer nada más.',
  rechazada: 'No la pudimos aceptar: mirá el motivo y envianos una nueva.',
  vencida: 'Venció su validez: envianos una vigente.'
};
const A_CORREGIR = ['observada', 'rechazada', 'vencida'];
const EN_MANOS_AGENCIA = ['verificada', 'recibida', 'en_revision'];

export function textoDocumento(d) {
  if (d.estado === 'verificada') return 'Revisada y aprobada';
  if (!d.fechaLimite) return QUE_HACER[d.estado] || '';
  if (d.alerta === 'vencida') return `La fecha límite era el ${fechaNumerica(d.fechaLimite)}: envianosla cuanto antes`;
  if (d.estado === 'recibida' || d.estado === 'en_revision') return `${d.estado === 'recibida' ? 'Recibida' : 'En revisión'} · fecha límite ${fechaNumerica(d.fechaLimite)}`;
  return `Hasta el ${fechaNumerica(d.fechaLimite)}${d.dias !== null && d.dias <= 15 ? ` · faltan ${d.dias} días` : ''}`;
}

export async function render() {
  const { vigentes, anteriores } = await portalService.documentacion();
  const firma = portalService.firma();
  const porViaje = new Map();
  vigentes.forEach((d) => { const k = d.viaje?.id || ''; if (!porViaje.has(k)) porViaje.set(k, { viaje: d.viaje, docs: [] }); porViaje.get(k).docs.push(d); });
  const enviar = (d) => whatsAppAgencia(`Hola WithYou, soy ${firma}. Te envío mi ${d.tipo.toLowerCase()} para «${d.viaje?.nombre}» (reserva ${d.reservaId}).`);
  const el = crear(`<div class="pt-pagina">
    ${encabezado('Documentación', 'Lo que necesitamos de vos para cada viaje y en qué estado está.')}
    <section class="pt-tarjeta pt-como-enviar">
      <h2 class="pt-titulo">${ico('send')}Cómo enviarla</h2>
      <ol class="pt-pasos"><li>Sacale una foto clara o escaneala (las dos caras si corresponde).</li><li>Tocá <b>Enviar por WhatsApp</b> en el documento: se abre el chat con la agencia y el mensaje listo.</li><li>Cuando la revisemos, vas a ver el estado actualizado acá.</li></ol>
      <p class="texto-chico texto-suave" style="margin:0">${ico('shield-check')}Esta demostración no recibe archivos: no envíes documentos reales.</p>
    </section>
    ${porViaje.size ? [...porViaje.values()].map(({ viaje, docs }) => `<section class="pt-tarjeta">
      <h2 class="pt-titulo">${ico('plane')}${esc(viaje?.nombre || 'Viaje')}<small>Sale el ${viaje ? fechaNumerica(viaje.fechaSalida) : '—'}</small></h2>
      <ul class="pt-docs">${docs.map((d) => `<li class="${d.alerta === 'vencida' ? 'alerta' : ''}">
        <div><strong>${esc(d.tipo)}</strong><span>${esc(textoDocumento(d))}</span>
          ${d.estado === 'verificada' ? '' : `<p class="pt-que-hacer">${esc(QUE_HACER[d.estado] || '')}</p>`}
          ${A_CORREGIR.includes(d.estado) && d.observaciones ? `<p class="pt-observacion">${ico('triangle-alert')}<span><b>Para corregir:</b> ${esc(d.observaciones)}</span></p>` : ''}
          ${!EN_MANOS_AGENCIA.includes(d.estado) ? `<a class="pt-avisar" href="${esc(enviar(d))}" target="_blank" rel="noopener">${ico('message-circle')}Enviar por WhatsApp</a>` : ''}
        </div>${chip(ESTADOS_DOC, d.estado)}</li>`).join('')}</ul>
    </section>`).join('') : `<section class="pt-tarjeta">${vacio('file-text', 'No hay documentación pendiente', 'Cuando reserves un viaje, acá vas a ver qué necesitamos.')}</section>`}
    ${anteriores.length ? `<details class="pt-tarjeta pt-desplegable"><summary>Documentación de viajes anteriores (${anteriores.length})</summary><ul class="pt-docs">${anteriores.map((d) => `<li><div><strong>${esc(d.tipo)}</strong><span>${esc(d.viaje?.nombre || '')}</span></div>${chip(ESTADOS_DOC, d.estado)}</li>`).join('')}</ul></details>` : ''}
  </div>`);
  return el;
}
