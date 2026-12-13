// Alta y edición de un viaje o traslado. Las salidas nuevas empiezan como borrador; se publican desde la ficha.
// Dos modalidades con el mismo formulario: traslado a evento (horarios y puntos de encuentro) y viaje turístico
// (alojamiento e itinerario por día). Cada una muestra solo sus campos.

import { imagen } from '../config.js';
import { crear, esc, ico, $, $$, leerFormulario, mostrarErrores } from '../components/dom.js';
import { avisar } from '../components/ui.js';
import { viajesService, MODALIDADES, ENTRADA, modalidadDe } from '../services/viajes.js';
import { ACOMPANAMIENTO, configMenores } from '../services/inscripciones.js';
import { sumarDias } from '../components/format.js';
import { contenidoService } from '../services/contenido.js';
import { cabecera, campo, entrada, area, seleccion, opciones } from './comun.js';
import { mejorarSelects } from '../components/desplegable.js';

const modalidadCategoria = (c) => (MODALIDADES[c.modalidad] ? c.modalidad : 'turismo');
// Textos que cambian según la modalidad (los campos del evento sirven también para la actividad de una salida para menores)
const TEXTOS = {
  evento: { destino: 'Ciudad del evento', eventoNombre: 'Evento', eventoLugar: 'Lugar del evento', eventoHora: 'Hora de inicio del evento', entrada: 'Entrada al evento' },
  menores: { destino: 'Ciudad', eventoNombre: 'Actividad', eventoLugar: 'Lugar de la actividad', eventoHora: 'Hora de inicio de la actividad', entrada: 'Entrada a la actividad' },
  turismo: { destino: 'Destino' }
};
const DESCRIPCION_MODALIDAD = {
  evento: 'Recitales, fiestas, festivales o partidos: ida y vuelta con horarios y puntos de encuentro.',
  turismo: 'Varios días, con alojamiento e itinerario.',
  menores: 'Salidas para chicos y chicas: edades, requisitos, inscripción y habilitación de cada menor.'
};

