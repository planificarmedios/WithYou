// Configuración general: datos de la agencia (los usa el sitio público) y datos de la demostración.

import { crear, esc, ico, $, leerFormulario, mostrarErrores } from '../components/dom.js';
import { fechaNumerica } from '../components/format.js';
import { avisar, confirmar } from '../components/ui.js';
import { contenidoService } from '../services/contenido.js';
import { respaldoService } from '../services/respaldo.js';
import { menoresService } from '../services/menores.js';
import { inscripcionesService, PLANTILLAS_DEFECTO, VARIABLES_MENSAJE } from '../services/inscripciones.js';
import { cabecera, campo, entrada, area, nombreArchivo } from './comun.js';

const casilla = (nombre, texto, valor, ayuda = '') => `<label class="casilla-regla"><input type="checkbox" name="${nombre}" ${valor ? 'checked' : ''}><span><strong>${esc(texto)}</strong>${ayuda ? `<small>${esc(ayuda)}</small>` : ''}</span></label>`;

const NOMBRES = { viajes: 'viajes', pasajeros: 'pasajeros', reservas: 'reservas', cuotas: 'cuotas', pagos: 'pagos', documentos: 'documentos', promociones: 'promociones', consultas: 'consultas', paginas: 'páginas', comunicaciones: 'mensajes' };

