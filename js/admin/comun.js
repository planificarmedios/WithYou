// Piezas compartidas por las pantallas de Administración.

import { crear, esc, ico, $, leerFormulario, mostrarErrores } from '../components/dom.js';
import { dinero } from '../components/format.js';
import { abrirModal, avisar } from '../components/ui.js';
import { mejorarSelects } from '../components/desplegable.js';

// Importes agrupados por moneda, nunca sumados entre sí: { ARS: n, USD: n }
export function montos(obj, { vacio = '—', clase = '' } = {}) {
  const partes = ['ARS', 'USD'].filter((m) => obj && obj[m]).map((m) => `<span class="monto ${clase}">${dinero(obj[m], m)}</span>`);
  return partes.length ? `<span class="montos">${partes.join('')}</span>` : `<span class="texto-suave">${vacio}</span>`;
}

export const chip = (estados, clave, extra = '') => { const e = estados[clave] || { texto: clave, clase: 'chip-gris' }; return `<span class="chip ${e.clase} ${extra}">${e.icono ? ico(e.icono) : ''}${esc(e.texto)}</span>`; };

// Encabezado de cada pantalla
export function cabecera({ titulo, subtitulo = '', acciones = '', migas = [] }) {
  return `<header class="adm-cabecera">
    <div>
      ${migas.length ? `<nav class="adm-migas" aria-label="Ubicación">${migas.map((m) => m.enlace ? `<a href="${m.enlace}">${esc(m.texto)}</a>` : `<span>${esc(m.texto)}</span>`).join(ico('chevron-right'))}</nav>` : ''}
      <h1>${esc(titulo)}</h1>
      ${subtitulo ? `<p>${subtitulo}</p>` : ''}
    </div>
    ${acciones ? `<div class="adm-acciones">${acciones}</div>` : ''}
  </header>`;
}

export const opciones = (lista, valor, vacio = null) => (vacio !== null ? `<option value="">${esc(vacio)}</option>` : '') + lista.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(valor ?? '') ? 'selected' : ''}>${esc(t)}</option>`; }).join('');

// Campo de formulario con su mensaje de error
export function campo(nombre, etiqueta, control, { opcional = false, ayuda = '', ancho = false } = {}) {
  return `<div class="campo ${ancho ? 'ancho-total' : ''}" data-campo="${nombre}"><label for="f-${nombre}">${esc(etiqueta)}${opcional ? ' <span class="opcional">(opcional)</span>' : ''}</label>${control}${ayuda ? `<small class="ayuda">${ayuda}</small>` : ''}<span class="error"></span></div>`;
}
export const entrada = (nombre, valor = '', attrs = '') => `<input class="control" id="f-${nombre}" name="${nombre}" value="${esc(valor ?? '')}" ${attrs}>`;
export const area = (nombre, valor = '', attrs = '') => `<textarea class="control" id="f-${nombre}" name="${nombre}" ${attrs}>${esc(valor ?? '')}</textarea>`;
export const seleccion = (nombre, html, attrs = '') => `<select class="control" id="f-${nombre}" name="${nombre}" ${attrs}>${html}</select>`;

// Ventana con formulario: valida con el servicio y muestra los errores en cada campo.
// alEnviar(datos) devuelve el registro guardado o lanza un error (con .errores para los campos).
export function formularioModal({ titulo, subtitulo = '', cuerpo, aceptar = 'Guardar', ancho = true, alEnviar, alAbrir, alCerrar, exito }) {
  const form = crear(`<form class="adm-form" novalidate><div class="grilla-form">${cuerpo}</div><div class="adm-form-error" role="alert" hidden></div></form>`);
  const m = abrirModal({ titulo, subtitulo, contenido: form, ancho, alCerrar, pie: `<button type="button" class="btn btn-borde" data-cerrar>Cancelar</button><button type="submit" class="btn btn-marca" form="${form.id = 'fm' + Date.now()}">${esc(aceptar)}</button>` });
  const error = $('.adm-form-error', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    mostrarErrores(form, {});
    const boton = $(`[form="${form.id}"]`, m.elemento);
    boton.disabled = true;
    try {
      const r = await alEnviar(leerFormulario(form), form);
      m.cerrar();
      if (exito) avisar(typeof exito === 'function' ? exito(r) : exito);
    } catch (err) {
      if (err.errores) mostrarErrores(form, err.errores);
      if (!err.errores || err.mensajeVisible) { error.innerHTML = `${ico('triangle-alert')}<span>${esc(err.message)}</span>`; error.hidden = false; }
      boton.disabled = false;
    }
  });
  alAbrir?.(form, m);
  mejorarSelects(form, { marcador: 'Escribí para buscar…' });
  return m;
}

// Filtro desplegable para la barra de una tabla
export function filtroSelect(nombre, etiqueta, html) {
  return `<label class="tb-filtro"><span class="sr-only">${esc(etiqueta)}</span><select class="control" data-filtro="${nombre}" aria-label="${esc(etiqueta)}">${html}</select></label>`;
}

// Coloca los filtros en la barra de una tabla, con los desplegables de WithYou
export function ponerFiltros(tabla, html) { tabla.filtros.innerHTML = html; mejorarSelects(tabla.filtros); }

export const nombreArchivo = (base) => `${base}-${new Date().toISOString().slice(0, 10)}`;
