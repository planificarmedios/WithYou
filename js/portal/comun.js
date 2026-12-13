// Piezas compartidas por las pantallas del portal del pasajero.

import { esc, ico } from '../components/dom.js';
import { dinero, fechaNumerica } from '../components/format.js';
import { db } from '../services/db.js';
import { enlaceWhatsApp } from '../services/whatsapp.js';
import { ESTADOS_CUOTA } from '../services/cuentas.js';
import { ESTADOS_DOC } from '../services/documentos.js';
import { ESTADOS_PORTAL } from '../services/portal.js';

export { ESTADOS_CUOTA, ESTADOS_DOC, ESTADOS_PORTAL };

// ¿Hay algún importe distinto de cero? ({ ARS: 0, USD: 120 } → sí)
export const hayImporte = (obj) => Object.values(obj || {}).some((v) => v > 0);

// Importes por moneda, uno debajo del otro (nunca se suman pesos con dólares)
export function montos(obj, vacio = '—') {
  const partes = ['ARS', 'USD'].filter((m) => obj && obj[m]).map((m) => `<span class="monto">${dinero(obj[m], m)}</span>`);
  return partes.length ? `<span class="pt-montos">${partes.join('')}</span>` : `<span class="texto-suave">${esc(vacio)}</span>`;
}

export const chip = (estados, clave) => { const e = estados[clave] || { texto: clave, clase: 'chip-gris' }; return `<span class="chip ${e.clase}">${e.icono ? ico(e.icono) : ''}${esc(e.texto)}</span>`; };

export function encabezado(titulo, texto = '', volver = null) {
  return `<header class="pt-encabezado">
    ${volver ? `<a class="pt-volver" href="${volver.enlace}">${ico('chevron-left')}${esc(volver.texto)}</a>` : ''}
    <h1>${esc(titulo)}</h1>${texto ? `<p>${texto}</p>` : ''}
  </header>`;
}

// Cuándo vence (o venció) algo, en palabras
export function cuandoVence(c) {
  if (c.estado === 'pagada') return `Vencimiento ${fechaNumerica(c.vencimiento)}`;
  if (c.estado === 'anulada') return 'Sin efecto';
  if (c.dias < 0) return `Venció el ${fechaNumerica(c.vencimiento)}`;
  if (c.dias === 0) return 'Vence hoy';
  if (c.dias === 1) return 'Vence mañana';
  return `Vence el ${fechaNumerica(c.vencimiento)}${c.dias <= 30 ? ` · faltan ${c.dias} días` : ''}`;
}

// Enlace de WhatsApp a la agencia con el mensaje precargado (lo envía el pasajero desde su WhatsApp)
export function whatsAppAgencia(mensaje) {
  const a = db.contenido('agencia');
  return enlaceWhatsApp(a.whatsapp, mensaje) || enlaceWhatsApp('', mensaje);
}

export const vacio = (icono, titulo, texto = '') => `<div class="vacio pt-vacio"><div class="vacio-ico">${ico(icono)}</div><h3>${esc(titulo)}</h3>${texto ? `<p>${texto}</p>` : ''}</div>`;