export async function render(ctx) {
  const a = await contenidoService.agencia();
  const r = respaldoService.resumen();
  const rm = menoresService.reglas();
  const plantillas = inscripcionesService.plantillas();
  const el = crear(`<div>
    ${cabecera({ titulo: 'Configuración', subtitulo: 'Datos de la agencia que se muestran en el sitio público y manejo de los datos de la demostración.' })}
    <div class="config-grilla">
      <form class="panel adm-form" data-agencia novalidate>
        <div class="panel-cabecera"><h2>${ico('landmark')}Datos de la agencia</h2></div>
        <div class="panel-cuerpo"><div class="grilla-form">
          ${campo('nombre', 'Nombre comercial', entrada('nombre', a.nombre))}
          ${campo('razonSocial', 'Razón social', entrada('razonSocial', a.razonSocial))}
          ${campo('lema', 'Lema', entrada('lema', a.lema), { ancho: true, opcional: true })}
          ${campo('telefono', 'Teléfono', entrada('telefono', a.telefono, 'type="tel"'))}
          ${campo('whatsapp', 'WhatsApp', entrada('whatsapp', a.whatsapp, 'type="tel"'), { ayuda: 'Con código de país y de área. En la demostración es ficticio.' })}
          ${campo('email', 'Correo', entrada('email', a.email, 'type="email"'))}
          ${campo('horarios', 'Horarios de atención', entrada('horarios', a.horarios), { opcional: true })}
          ${campo('direccion', 'Dirección', entrada('direccion', a.direccion), { ancho: true })}
          ${campo('legajo', 'Legajo / habilitación', entrada('legajo', a.legajo), { ancho: true, opcional: true })}
          ${campo('whatsappMensaje', 'Mensaje inicial de WhatsApp', area('whatsappMensaje', a.whatsappMensaje, 'rows="2"'), { ancho: true, opcional: true, ayuda: 'Texto que se precarga cuando alguien toca «Escribinos por WhatsApp».' })}
        </div><div class="adm-form-error" role="alert" hidden></div></div>
        <div class="modal-pie" style="padding-top:0"><a class="btn btn-borde" href="#/sitio/contacto">${ico('eye')}Ver en el sitio</a><button type="submit" class="btn btn-marca">${ico('check')}Guardar</button></div>
      </form>
      <div class="adm-columna">
        <form class="panel adm-form" data-reglas novalidate>
          <div class="panel-cabecera"><h2>${ico('baby')}Reglas para menores</h2></div>
          <div class="panel-cuerpo"><div class="grilla-form">
            ${campo('edadMayoria', 'Mayoría de edad', entrada('edadMayoria', rm.edadMayoria, 'type="number" min="16" max="21"'), { ayuda: 'Se cuenta la edad el día de la salida.' })}
            ${campo('edadSinAdulto', 'Viaja sin adulto desde', entrada('edadSinAdulto', rm.edadSinAdulto, 'type="number" min="0" max="21"'), { ayuda: 'Más chicos: con un adulto anotado en la salida.' })}
            ${campo('diasLimiteAutorizacion', 'Plazo de la autorización (días antes)', entrada('diasLimiteAutorizacion', rm.diasLimiteAutorizacion, 'type="number" min="0" max="60"'), { ancho: true })}
            <div class="campo ancho-total pila-casillas">
              ${casilla('exigirRepresentante', 'Pedir un representante con teléfono', rm.exigirRepresentante)}
              ${casilla('exigirAutorizacion', 'Pedir autorización de viaje firmada', rm.exigirAutorizacion)}
              ${casilla('autorizacionConRepresentante', 'Pedirla aunque viaje con su representante', rm.autorizacionConRepresentante, 'Si no se marca, el menor que viaja con su madre, padre o tutor no la necesita.')}
              ${casilla('aceptarPeriodo', 'Aceptar autorizaciones por período', rm.aceptarPeriodo, 'Una sola autorización cubre todas las salidas entre dos fechas.')}
              ${casilla('exigirDocumento', 'Pedir el documento del menor aprobado', rm.exigirDocumento)}
            </div>
          </div><div class="adm-form-error" role="alert" hidden></div></div>
          <div class="modal-pie" style="padding-top:0"><button type="submit" class="btn btn-marca">${ico('check')}Guardar reglas</button></div>
        </form>
        <section class="panel">
          <div class="panel-cabecera"><h2>${ico('clipboard-list')}Datos de la demostración</h2></div>
          <div class="panel-cuerpo pila">
            <p class="texto-chico texto-suave" style="margin:0">${r.persistente ? 'Todo se guarda en este navegador (almacenamiento local).' : 'Este navegador no permite guardar: los cambios se pierden al cerrar.'}${r.instalado ? ` Instalados el ${fechaNumerica(r.instalado)}${r.restaurado ? ' (restaurados)' : ''}.` : ''}</p>
            <div class="cantidades">${Object.entries(r.cantidades).map(([k, n]) => `<div><b>${n}</b><span>${esc(NOMBRES[k] || k)}</span></div>`).join('')}</div>
            <button type="button" class="btn btn-borde" data-exportar>${ico('download')}Descargar respaldo (JSON)</button>
            <label class="btn btn-borde" style="cursor:pointer">${ico('upload')}Cargar un respaldo<input type="file" accept="application/json,.json" data-importar hidden></label>
            <button type="button" class="btn btn-peligro" data-restaurar>${ico('rotate-ccw')}Volver a los datos iniciales</button>
          </div>
          <p class="panel-nota">${ico('shield-check')}Todos los datos son ficticios. No cargues información personal real.</p>
        </section>
        <section class="panel">
          <div class="panel-cabecera"><h2>${ico('lock')}Acceso</h2></div>
          <div class="panel-cuerpo"><p class="texto-chico" style="margin:0">Los perfiles de esta demostración son de prueba y no tienen seguridad real: las claves se comparan en el navegador. En producción (etapa 7) el ingreso se hace en un servidor, con contraseñas protegidas.</p></div>
        </section>
      </div>
    </div>
    <form class="panel adm-form plantillas-menores" data-plantillas novalidate>
      <div class="panel-cabecera"><h2>${ico('message-circle')}Mensajes al responsable (salidas para menores)</h2></div>
      <div class="panel-cuerpo">
        <p class="texto-chico texto-suave" style="margin-top:0">Se usan desde la ficha de la salida y de cada reserva: se revisan y se pueden editar antes de abrir WhatsApp. Variables: ${VARIABLES_MENSAJE.map((v) => `<code>{${v}}</code>`).join(' ')}.</p>
        <p class="aviso-form">${ico('shield-check')}<span>Nunca escribas DNI, datos médicos ni otros datos sensibles en un mensaje: el texto viaja en el enlace de WhatsApp.</span></p>
        <div class="grilla-form">
          ${Object.entries(plantillas).map(([k, p]) => campo(k, p.titulo, area(k, p.texto, 'rows="5"'), { ancho: true, ayuda: p.texto === PLANTILLAS_DEFECTO[k].texto ? 'Texto original.' : 'Texto modificado por la agencia.' })).join('')}
        </div>
        <div class="adm-form-error" role="alert" hidden></div>
      </div>
      <div class="modal-pie" style="padding-top:0"><button type="button" class="btn btn-borde" data-plantillas-original>${ico('rotate-ccw')}Volver a los textos originales</button><button type="submit" class="btn btn-marca">${ico('check')}Guardar mensajes</button></div>
    </form>
  </div>`);

  const formPlantillas = $('[data-plantillas]', el);
  formPlantillas.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = $('.adm-form-error', formPlantillas); error.hidden = true; mostrarErrores(formPlantillas, {});
    try { await inscripcionesService.guardarPlantillas(leerFormulario(formPlantillas)); avisar('Mensajes guardados', 'Se usan en los próximos mensajes al responsable.'); }
    catch (err) { if (err.errores) mostrarErrores(formPlantillas, err.errores); error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false; }
  });
  $('[data-plantillas-original]', el).addEventListener('click', () => {
    Object.entries(PLANTILLAS_DEFECTO).forEach(([k, p]) => { formPlantillas.elements[k].value = p.texto; });
    avisar('Textos originales cargados', 'Tocá «Guardar mensajes» para aplicarlos.', 'info');
  });

  const form = $('[data-agencia]', el);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = $('.adm-form-error', form); error.hidden = true; mostrarErrores(form, {});
    try { await contenidoService.guardarAgencia(leerFormulario(form)); avisar('Datos de la agencia guardados', 'El sitio público ya los muestra.'); }
    catch (err) { if (err.errores) mostrarErrores(form, err.errores); error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false; }
  });
  $('[data-reglas]', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const nuevas = menoresService.guardarReglas(leerFormulario(e.target));
    e.target.elements.edadSinAdulto.value = nuevas.edadSinAdulto; e.target.elements.edadMayoria.value = nuevas.edadMayoria; e.target.elements.diasLimiteAutorizacion.value = nuevas.diasLimiteAutorizacion;
    avisar('Reglas para menores guardadas', 'Se aplican a todas las reservas, también a las existentes.');
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-exportar]')) {
      const a2 = document.createElement('a');
      a2.href = URL.createObjectURL(new Blob([respaldoService.exportar()], { type: 'application/json' }));
      a2.download = nombreArchivo('withyou-respaldo') + '.json';
      document.body.appendChild(a2); a2.click(); a2.remove();
      setTimeout(() => URL.revokeObjectURL(a2.href), 1000);
      avisar('Respaldo descargado');
    }
    if (e.target.closest('[data-restaurar]')) {
      if (!(await confirmar({ titulo: 'Volver a los datos iniciales', texto: 'Se borran todos los cambios hechos en este navegador (reservas, pagos, pasajeros, viajes…) y se cargan los datos de demostración originales.', aceptar: 'Restaurar', peligro: true }))) return;
      await respaldoService.restaurar(); avisar('Datos restaurados'); ctx.navegar('/admin', { reemplazar: true });
    }
  });
  $('[data-importar]', el).addEventListener('change', async (e) => {
    const archivo = e.target.files[0]; e.target.value = '';
    if (!archivo) return;
    if (!(await confirmar({ titulo: 'Cargar el respaldo', texto: `Se reemplazan todos los datos de este navegador por los de «${archivo.name}».`, aceptar: 'Cargar', peligro: true }))) return;
    try { await respaldoService.importar(await archivo.text()); avisar('Respaldo cargado'); ctx.navegar('/admin', { reemplazar: true }); }
    catch (err) { avisar('No se pudo cargar el respaldo', err.message, 'error'); }
  });
  return el;
}
