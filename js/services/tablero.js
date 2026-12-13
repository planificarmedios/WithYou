// Tablero de Administración: indicadores y «Requiere atención».
// Solo lee: calcula todo con los servicios de dominio, sin guardar nada.
// Muchas de estas situaciones las convierte en tareas de WhatsApp el motor de reglas (Comunicaciones).

import { db } from './db.js';
import { hoyISO, diasHasta, sumarDias } from '../components/format.js';
import { viajesService } from './viajes.js';
import { cuentasService, porMoneda, RESERVA_ACTIVA, DIAS_POR_VENCER } from './cuentas.js';
import { documentosService, DOC_A_CORREGIR } from './documentos.js';
import { menoresService } from './menores.js';
import { promocionesService, vigencia } from './promociones.js';
import { comunicacionesService } from './comunicaciones.js';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const tableroService = {
  async datos() {
    const hoy = hoyISO();
    const [viajes, cuotas, docs, promos, menores] = await Promise.all([viajesService.listarAdmin(), cuentasService.cuotasAbiertas(), documentosService.listar(), promocionesService.listarAdmin(), menoresService.pendientes()]);
    const reservas = db.todos('reservas');
    const activas = reservas.filter((r) => RESERVA_ACTIVA.includes(r.estado));
    const publicados = viajes.filter((v) => v.estado === 'publicado' && v.fechaSalida >= hoy);
    const vencidas = cuotas.filter((c) => c.estado === 'vencida');
    const porVencer = cuotas.filter((c) => c.estado === 'por_vencer');
    const docsAlerta = docs.filter((d) => d.alerta);
    const consultasNuevas = db.filtrar('consultas', (c) => c.estado === 'nueva');
    const pendientesSenia = reservas.filter((r) => r.estado === 'pendiente');
    const promosVigentes = promos.filter((p) => p.vigencia.clave === 'vigente');

    const indicadores = {
      viajesPublicados: publicados.length,
      reservasActivas: activas.length,
      pendientesSenia: pendientesSenia.length,
      pasajeros: db.filtrar('pasajeros', (p) => p.estado !== 'inactivo').length,
      aCobrar: porMoneda(cuotas, 'saldo'),
      vencido: porMoneda(vencidas, 'saldo'),
      cuotasVencidas: vencidas.length,
      cuotasPorVencer: porVencer.length,
      porVencerImporte: porMoneda(porVencer, 'saldo'),
      documentacion: docsAlerta.length,
      docsObservados: docs.filter((d) => DOC_A_CORREGIR.includes(d.estado)).length,
      menoresPendientes: menores.length,
      promociones: promosVigentes.length,
      consultas: consultasNuevas.length
    };

    // Requiere atención: de lo más urgente a lo informativo
    const alertas = [];
    const salenPronto = publicados.filter((v) => diasHasta(v.fechaSalida) <= 7);
    for (const v of salenPronto) {
      const sinVerificar = docs.filter((d) => d.viaje?.id === v.id && d.estado !== 'verificada').length;
      alertas.push({ nivel: sinVerificar ? 'alta' : 'media', icono: 'plane', titulo: `«${v.nombre}» sale en ${plural(diasHasta(v.fechaSalida), 'día', 'días')}`, texto: sinVerificar ? `${plural(sinVerificar, 'documento sin verificar', 'documentos sin verificar')} del grupo.` : 'Documentación del grupo completa.', enlace: `#/admin/viajes/${v.id}` });
    }
    // comunicaciones: avisos administrativos para Natalia y tareas abiertas
    const com = comunicacionesService.resumen();
    const avisosNatalia = (await comunicacionesService.listar()).filter((t) => t.canal === 'interno' && t.abierta);
    for (const a of avisosNatalia) alertas.push({ nivel: a.prioridad === 'alta' ? 'alta' : 'media', icono: 'wrench', titulo: a.motivo, texto: a.texto, enlace: '#/admin/comunicaciones?vista=mantenimiento' });
    if (com.abiertas - com.administrativas) alertas.push({ nivel: com.alta ? 'alta' : 'media', icono: 'send', titulo: `${plural(com.abiertas - com.administrativas, 'comunicación para hacer', 'comunicaciones para hacer')}`, texto: `${com.alta ? `${plural(com.alta, 'de prioridad alta', 'de prioridad alta')}. ` : ''}${com.sinConfirmar ? `${plural(com.sinConfirmar, 'WhatsApp abierto sin confirmar', 'WhatsApp abiertos sin confirmar')}.` : 'Revisar y enviar por WhatsApp.'}`, enlace: '#/admin/comunicaciones' });
    const menoresCriticos = menores.filter((m) => m.critico);
    if (menoresCriticos.length) alertas.push({ nivel: 'alta', icono: 'baby', titulo: menoresCriticos.length === 1 ? `${menoresCriticos[0].pasajero?.nombre} ${menoresCriticos[0].pasajero?.apellido} no puede viajar todavía` : `${menoresCriticos.length} menores no pueden viajar todavía`, texto: menoresCriticos.slice(0, 2).map((m) => `${m.pasajero?.nombre} ${m.pasajero?.apellido} (${m.viaje.nombre}): ${m.faltan.filter((q) => q.critico).map((q) => q.texto.toLowerCase()).join(', ')}`).join(' · ') + (menoresCriticos.length > 2 ? '…' : ''), enlace: `#/admin/reservas/${menoresCriticos[0].reserva.id}` });
    const menoresFaltan = menores.filter((m) => !m.critico);
    if (menoresFaltan.length) alertas.push({ nivel: 'media', icono: 'baby', titulo: `${plural(menoresFaltan.length, 'menor con requisitos pendientes', 'menores con requisitos pendientes')}`, texto: 'Autorizaciones, representantes o documentos para las próximas salidas.', enlace: '#/admin/documentacion?vista=menores' });
    if (vencidas.length) alertas.push({ nivel: 'alta', icono: 'triangle-alert', titulo: `${plural(vencidas.length, 'cuota vencida', 'cuotas vencidas')} sin pagar`, texto: `De ${plural(new Set(vencidas.map((c) => c.reserva.id)).size, 'reserva', 'reservas')}.`, enlace: '#/admin/pagos?vista=vencidas', importes: indicadores.vencido });
    const vencidosDoc = docsAlerta.filter((d) => d.alerta === 'vencida');
    if (vencidosDoc.length) alertas.push({ nivel: 'alta', icono: 'file-text', titulo: `${plural(vencidosDoc.length, 'documento', 'documentos')} fuera de la fecha límite`, texto: 'Pasó la fecha límite de presentación y no están verificados.', enlace: '#/admin/documentacion?alerta=vencida' });
    if (porVencer.length) alertas.push({ nivel: 'media', icono: 'clock', titulo: `${plural(porVencer.length, 'cuota vence', 'cuotas vencen')} en los próximos ${DIAS_POR_VENCER} días`, texto: porVencer.slice(0, 2).map((c) => `${c.pasajero?.nombre} (${c.viaje?.nombre})`).join(', ') + (porVencer.length > 2 ? '…' : ''), enlace: '#/admin/pagos?vista=por_vencer', importes: indicadores.porVencerImporte });
    const proximosDoc = docsAlerta.filter((d) => d.alerta === 'proxima');
    if (proximosDoc.length) alertas.push({ nivel: 'media', icono: 'file-text', titulo: `${plural(proximosDoc.length, 'documento vence', 'documentos vencen')} pronto`, texto: 'La fecha límite de presentación es en los próximos 15 días.', enlace: '#/admin/documentacion?alerta=proxima' });
    if (indicadores.docsObservados) alertas.push({ nivel: 'media', icono: 'triangle-alert', titulo: `${plural(indicadores.docsObservados, 'documento para corregir', 'documentos para corregir')}`, texto: 'Observados, rechazados o vencidos: el pasajero tiene que volver a enviarlos.', enlace: '#/admin/documentacion?estado=observada' });
    const seniaVieja = pendientesSenia.filter((r) => r.fecha <= sumarDias(hoy, -7));
    if (seniaVieja.length) alertas.push({ nivel: 'media', icono: 'wallet', titulo: `${plural(seniaVieja.length, 'reserva espera', 'reservas esperan')} la seña hace más de una semana`, texto: 'No ocupan lugar hasta que se registre la seña.', enlace: '#/admin/reservas?estado=pendiente' });
    if (consultasNuevas.length) alertas.push({ nivel: 'baja', icono: 'message-circle', titulo: `${plural(consultasNuevas.length, 'consulta nueva', 'consultas nuevas')} del sitio`, texto: 'Todavía sin responder.', enlace: '#/admin/consultas' });
    const ultimos = publicados.filter((v) => v.disponibilidad.nivel === 'ultimos');
    if (ultimos.length) alertas.push({ nivel: 'baja', icono: 'sparkles', titulo: `${plural(ultimos.length, 'viaje con', 'viajes con')} últimos lugares`, texto: ultimos.map((v) => v.nombre).join(', '), enlace: '#/admin/viajes' });
    const promosTerminan = promosVigentes.filter((p) => diasHasta(p.fin) <= 7);
    if (promosTerminan.length) alertas.push({ nivel: 'baja', icono: 'badge-percent', titulo: `${plural(promosTerminan.length, 'promoción termina', 'promociones terminan')} esta semana`, texto: promosTerminan.map((p) => p.titulo).join(', '), enlace: '#/admin/promociones' });

    const proximasSalidas = publicados.slice(0, 6).map((v) => ({ ...v, dias: diasHasta(v.fechaSalida), docsPendientes: docs.filter((d) => d.viaje?.id === v.id && d.estado !== 'verificada').length }));
    const agenda = db.filtrar('eventos', (e) => e.fecha >= hoy && e.fecha <= sumarDias(hoy, 45)).sort((a, b) => a.fecha.localeCompare(b.fecha));
    return { indicadores, alertas, proximasSalidas, agenda, menores: menores.slice(0, 6), porVencer: porVencer.slice(0, 6), consultas: consultasNuevas.slice(0, 5), promociones: promosVigentes };
  }
};

export { vigencia };
