// Formatos en español rioplatense (fechas, montos y textos).

import { CONFIG } from '../config.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTOS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

export const aFecha = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00');

export function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const mesDe = (iso) => String(iso).slice(0, 7);
const aISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function sumarDias(iso, n) { const d = aFecha(iso); d.setDate(d.getDate() + n); return aISO(d); }
export function sumarMeses(iso, n) { const d = aFecha(iso); const dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return aISO(d); }
export const fechaNumerica = (iso) => { const d = aFecha(iso); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };

export function dinero(monto, moneda = CONFIG.moneda) {
  const n = new Intl.NumberFormat(CONFIG.idioma, { maximumFractionDigits: 0 }).format(Math.round(Number(monto) || 0));
  const simbolo = CONFIG.monedas?.[moneda]?.simbolo || moneda;
  return `${simbolo} ${n}`;
}
export const numero = (n) => new Intl.NumberFormat(CONFIG.idioma).format(n);

export function fechaCorta(iso) { const d = aFecha(iso); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`; }
export function fechaMedia(iso) { const d = aFecha(iso); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]} ${d.getFullYear()}`; }
export function fechaLarga(iso) { const d = aFecha(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; }
export function nombreMes(aaaamm, conAnio = true) {
  const [a, m] = aaaamm.split('-').map(Number);
  const t = MESES[m - 1];
  return (t.charAt(0).toUpperCase() + t.slice(1)) + (conAnio ? ' ' + a : '');
}
export function rangoFechas(desde, hasta) {
  if (String(desde).slice(0, 10) === String(hasta).slice(0, 10)) return fechaMedia(desde);
  const a = aFecha(desde), b = aFecha(hasta);
  if (a.getFullYear() === b.getFullYear()) {
    if (a.getMonth() === b.getMonth()) return `${a.getDate()} al ${b.getDate()} ${MESES_CORTOS[b.getMonth()]} ${b.getFullYear()}`;
    return `${a.getDate()} ${MESES_CORTOS[a.getMonth()]} al ${b.getDate()} ${MESES_CORTOS[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${fechaMedia(desde)} al ${fechaMedia(hasta)}`;
}
export const duracion = (noches) => `${noches + 1} días · ${noches} noches`;

// Traslados a eventos: ida y vuelta, con horarios (no tienen «días y noches» de viaje)
export const esEvento = (v) => v?.modalidad === 'evento';
// Salidas para menores: también son traslados con puntos de encuentro y regreso
export const esMenores = (v) => v?.modalidad === 'menores';
export const esTraslado = (v) => esEvento(v) || esMenores(v);
export const horaSalida = (v) => v?.puntosEncuentro?.[0]?.hora || '';
// Duración legible de cualquier salida: «4 días · 3 noches» o «Ida y vuelta en el día» / «Regreso el 14 dic, 06:30 h»
export function duracionViaje(v) {
  if (!esTraslado(v)) return duracion(v.noches);
  const llegada = v.regreso?.llegada ? `, ${v.regreso.llegada} h` : '';
  return v.fechaRegreso === v.fechaSalida ? `Ida y vuelta en el día${llegada ? ' · regreso' + llegada.slice(1) : ''}` : `Ida y vuelta · regreso el ${fechaCorta(v.fechaRegreso)}${llegada}`;
}
// Fechas de una salida: rango para viajes; día (y regreso si cambia de día) para eventos
export function fechasViaje(v) {
  if (!esTraslado(v)) return rangoFechas(v.fechaSalida, v.fechaRegreso);
  // en los eventos la fecha es la de salida; el regreso lo informa duracionViaje (así no se repite)
  return fechaMedia(v.fechaSalida);
}
export function diasHasta(iso) { return Math.round((aFecha(iso) - aFecha(hoyISO())) / 86400000); }
export const diaDelMes = (iso) => aFecha(iso).getDate();
export const mesCorto = (iso) => MESES_CORTOS[aFecha(iso).getMonth()];
// Edad cumplida en una fecha (por ejemplo, el día del viaje). null si no hay fecha de nacimiento.
export function edadEn(nacimiento, fecha = hoyISO()) {
  if (!nacimiento) return null;
  const [an, mn, dn] = String(nacimiento).slice(0, 10).split('-').map(Number);
  const [af, mf, df] = String(fecha).slice(0, 10).split('-').map(Number);
  return af - an - (mf < mn || (mf === mn && df < dn) ? 1 : 0);
}
