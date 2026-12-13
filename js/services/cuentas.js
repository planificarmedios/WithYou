// Cuenta corriente: cuotas (obligaciones) y pagos (dinero efectivamente recibido).
// Una cuota nunca se marca como pagada a mano: su estado sale de los pagos registrados.
// Los importes siempre van con su moneda; los totales se agrupan por moneda y nunca se suman entre sí.

import { db } from './db.js';
import { hoyISO, diasHasta } from '../components/format.js';

// Estados de reserva con deuda (ocupan lugar y tienen plan de cuotas)
export const RESERVA_ACTIVA = ['pre_reservado', 'confirmado'];
export const DIAS_POR_VENCER = 7;
export const MEDIOS_PAGO = ['Transferencia', 'Mercado Pago', 'Tarjeta de crédito', 'Tarjeta de débito', 'Efectivo'];

export const ESTADOS_CUOTA = {
  pagada: { texto: 'Pagada', clase: 'chip-mar', icono: 'circle-check' },
  vencida: { texto: 'Vencida', clase: 'chip-coral', icono: 'triangle-alert' },
  por_vencer: { texto: 'Por vencer', clase: 'chip-sol', icono: 'clock' },
  pendiente: { texto: 'Pendiente', clase: 'chip-gris', icono: 'calendar' },
  anulada: { texto: 'Sin efecto', clase: 'chip-gris', icono: 'minus' }
};

// Agrega a una cuota lo pagado, el saldo y su estado
export function estadoCuota(cuota, pagos, reserva, hoy = hoyISO()) {
  const pagado = pagos.filter((p) => p.cuotaId === cuota.id).reduce((a, p) => a + p.importe, 0);
  const saldo = Math.max(0, cuota.importe - pagado);
  let estado;
  if (saldo === 0) estado = 'pagada';
  else if (reserva && !RESERVA_ACTIVA.includes(reserva.estado)) estado = 'anulada';
  else if (cuota.vencimiento < hoy) estado = 'vencida';
  else if (diasHasta(cuota.vencimiento) <= DIAS_POR_VENCER) estado = 'por_vencer';
  else estado = 'pendiente';
  return { ...cuota, pagado, saldo, estado, parcial: pagado > 0 && saldo > 0, dias: diasHasta(cuota.vencimiento) };
}

// Resumen de una reserva a partir de sus cuotas ya calculadas
export function resumenCuotas(cuotas, moneda) {
  const vigentes = cuotas.filter((c) => c.estado !== 'anulada');
  const total = vigentes.reduce((a, c) => a + c.importe, 0);
  const pagado = cuotas.reduce((a, c) => a + c.pagado, 0);
  const vencido = vigentes.filter((c) => c.estado === 'vencida').reduce((a, c) => a + c.saldo, 0);
  const proxima = vigentes.filter((c) => c.saldo > 0).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento))[0] || null;
  return { moneda, total, pagado, saldo: Math.max(0, total - pagado), vencido, proxima, cuotasVencidas: vigentes.filter((c) => c.estado === 'vencida').length };
}

// Suma importes agrupados por moneda: { ARS: n, USD: n }
export function porMoneda(items, campo, moneda = (x) => x.moneda) {
  return items.reduce((t, x) => { const m = moneda(x) || 'ARS'; t[m] = (t[m] || 0) + (x[campo] || 0); return t; }, {});
}

// Índices para calcular muchas cuotas sin recorrer todo cada vez
function indices() {
  const pagosPorCuota = new Map();
  for (const p of db.todos('pagos')) { if (!pagosPorCuota.has(p.cuotaId)) pagosPorCuota.set(p.cuotaId, []); pagosPorCuota.get(p.cuotaId).push(p); }
  return {
    pagosPorCuota,
    reservas: new Map(db.todos('reservas').map((r) => [r.id, r])),
    pasajeros: new Map(db.todos('pasajeros').map((p) => [p.id, p])),
    viajes: new Map(db.todos('viajes').map((v) => [v.id, v]))
  };
}

