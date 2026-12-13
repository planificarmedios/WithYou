// Formulario de pasajero (alta y edición) en una ventana. Avisa mientras se escribe si el DNI o el correo ya existen.

import { esc, ico, $ } from '../components/dom.js';
import { pasajerosService, ESTADOS_PASAJERO } from '../services/pasajeros.js';
import { reglasMenores, VINCULOS } from '../services/menores.js';
import { edadEn } from '../components/format.js';
import { formularioModal, campo, entrada, area, seleccion, opciones } from './comun.js';

// inicial: datos para precargar (por ejemplo, desde una consulta). Devuelve una promesa con el pasajero guardado (o null si se cancela).
export function abrirFormPasajero({ pasajero = null, inicial = {}, titulo } = {}) {
  const p = pasajero || inicial;
  const em = p.contactoEmergencia || {};
  const reps = p.representantes || [];
  const repCampos = (i) => { const r = reps[i - 1] || {}; return `
        ${campo(`rep${i}Nombre`, `Representante ${i}: nombre y apellido`, entrada(`rep${i}Nombre`, r.nombre, 'autocomplete="off"'), { opcional: true })}
        ${campo(`rep${i}Vinculo`, 'Vínculo', seleccion(`rep${i}Vinculo`, opciones(VINCULOS, r.vinculo || (i === 1 ? 'Madre' : 'Padre'))), { opcional: true })}
        ${campo(`rep${i}Telefono`, 'Teléfono', entrada(`rep${i}Telefono`, r.telefono, 'type="tel"'), { opcional: true })}
        ${campo(`rep${i}Dni`, 'DNI', entrada(`rep${i}Dni`, r.dni, 'inputmode="numeric" autocomplete="off"'), { opcional: true })}
        ${campo(`rep${i}Email`, 'Correo', entrada(`rep${i}Email`, r.email, 'type="email" autocomplete="off"'), { opcional: true })}
        <input type="hidden" name="rep${i}PasajeroId" value="${esc(r.pasajeroId || '')}">`; };
  return new Promise((resolver) => {
    let guardado = null;
    formularioModal({
      titulo: titulo || (pasajero ? 'Editar pasajero' : 'Nuevo pasajero'),
      subtitulo: 'Datos ficticios de demostración: no cargues información personal real.',
      aceptar: pasajero ? 'Guardar cambios' : 'Crear pasajero',
      cuerpo: `
        <div class="aviso-form alerta" data-duplicado hidden></div>
        ${campo('nombre', 'Nombre', entrada('nombre', p.nombre, 'autocomplete="off"'))}
        ${campo('apellido', 'Apellido', entrada('apellido', p.apellido, 'autocomplete="off"'))}
        ${campo('dni', 'DNI', entrada('dni', p.dni, 'inputmode="numeric" autocomplete="off" placeholder="Sin puntos"'), { opcional: true })}
        ${campo('fechaNacimiento', 'Fecha de nacimiento', entrada('fechaNacimiento', p.fechaNacimiento, 'type="date"'), { opcional: true })}
        ${campo('telefono', 'Teléfono', entrada('telefono', p.telefono, 'type="tel" placeholder="11 5555-0000"'))}
        ${campo('email', 'Correo electrónico', entrada('email', p.email, 'type="email" autocomplete="off"'))}
        ${campo('domicilio', 'Domicilio', entrada('domicilio', p.domicilio), { opcional: true })}
        ${campo('localidad', 'Localidad', entrada('localidad', p.localidad), { opcional: true })}
        ${campo('provincia', 'Provincia', entrada('provincia', p.provincia), { opcional: true })}
        ${campo('estado', 'Situación', seleccion('estado', opciones(Object.entries(ESTADOS_PASAJERO).map(([k, e]) => [k, e.texto]), p.estado || 'interesado')), { ayuda: 'Pasa a «Cliente» solo al tomar un lugar en un viaje.' })}
        <h3 class="form-seccion">Representantes <small class="texto-suave">· padre, madre o tutor de los menores de edad</small></h3>
        <div class="aviso-form" data-aviso-menor hidden></div>
        ${repCampos(1)}
        <details class="form-mas" ${reps[1] ? 'open' : ''}><summary>Segundo representante</summary><div class="form-grilla-interna">${repCampos(2)}</div></details>
        <h3 class="form-seccion">Contacto de emergencia</h3>
        ${campo('emergenciaNombre', 'Nombre', entrada('emergenciaNombre', em.nombre), { opcional: true })}
        ${campo('emergenciaTelefono', 'Teléfono', entrada('emergenciaTelefono', em.telefono, 'type="tel"'), { opcional: true })}
        ${campo('emergenciaVinculo', 'Vínculo', entrada('emergenciaVinculo', em.vinculo, 'placeholder="Pareja, hijo/a, amigo/a…"'), { opcional: true })}
        ${campo('observaciones', 'Observaciones', area('observaciones', p.observaciones, 'rows="2"'), { ancho: true, opcional: true, ayuda: 'Preferencias, dieta, movilidad…' })}`,
      alAbrir(form) {
        const aviso = $('[data-duplicado]', form);
        const revisar = async () => {
          const dup = await pasajerosService.duplicados({ dni: form.elements.dni.value, email: form.elements.email.value }, pasajero?.id || null);
          aviso.hidden = !dup.length;
          if (dup.length) aviso.innerHTML = `${ico('triangle-alert')}<span>Ya existe <a href="#/admin/pasajeros/${esc(dup[0].id)}">${esc(dup[0].nombre)} ${esc(dup[0].apellido)}</a> con ese DNI o correo. No se puede duplicar.</span>`;
        };
        // aviso de menor de edad: los representantes son obligatorios para que pueda viajar
        const avisoMenor = $('[data-aviso-menor]', form);
        const menor = () => {
          const edad = edadEn(form.elements.fechaNacimiento.value);
          const m = edad !== null && edad < reglasMenores().edadMayoria;
          avisoMenor.hidden = !m;
          if (m) avisoMenor.innerHTML = `${ico('baby')}<span>Tiene <strong>${edad} años</strong>: es menor de edad. Cargá al menos un representante con teléfono; la edad que cuenta para cada viaje es la del día de la salida.</span>`;
        };
        form.elements.fechaNacimiento.addEventListener('input', menor); menor();
        form.elements.dni.addEventListener('change', revisar);
        form.elements.email.addEventListener('change', revisar);
        aviso.addEventListener('click', (e) => { if (e.target.closest('a')) form.closest('.modal-fondo')?.querySelector('[data-cerrar]')?.click(); });
      },
      async alEnviar(datos) {
        guardado = pasajero ? await pasajerosService.actualizar(pasajero.id, datos) : await pasajerosService.crear(datos);
        return guardado;
      },
      alCerrar: () => resolver(guardado),
      exito: (r) => (pasajero ? `Datos de ${r.nombre} ${r.apellido} guardados` : `${r.nombre} ${r.apellido} quedó en la base de pasajeros`)
    });
  });
}