export async function render(ctx) {
  const id = ctx.params.id || null;
  const v = id ? await viajesService.porId(id) : null;
  if (id && !v) return crear(`<div class="vacio"><h3>No encontramos ese viaje</h3><a class="btn btn-marca" href="#/admin/viajes">Volver a Viajes</a></div>`);
  const [categorias, imagenes] = await Promise.all([contenidoService.categorias(), viajesService.imagenes()]);
  const nueva = ['turismo', 'menores'].includes(ctx.query?.get('modalidad')) ? ctx.query.get('modalidad') : 'evento';
  const d = v || { modalidad: nueva, region: 'nacional', moneda: 'ARS', pais: 'Argentina', provincia: nueva !== 'turismo' ? 'Buenos Aires' : '', categorias: [], incluye: [], noIncluye: [], itinerario: [], imagen: '', entrada: 'no_incluida', diasLimitePago: nueva === 'menores' ? 7 : 3, transporte: nueva === 'evento' ? 'Micro semicama ida y vuelta desde Mar del Plata' : nueva === 'menores' ? 'Micro de turismo ida y vuelta desde Mar del Plata' : '' };
  const mod = modalidadDe(d);
  const cfgMenores = d.menores ? configMenores(d) : { edadMin: 6, edadMax: 13, fechaLimite: d.fechaSalida ? sumarDias(d.fechaSalida, -14) : '', acompanamiento: 'coordinacion', coordinacion: '', requisitos: [] };
  const ocupados = v?.disponibilidad?.ocupados || 0;
  const puntos = (d.puntosEncuentro || []).map((p) => `${p.lugar} | ${p.hora}`).join('\n');
  const cronograma = (d.cronograma || []).map((c) => [c.hora, c.titulo, c.descripcion].filter((x, i) => i < 2 || x).join(' | ')).join('\n');

  const el = crear(`<div>
    ${cabecera({ titulo: v ? `Editar: ${v.nombre}` : 'Nueva salida', migas: [{ texto: 'Viajes y traslados', enlace: '#/admin/viajes' }, ...(v ? [{ texto: v.nombre, enlace: `#/admin/viajes/${v.id}` }] : []), { texto: v ? 'Editar' : 'Nueva' }], subtitulo: v ? '' : 'Se guarda como borrador: la publicás desde la ficha cuando esté lista.' })}
    <form class="adm-form panel" novalidate data-modalidad="${mod}">
      <div class="panel-cuerpo" style="padding-top:1.25rem">
        <div class="grilla-form">
          <fieldset class="modalidad-elegir ancho-total"><legend class="etiqueta">¿Qué tipo de salida es?</legend>
            ${Object.entries(MODALIDADES).map(([k, m]) => `<label class="modalidad-opcion"><input type="radio" name="modalidadOpcion" value="${k}" ${k === mod ? 'checked' : ''}>${ico(m.icono)}<span><strong>${esc(m.texto)}</strong><small>${esc(DESCRIPCION_MODALIDAD[k] || '')}</small></span></label>`).join('')}
          </fieldset>

          <h2 class="form-seccion">Datos de la salida</h2>
          ${campo('nombre', 'Nombre de la salida', entrada('nombre', d.nombre, 'maxlength="80" data-ejemplo-evento="Ej.: Festival electrónico de verano" data-ejemplo-menores="Ej.: Día de parque acuático" data-ejemplo-turismo="Ej.: Cataratas del Iguazú"'), { ancho: true, ayuda: 'Es el nombre que se ve en el sitio.' })}
          <div class="solo-modalidad" data-solo="evento menores">
            ${campo('eventoNombre', 'Evento', entrada('eventoNombre', d.evento?.nombre, 'placeholder="Ej.: Festival de música electrónica"'), { ayuda: 'A qué se viaja: recital, fiesta, festival, partido…' })}
            ${campo('eventoLugar', 'Lugar del evento', entrada('eventoLugar', d.evento?.lugar, 'placeholder="Estadio, predio o sala"'))}
            ${campo('eventoHora', 'Hora de inicio del evento', entrada('eventoHora', d.evento?.hora, 'type="time"'), { opcional: true })}
          </div>
          ${campo('destino', (TEXTOS[mod] || TEXTOS.turismo).destino, entrada('destino', d.destino, 'placeholder="Ciudad o lugar"'))}
          ${campo('region', 'Región', seleccion('region', opciones([['nacional', 'Nacional (Argentina)'], ['internacional', 'Internacional']], d.region)))}
          ${campo('provincia', 'Provincia o estado', entrada('provincia', d.provincia), { opcional: true })}
          ${campo('pais', 'País', entrada('pais', d.pais))}
          <div class="campo ancho-total" data-campo="categorias"><span class="etiqueta">Categorías</span><div class="casillas">${categorias.map((c) => `<label class="casilla" data-mod-categoria="${modalidadCategoria(c)}" ${modalidadCategoria(c) !== mod ? 'hidden' : ''}><input type="checkbox" data-categoria value="${esc(c.id)}" ${d.categorias.includes(c.id) ? 'checked' : ''}>${esc(c.nombre)}</label>`).join('')}</div><span class="error"></span></div>

          <h2 class="form-seccion">Fechas, precio y cupos</h2>
          <div class="grilla-3">
            ${campo('fechaSalida', 'Salida', entrada('fechaSalida', d.fechaSalida, 'type="date"'))}
            ${campo('fechaRegreso', 'Regreso', entrada('fechaRegreso', d.fechaRegreso, 'type="date"'), { ayuda: mod === 'evento' ? 'El día en que se vuelve (puede ser el mismo o la madrugada siguiente).' : '' })}
            ${campo('cupos', 'Cupos', entrada('cupos', d.cupos, `type="number" min="${Math.max(1, ocupados)}" step="1" inputmode="numeric"`), { ayuda: ocupados ? `Hay ${ocupados} lugares ocupados.` : '' })}
          </div>
          ${campo('moneda', 'Moneda', seleccion('moneda', opciones([['ARS', 'Pesos ($)'], ['USD', 'Dólares (USD)']], d.moneda)), { ayuda: 'Nacionales en pesos e internacionales en dólares. Nunca se suman entre sí.' })}
          ${campo('precio', 'Precio por pasajero', entrada('precio', d.precio, 'type="number" min="1" step="1" inputmode="numeric"'), { ayuda: mod === 'evento' ? 'Las promociones se aplican sobre este precio.' : 'Base doble. Las promociones se aplican sobre este precio.' })}
          ${v?.promocion ? `<div class="aviso-form">${ico('badge-percent')}<span>Tiene una promoción vigente (${v.promocion.descuento} %). Si cambiás el precio, el precio promocional se recalcula solo.</span></div>` : ''}
          <div class="solo-modalidad" data-solo="evento menores">
            ${campo('diasLimitePago', 'Fecha límite de pago', entrada('diasLimitePago', d.diasLimitePago ?? 3, 'type="number" min="0" max="60" step="1" inputmode="numeric"'), { ayuda: 'Días antes de la salida en que tiene que estar todo pagado.' })}
          </div>

          <div class="solo-modalidad" data-solo="menores">
            <h2 class="form-seccion">Para quién es la salida</h2>
            <div class="grilla-3 ancho-total">
              ${campo('edadMin', 'Edad mínima', entrada('edadMin', cfgMenores.edadMin, 'type="number" min="0" max="17" step="1" inputmode="numeric"'), { ayuda: 'Años cumplidos el día de la salida.' })}
              ${campo('edadMax', 'Edad máxima', entrada('edadMax', cfgMenores.edadMax, 'type="number" min="0" max="17" step="1" inputmode="numeric"'))}
              ${campo('fechaLimiteMenores', 'Límite para completar la inscripción', entrada('fechaLimiteMenores', cfgMenores.fechaLimite, 'type="date"'), { ayuda: 'Datos y documentación de cada menor.' })}
            </div>
            ${campo('acompanamiento', 'Cómo viajan los chicos', seleccion('acompanamiento', opciones(Object.entries(ACOMPANAMIENTO).map(([k, a]) => [k, a.texto]), cfgMenores.acompanamiento)), { ancho: true })}
            ${campo('coordinacion', 'Coordinación y cuidado', area('coordinacion', cfgMenores.coordinacion, 'rows="2" placeholder="Un coordinador cada 8 chicos y una persona con formación en primeros auxilios."'), { ancho: true, opcional: true, ayuda: 'Se muestra en el sitio y en el portal del responsable.' })}
            <div class="aviso-form ancho-total">${ico('list-checks')}<span>${v?.menores ? `Los requisitos de la salida (${cfgMenores.requisitos.length}) se configuran en su ficha, en la pestaña «Menores».` : 'La salida nace con requisitos básicos (DNI, autorización, ficha médica, obra social y seguro); después se editan en su ficha, en la pestaña «Menores».'} Los requisitos los define la agencia: no son una validación jurídica.</span></div>
          </div>

          <div class="solo-modalidad" data-solo="evento menores">
            <h2 class="form-seccion">Cómo es el traslado</h2>
            ${campo('puntosEncuentro', 'Puntos de encuentro y horarios de salida', area('puntosEncuentro', puntos, 'rows="3" placeholder="Terminal de Ómnibus de Mar del Plata | 09:30"'), { ancho: true, ayuda: 'Uno por línea: «Lugar | hh:mm», en el orden en que pasa el micro.' })}
            <div class="grilla-3 ancho-total">
              ${campo('regresoSalida', 'Salida de regreso', entrada('regresoSalida', d.regreso?.salida, 'type="time"'), { opcional: true, ayuda: 'Desde el evento.' })}
              ${campo('regresoLlegada', 'Llegada estimada', entrada('regresoLlegada', d.regreso?.llegada, 'type="time"'), { ayuda: 'Al punto de regreso.' })}
              ${campo('regresoLugar', 'Punto de regreso', entrada('regresoLugar', d.regreso?.lugar, 'placeholder="Terminal de Ómnibus de Mar del Plata"'), { opcional: true })}
            </div>
            ${campo('entrada', (TEXTOS[mod] || TEXTOS.evento).entrada || 'Entrada al evento', seleccion('entrada', opciones(Object.entries(ENTRADA), d.entrada || 'no_incluida')))}
            ${campo('cronograma', 'Cronograma', area('cronograma', cronograma, 'rows="4" placeholder="16:00 | Llegada al predio | Ingreso por el acceso de micros"'), { ancho: true, opcional: true, ayuda: 'Uno por línea: «hh:mm | Título | descripción».' })}
          </div>

          <h2 class="form-seccion">Servicios</h2>
          ${campo('transporte', 'Transporte', entrada('transporte', d.transporte), { opcional: true })}
          <div class="solo-modalidad" data-solo="turismo">
            ${campo('alojamiento', 'Alojamiento', entrada('alojamiento', d.alojamiento), { opcional: true })}
          </div>
          ${campo('incluye', 'Incluye', area('incluye', (d.incluye || []).join('\n'), 'rows="5"'), { ayuda: 'Un servicio por línea.' })}
          ${campo('noIncluye', 'No incluye', area('noIncluye', (d.noIncluye || []).join('\n'), 'rows="5"'), { ayuda: 'Un ítem por línea.', opcional: true })}
          <div class="solo-modalidad" data-solo="turismo">
            ${campo('itinerario', 'Itinerario', area('itinerario', (d.itinerario || []).map((x) => `${x.titulo} | ${x.descripcion}`).join('\n'), 'rows="6"'), { ancho: true, opcional: true, ayuda: 'Un día por línea: «Título | descripción». Los días se numeran solos.' })}
          </div>

          <h2 class="form-seccion">Textos para el sitio</h2>
          ${campo('resumen', 'Resumen', area('resumen', d.resumen, 'rows="2" maxlength="220"'), { ancho: true, ayuda: 'Se muestra en las tarjetas del catálogo.' })}
          ${campo('descripcion', 'Descripción', area('descripcion', d.descripcion, 'rows="4"'), { ancho: true, opcional: true })}
          ${campo('condiciones', 'Condiciones comerciales', area('condiciones', d.condiciones, 'rows="3"'), { ancho: true, opcional: true })}
          ${campo('observaciones', 'Observaciones internas', area('observaciones', d.observaciones, 'rows="2"'), { ancho: true, opcional: true, ayuda: 'No se muestran en el sitio.' })}

          <h2 class="form-seccion">Imagen y destaque</h2>
          <div class="campo ancho-total" data-campo="imagen"><span class="etiqueta">Imagen principal</span>
            <div class="selector-imagenes" role="radiogroup" aria-label="Imagen principal">${imagenes.map((n) => `<label title="${esc(n)}"><input type="radio" name="imagen" value="${esc(n)}" ${n === d.imagen ? 'checked' : ''}><img src="${imagen(n, true)}" alt="${esc(n)}" loading="lazy"></label>`).join('')}</div>
            <small class="ayuda">Imágenes de la demostración. La carga de imágenes propias llega con la etapa 5.</small><span class="error"></span></div>
          <input type="hidden" name="galeria" value="${esc((d.galeria || []).join('\n'))}">
          <label class="casilla ancho-total"><input type="checkbox" name="destacado" ${d.destacado ? 'checked' : ''}>Destacar en la página de inicio</label>
        </div>
        <div class="adm-form-error" role="alert" hidden></div>
      </div>
      <div class="modal-pie" style="padding-top:0">
        <a class="btn btn-borde" href="${v ? `#/admin/viajes/${esc(v.id)}` : '#/admin/viajes'}">Cancelar</a>
        <button type="submit" class="btn btn-marca">${ico('check')}${v ? 'Guardar cambios' : 'Crear borrador'}</button>
      </div>
    </form>
  </div>`);

  const form = $('form', el);
  mejorarSelects(form);
  const moneda = form.elements.moneda;
  let monedaTocada = Boolean(v);
  moneda.addEventListener('change', () => (monedaTocada = true));
  form.elements.region.addEventListener('change', (e) => {
    if (!monedaTocada) moneda.value = e.target.value === 'internacional' ? 'USD' : 'ARS';
    if (e.target.value === 'nacional' && !form.elements.pais.value.trim()) form.elements.pais.value = 'Argentina';
  });

  // Cambio de modalidad: muestra los campos de cada una y sus categorías
  const modalidadActual = () => form.querySelector('[name=modalidadOpcion]:checked')?.value || 'evento';
  function aplicarModalidad() {
    const m = modalidadActual();
    form.dataset.modalidad = m;
    $$('[data-solo]', form).forEach((x) => { x.hidden = !x.dataset.solo.split(' ').includes(m); });
    $$('[data-mod-categoria]', form).forEach((x) => { x.hidden = x.dataset.modCategoria !== m; });
    const textos = TEXTOS[m] || TEXTOS.turismo;
    for (const [nombre, texto] of Object.entries(textos)) { const l = $(`[data-campo="${nombre}"] label`, form); if (l) l.firstChild.textContent = texto; }
    form.elements.nombre.placeholder = form.elements.nombre.dataset[m === 'evento' ? 'ejemploEvento' : m === 'menores' ? 'ejemploMenores' : 'ejemploTurismo'];
  }
  $$('[name=modalidadOpcion]', form).forEach((r) => r.addEventListener('change', aplicarModalidad));
  aplicarModalidad();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = leerFormulario(form);
    datos.modalidad = modalidadActual();
    delete datos.modalidadOpcion;
    // Solo las categorías de la modalidad elegida
    datos.categorias = $$('[data-categoria]:checked', form).filter((x) => !x.closest('[data-mod-categoria]').hidden).map((x) => x.value);
    datos.imagen = form.querySelector('[name=imagen]:checked')?.value || '';
    const error = $('.adm-form-error', form);
    error.hidden = true;
    try {
      const r = await viajesService.guardar(datos, v?.id || null);
      avisar(v ? 'Cambios guardados' : 'Borrador creado', r.nombre);
      ctx.navegar(`/admin/viajes/${r.id}`, { reemplazar: !v });
    } catch (err) {
      if (err.errores) mostrarErrores(form, err.errores);
      error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false;
    }
  });
  return el;
}