export const cuentasService = {
  async cuotasDeReserva(reservaId) {
    const reserva = db.buscar('reservas', reservaId);
    const pagos = db.filtrar('pagos', (p) => p.reservaId === reservaId);
    return db.filtrar('cuotas', (c) => c.reservaId === reservaId).sort((a, b) => a.numero - b.numero).map((c) => estadoCuota(c, pagos, reserva));
  },

  async pagosDeReserva(reservaId) {
    const cuotas = new Map(db.filtrar('cuotas', (c) => c.reservaId === reservaId).map((c) => [c.id, c]));
    return db.filtrar('pagos', (p) => p.reservaId === reservaId).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((p) => ({ ...p, concepto: cuotas.get(p.cuotaId)?.concepto || '' }));
  },

  // Resumen de cada reserva (saldo, vencido, próxima cuota): Map reservaId → resumen
  async resumenes() {
    const ix = indices();
    const porReserva = new Map();
    for (const c of db.todos('cuotas')) {
      const r = ix.reservas.get(c.reservaId);
      if (!r) continue;
      if (!porReserva.has(r.id)) porReserva.set(r.id, []);
      porReserva.get(r.id).push(estadoCuota(c, ix.pagosPorCuota.get(c.id) || [], r));
    }
    const res = new Map();
    for (const [id, cuotas] of porReserva) res.set(id, resumenCuotas(cuotas, ix.reservas.get(id).moneda));
    return res;
  },

  // Cuotas con saldo de reservas activas, con pasajero y viaje (para «Pagos y cuotas» y el tablero)
  async cuotasAbiertas() {
    const ix = indices();
    const lista = [];
    for (const c of db.todos('cuotas')) {
      const r = ix.reservas.get(c.reservaId);
      if (!r || !RESERVA_ACTIVA.includes(r.estado)) continue;
      const q = estadoCuota(c, ix.pagosPorCuota.get(c.id) || [], r);
      if (q.saldo === 0) continue;
      const p = ix.pasajeros.get(r.pasajeroId), v = ix.viajes.get(r.viajeId);
      lista.push({ ...q, moneda: r.moneda, reserva: r, pasajero: p ? { id: p.id, nombre: `${p.nombre} ${p.apellido}`, telefono: p.telefono } : null, viaje: v ? { id: v.id, nombre: v.nombre, fechaSalida: v.fechaSalida } : null });
    }
    return lista.sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  },

  async pagosRegistrados() {
    const ix = indices();
    const cuotas = new Map(db.todos('cuotas').map((c) => [c.id, c]));
    return db.todos('pagos').map((pg) => {
      const r = ix.reservas.get(pg.reservaId); const p = r && ix.pasajeros.get(r.pasajeroId); const v = r && ix.viajes.get(r.viajeId);
      return { ...pg, moneda: r?.moneda || 'ARS', concepto: cuotas.get(pg.cuotaId)?.concepto || '', pasajero: p ? { id: p.id, nombre: `${p.nombre} ${p.apellido}` } : null, viaje: v ? { id: v.id, nombre: v.nombre } : null };
    }).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  },

  // Registra un pago imputado a una cuota. No admite pagar más que el saldo de la cuota.
  async registrarPago(datos) {
    const errores = {};
    const reserva = db.buscar('reservas', datos.reservaId);
    if (!reserva) throw new Error('La reserva no existe.');
    if (!RESERVA_ACTIVA.includes(reserva.estado)) throw new Error('Solo se registran pagos de reservas pre-reservadas o confirmadas.');
    const cuota = db.buscar('cuotas', datos.cuotaId);
    if (!cuota || cuota.reservaId !== reserva.id) errores.cuotaId = 'Elegí la cuota que se paga.';
    const importe = Math.round(Number(String(datos.importe).replace(/\./g, '').replace(',', '.')));
    const saldo = cuota ? estadoCuota(cuota, db.filtrar('pagos', (p) => p.cuotaId === cuota.id), reserva).saldo : 0;
    if (!importe || importe <= 0) errores.importe = 'Ingresá el importe recibido.';
    else if (cuota && importe > saldo) errores.importe = `No puede superar el saldo de la cuota (${saldo.toLocaleString('es-AR')}).`;
    if (!datos.fecha) errores.fecha = 'Indicá la fecha del pago.';
    else if (datos.fecha > hoyISO()) errores.fecha = 'No se registran pagos con fecha futura.';
    if (!MEDIOS_PAGO.includes(datos.medio)) errores.medio = 'Elegí el medio de pago.';
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    return db.insertar('pagos', {
      reservaId: reserva.id, cuotaId: cuota.id, fecha: datos.fecha, importe, medio: datos.medio,
      comprobante: (datos.comprobante || '').trim(), observaciones: (datos.observaciones || '').trim() || cuota.concepto
    });
  },

  // Borra un pago cargado por error (la cuota vuelve a quedar con saldo)
  async eliminarPago(id) { return db.eliminar('pagos', id); }
};
