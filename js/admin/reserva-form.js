// Nueva reserva: pasajero + viaje + estado inicial + plan de cuotas (con vista previa del plan).

import { esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, hoyISO } from '../components/format.js';
import { db } from '../services/db.js';
import { viajesService } from '../services/viajes.js';
import { reservasService, ESTADOS_RESERVA } from '../services/reservas.js';
import { RESERVA_ACTIVA } from '../services/cuentas.js';
import { menoresService, reglasMenores, edadAlViajar, esMenor } from '../services/menores.js';
import { formularioModal, campo, entrada, area, seleccion, opciones } from './comun.js';

export async function abrirNuevaReserva({ pasajeroId = '', viajeId = '' } = {}) {
  const hoy = hoyISO();
  const viajes = (await viajesService.listarAdmin()).filter((v) => !['borrador', 'finalizado'].includes(v.estado) && v.fechaSalida >= hoy);
  const pasajeros = db.todos('pasajeros').filter((p) => p.estado !== 'inactivo').sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'));
  return new Promise((resolver) => {
    let creada = null;
    formularioModal({
      titulo: 'Nueva reserva',
      subtitulo: 'Solo «Pre-reservado» y «Confirmado» ocupan lugar y generan el plan de cuotas.',
      aceptar: 'Crear reserva',
      cuerpo: `
        ${campo('pasajeroId', 'Pasajero', seleccion('pasajeroId', opciones(pasajeros.map((p) => [p.id, `${p.apellido}, ${p.nombre}${p.dni ? ' · DNI ' + p.dni : ''}`]), pasajeroId, 'Elegí el pasajero…')), { ancho: true, ayuda: '¿No está en la lista? Cargalo primero en Pasajeros.' })}
        ${campo('viajeId', 'Viaje o traslado', seleccion('viajeId', opciones(viajes.map((v) => [v.id, `${v.modalidad === 'evento' ? 'Evento · ' : v.modalidad === 'menores' ? 'Menores · ' : ''}${v.nombre} · ${fechaNumerica(v.fechaSalida)} · ${v.disponibilidad.libres} libres${v.inscripcionesAbiertas === false || v.estado === 'suspendido' ? ' · cerrado' : ''}`]), viajeId, 'Elegí el viaje…')), { ancho: true })}
        <div class="aviso-form" data-info-viaje hidden></div>
        <div class="campo-grupo" data-punto hidden>${campo('puntoEncuentro', 'Punto de subida', seleccion('puntoEncuentro', ''), { ancho: true, ayuda: 'Dónde sube el pasajero en Mar del Plata (se usa en el control de embarque).' })}</div>
        <div class="aviso-form menor" data-menor hidden></div>
        <div class="campo-grupo" data-responsable hidden>${campo('responsableId', 'Viaja con', seleccion('responsableId', ''), { ancho: true })}</div>
        ${campo('estado', 'Estado inicial', seleccion('estado', opciones(Object.entries(ESTADOS_RESERVA).filter(([k]) => k !== 'cancelado').map(([k, e]) => [k, e.texto]), 'pre_reservado')))}
        ${campo('importe', 'Importe', entrada('importe', '', 'type="number" min="1" step="1" inputmode="numeric"'), { ayuda: 'Se completa con el precio (o el precio promocional) del viaje.' })}
        ${campo('senia', 'Seña (%)', entrada('senia', 30, 'type="number" min="0" max="100" step="5"'))}
        ${campo('cuotas', 'Cuotas del saldo', entrada('cuotas', 3, 'type="number" min="1" max="12" step="1"'), { ayuda: 'Mensuales; la última vence antes de la fecha límite de pago de la salida (30 días antes en los viajes turísticos).' })}
        <div class="plan-previa" data-plan hidden></div>
        ${campo('observaciones', 'Observaciones', area('observaciones', '', 'rows="2"'), { ancho: true, opcional: true })}`,
      alAbrir(form) {
        const info = $('[data-info-viaje]', form);
        const plan = $('[data-plan]', form);
        let importeTocado = false;
        form.elements.importe.addEventListener('input', () => { importeTocado = true; previa(); });
        const cajaMenor = $('[data-menor]', form), cajaResp = $('[data-responsable]', form), cajaPunto = $('[data-punto]', form);
        const selResp = form.elements.responsableId, selPunto = form.elements.puntoEncuentro;
        let claveMenor = '';
        async function menor() {
          const v = viajes.find((x) => x.id === form.elements.viajeId.value);
          const p = pasajeros.find((x) => x.id === form.elements.pasajeroId.value);
          // punto de subida: solo en los traslados a eventos
          const puntos = ['evento', 'menores'].includes(v?.modalidad) ? v.puntosEncuentro || [] : [];
          cajaPunto.hidden = !puntos.length;
          if (puntos.length && selPunto.dataset.viaje !== v.id) { selPunto.innerHTML = opciones(puntos.map((x) => [x.lugar, `${x.hora} h · ${x.lugar}`]), puntos[0].lugar); selPunto.dataset.viaje = v.id; selPunto._dsp?.refrescar(); }
          if (!puntos.length) { selPunto.innerHTML = ''; selPunto.dataset.viaje = ''; }
          const reglas = reglasMenores();
          const edad = v && p ? edadAlViajar(p, v) : null;
          const esM = esMenor(edad, reglas);
          cajaMenor.hidden = !esM; cajaResp.hidden = !esM;
          if (!esM) { selResp.innerHTML = ''; claveMenor = ''; return; }
          const clave = v.id + p.id;
          if (clave !== claveMenor) {
            claveMenor = clave;
            const adultos = await menoresService.acompanantesPosibles(v.id, p.id);
            const reps = new Set((p.representantes || []).map((r) => r.pasajeroId).filter(Boolean));
            const sinAdulto = edad >= reglas.edadSinAdulto;
            const sugerido = adultos.find((a) => reps.has(a.id))?.id || '';
            selResp.innerHTML = (sinAdulto ? '<option value="">Sin adulto acompañante (a cargo del coordinador)</option>' : '<option value="">Elegí al adulto que lo acompaña…</option>')
              + adultos.map((a) => `<option value="${esc(a.id)}" ${a.id === sugerido ? 'selected' : ''}>${esc(`${a.apellido}, ${a.nombre}`)}${reps.has(a.id) ? ' · representante' : ''}</option>`).join('');
            selResp._dsp?.refrescar();
            const sinReps = !(p.representantes || []).some((r) => r.telefono);
            cajaMenor.innerHTML = `${ico('baby')}<span><strong>${esc(p.nombre)} tiene ${edad} años el día de la salida.</strong> ${sinAdulto ? `Puede viajar sin un adulto, con la autorización de un representante.` : `Al ser menor de ${reglas.edadSinAdulto} años, tiene que viajar con un adulto anotado en la misma salida.${adultos.length ? '' : ' Todavía no hay adultos anotados: podés crear la reserva y asignarlo después.'}`}${reglas.exigirAutorizacion ? ' Se pide la autorización de viaje (salvo que viaje con su representante).' : ''}${sinReps ? ' <b>Falta cargar sus representantes en la ficha.</b>' : ''}</span>`;
          }
        }
        form.elements.pasajeroId.addEventListener('change', menor);
        form.elements.viajeId.addEventListener('change', menor);
        menor();
        function previa() {
          const v = viajes.find((x) => x.id === form.elements.viajeId.value);
          const ocupa = RESERVA_ACTIVA.includes(form.elements.estado.value);
          if (!v) { info.hidden = true; plan.hidden = true; return; }
          const precio = reservasService.precioPara(v);
          if (!importeTocado) form.elements.importe.value = precio.importe;
          info.hidden = false;
          info.className = 'aviso-form' + (v.disponibilidad.libres === 0 || v.inscripcionesAbiertas === false || v.estado === 'suspendido' ? ' alerta' : '');
          info.innerHTML = `${ico(precio.promocion ? 'badge-percent' : 'info')}<span><strong>${esc(v.nombre)}</strong>: ${dinero(v.precio, v.moneda)}${precio.promocion ? ` · con «${esc(precio.promocion.titulo)}» queda en <strong>${dinero(precio.importe, v.moneda)}</strong>` : ''}. ${v.disponibilidad.libres} de ${v.cupos} lugares libres.${v.inscripcionesAbiertas === false || v.estado === 'suspendido' ? ' Inscripciones cerradas: solo se puede registrar como consulta o pendiente.' : ''}</span>`;
          const importe = Number(form.elements.importe.value);
          if (!ocupa || !(importe > 0)) { plan.hidden = false; plan.innerHTML = `<table><caption>Sin plan de cuotas</caption><tbody><tr><td>${ocupa ? 'Ingresá el importe para ver el plan.' : `«${esc(ESTADOS_RESERVA[form.elements.estado.value].texto)}» no ocupa lugar ni genera cuotas. Se generan al pre-reservar o confirmar.`}</td></tr></tbody></table>`; return; }
          const lista = reservasService.previsualizarPlan(v, importe, { senia: Number(form.elements.senia.value), cuotas: Number(form.elements.cuotas.value) });
          plan.hidden = false;
          plan.innerHTML = `<table><caption>Plan de pagos (${v.moneda === 'USD' ? 'en dólares' : 'en pesos'})</caption><thead><tr><th>Concepto</th><th>Vence</th><th>Importe</th></tr></thead><tbody>${lista.map((c) => `<tr><td>${esc(c.concepto)}</td><td>${fechaNumerica(c.vencimiento)}</td><td class="monto">${dinero(c.importe, v.moneda)}</td></tr>`).join('')}</tbody></table>`;
        }
        ['viajeId', 'estado', 'senia', 'cuotas'].forEach((n) => form.elements[n].addEventListener('input', previa));
        form.elements.viajeId.addEventListener('change', () => { importeTocado = false; previa(); });
        previa();
      },
      async alEnviar(datos) { creada = await reservasService.crear(datos); return creada; },
      alCerrar: () => resolver(creada),
      exito: (r) => `Reserva ${r.id} creada`
    });
  });
}
