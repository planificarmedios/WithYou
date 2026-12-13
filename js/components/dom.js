// Utilidades de DOM: escape de textos, íconos y armado de elementos.

import { CONFIG } from '../config.js';

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
// Escapa cualquier dato antes de insertarlo en HTML
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);

// Ícono del sprite local
export const ico = (nombre, clase = '') => `<svg class="ico ${clase}" aria-hidden="true" focusable="false"><use href="#i-${nombre}"></use></svg>`;

// Crea un elemento a partir de HTML
export function crear(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Carga el sprite de íconos una sola vez y lo inserta en el documento
export async function cargarIconos() {
  if (document.getElementById('wy-sprite')) return;
  try {
    const resp = await fetch(CONFIG.sprite);
    const div = document.createElement('div');
    div.id = 'wy-sprite';
    div.hidden = true;
    div.innerHTML = await resp.text();
    document.body.prepend(div);
  } catch (e) {
    console.warn('[WithYou] No se pudieron cargar los íconos', e);
  }
}

// Lee los campos de un formulario como objeto
export function leerFormulario(form) {
  const datos = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    datos[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  return datos;
}

// Marca los errores de validación en un formulario (campo .campo con [data-campo])
export function mostrarErrores(form, errores) {
  $$('.campo', form).forEach((c) => {
    const nombre = c.dataset.campo;
    const msj = errores[nombre];
    c.classList.toggle('invalido', Boolean(msj));
    const e = $('.error', c);
    if (e) e.textContent = msj || '';
  });
  const primero = Object.keys(errores)[0];
  if (primero) {
    // Un grupo de opciones (radio) se enfoca por su primera opción; sin control, por el bloque del campo
    const c = form.elements[primero];
    const destino = c?.focus ? c : c?.[0] || $(`[data-campo="${primero}"] input, [data-campo="${primero}"]`, form);
    destino?.focus?.();
  }
}
