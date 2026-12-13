// Desplegables con el diseño de WithYou (al estilo Select2, sin dependencias):
// - mejorarSelect(select): reemplaza la lista nativa por una propia, con búsqueda si hay muchas opciones.
//   El <select> original queda oculto dentro del formulario: los formularios y los eventos «change» siguen igual.
// - autocompletar(input, sugerencias): sugerencias mientras se escribe en un campo de texto libre.
// Accesibles con teclado (flechas, Inicio/Fin, Enter, Esc, letras) y lector de pantalla (combobox + listbox).

import { esc, ico } from './dom.js';

const normal = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let contador = 0;
let abierto = null; // solo un panel a la vez

// Resalta en el texto la parte que coincide con la búsqueda
function resaltar(texto, busqueda) {
  const q = normal(busqueda).trim();
  if (!q) return esc(texto);
  const i = normal(texto).indexOf(q);
  if (i < 0) return esc(texto);
  return esc(texto.slice(0, i)) + '<mark>' + esc(texto.slice(i, i + q.length)) + '</mark>' + esc(texto.slice(i + q.length));
}

// Panel flotante común. items: [{ valor, texto, detalle?, grupo? }]
function abrirPanel(ancla, { items, valor, buscar, marcador = 'Buscar…', textoFiltro = null, alElegir, alCerrar, vacio = 'Sin coincidencias', idLista }) {
  abierto?.cerrar();
  const panel = document.createElement('div');
  panel.className = 'dsp-panel';
  panel.innerHTML = `${buscar ? `<div class="dsp-buscar">${ico('search')}<input type="text" placeholder="${esc(marcador)}" aria-label="${esc(marcador)}" autocomplete="off" spellcheck="false"></div>` : ''}<ul class="dsp-lista" role="listbox" id="${idLista}"></ul>`;
  document.body.appendChild(panel);
  const lista = panel.querySelector('.dsp-lista');
  const entrada = panel.querySelector('.dsp-buscar input');
  let visibles = [];
  let activo = -1;

  function dibujar(q = '') {
    const nq = normal(q).trim();
    visibles = nq ? items.filter((it) => normal(`${it.texto} ${it.detalle || ''}`).includes(nq)) : items;
    let grupo = null;
    lista.innerHTML = visibles.length ? visibles.map((it, i) => {
      let cab = '';
      if (it.grupo && it.grupo !== grupo) { grupo = it.grupo; cab = `<li class="dsp-grupo" role="presentation">${esc(grupo)}</li>`; }
      return `${cab}<li class="dsp-opcion${String(it.valor) === String(valor) ? ' elegida' : ''}" role="option" id="${idLista}-${i}" data-i="${i}" aria-selected="${String(it.valor) === String(valor)}"><span>${resaltar(it.texto, q)}${it.detalle ? `<small>${resaltar(it.detalle, q)}</small>` : ''}</span>${String(it.valor) === String(valor) ? ico('check') : ''}</li>`;
    }).join('') : `<li class="dsp-vacio" role="presentation">${esc(vacio)}</li>`;
    const elegida = visibles.findIndex((it) => String(it.valor) === String(valor));
    marcar(nq ? 0 : Math.max(0, elegida), true);
  }
  function marcar(i, centrar = false) {
    if (!visibles.length) { activo = -1; ancla.removeAttribute('aria-activedescendant'); return; }
    activo = Math.max(0, Math.min(visibles.length - 1, i));
    lista.querySelectorAll('.dsp-opcion').forEach((li) => li.classList.toggle('activa', Number(li.dataset.i) === activo));
    const li = lista.querySelector(`[data-i="${activo}"]`);
    (entrada || ancla).setAttribute('aria-activedescendant', li.id);
    if (li) { const a = li.offsetTop, b = a + li.offsetHeight; if (centrar) lista.scrollTop = a - lista.clientHeight / 2 + li.offsetHeight / 2; else if (a < lista.scrollTop) lista.scrollTop = a; else if (b > lista.scrollTop + lista.clientHeight) lista.scrollTop = b - lista.clientHeight; }
  }
  // Se ubica respecto de la caja del campo (data-dsp-caja), si la hay; si no, del control
  const caja = ancla.closest('[data-dsp-caja]') || ancla;
  function ubicar() {
    const r = caja.getBoundingClientRect();
    const ancho = Math.max(r.width, 250);
    const abajo = window.innerHeight - r.bottom, arriba = r.top - 80;
    panel.style.width = Math.min(ancho, window.innerWidth - 16) + 'px';
    panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - Math.min(ancho, window.innerWidth - 16) - 8)) + 'px';
    // Hacia abajo salvo que no entren ni cuatro opciones y arriba haya más lugar
    const haciaArriba = abajo < 220 && arriba > abajo;
    panel.classList.toggle('arriba', haciaArriba);
    panel.style.top = haciaArriba ? '' : (r.bottom + 6) + 'px';
    panel.style.bottom = haciaArriba ? (window.innerHeight - r.top + 6) + 'px' : '';
    lista.style.maxHeight = Math.max(160, Math.min(300, (haciaArriba ? arriba : abajo) - (entrada ? 80 : 28))) + 'px';
  }
  function elegir(i) { const it = visibles[i]; if (!it) return; cerrar(); alElegir(it); }
  function teclas(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); marcar(activo + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(activo - 1); }
    else if (e.key === 'Home' && !entrada) { e.preventDefault(); marcar(0); }
    else if (e.key === 'End' && !entrada) { e.preventDefault(); marcar(visibles.length - 1); }
    else if (e.key === 'PageDown') { e.preventDefault(); marcar(activo + 8); }
    else if (e.key === 'PageUp') { e.preventDefault(); marcar(activo - 8); }
    else if (e.key === 'Enter') { if (activo >= 0) { e.preventDefault(); elegir(activo); } }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); ancla.focus(); }
    else if (e.key === 'Tab') cerrar();
    else return false;
    return true;
  }
  const fuera = (e) => { if (!panel.contains(e.target) && !caja.contains(e.target)) cerrar(); };
  const reubicar = () => ubicar();
  function cerrar() {
    if (abierto !== api) return;
    abierto = null;
    panel.remove();
    document.removeEventListener('pointerdown', fuera, true);
    window.removeEventListener('resize', reubicar);
    window.removeEventListener('scroll', reubicar, true);
    ancla.setAttribute('aria-expanded', 'false');
    ancla.removeAttribute('aria-activedescendant');
    alCerrar?.();
  }
  lista.addEventListener('pointerdown', (e) => e.preventDefault()); // no quita el foco al elegir
  lista.addEventListener('click', (e) => { const li = e.target.closest('.dsp-opcion'); if (li) elegir(Number(li.dataset.i)); });
  lista.addEventListener('pointermove', (e) => { const li = e.target.closest('.dsp-opcion'); if (li && Number(li.dataset.i) !== activo) marcar(Number(li.dataset.i)); });
  entrada?.addEventListener('input', () => dibujar(entrada.value));
  entrada?.addEventListener('keydown', teclas);
  document.addEventListener('pointerdown', fuera, true);
  window.addEventListener('resize', reubicar);
  window.addEventListener('scroll', reubicar, true);
  ancla.setAttribute('aria-expanded', 'true');
  dibujar(textoFiltro ?? '');
  ubicar();
  // En pantallas táctiles no se enfoca el buscador solo (abriría el teclado y taparía la lista)
  if (entrada && !window.matchMedia('(pointer: coarse)').matches) setTimeout(() => entrada.focus(), 0);
  // Salto por letra (listas sin buscador): va a la siguiente opción que empieza con esa letra
  const buscarLetra = (l) => { const n = normal(l); for (let k = 1; k <= visibles.length; k++) { const j = (activo + k) % visibles.length; if (normal(visibles[j].texto).startsWith(n)) { marcar(j); return; } } };
  const api = { cerrar, teclas, buscarLetra, filtrar: (q) => { dibujar(q); ubicar(); }, panel, conBuscador: Boolean(entrada) };
  abierto = api;
  return api;
}

// Lee las opciones (y grupos) de un <select>
const opcionesDe = (select) => [...select.options].filter((o) => !o.disabled || o.value === '').map((o) => ({ valor: o.value, texto: o.textContent.trim(), detalle: o.dataset.detalle || '', grupo: o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '' }));

export function mejorarSelect(select, { buscar = null, marcador = 'Buscar…', variante = '' } = {}) {
  if (!select || select.dataset.dsp) return select?._dsp;
  select.dataset.dsp = '1';
  const id = select.id || 'dsp' + ++contador;
  const idLista = id + '-lista';
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `dsp-boton ${select.classList.contains('control') ? 'control dsp-control' : ''} ${variante}`.trim();
  boton.setAttribute('role', 'combobox');
  boton.setAttribute('aria-haspopup', 'listbox');
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-controls', idLista);
  if (select.getAttribute('aria-label')) boton.setAttribute('aria-label', select.getAttribute('aria-label'));
  // La etiqueta del campo pasa a apuntar al botón
  select.id = id + '-nativo';
  boton.id = id;
  select.hidden = true;
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  select.insertAdjacentElement('afterend', boton);
  if (select.disabled) boton.disabled = true;

  const refrescar = () => {
    const o = select.options[select.selectedIndex];
    boton.innerHTML = `<span class="dsp-texto${!select.value ? ' dsp-vacio-valor' : ''}">${esc(o ? o.textContent.trim() : '')}</span>${ico('chevron-down', 'dsp-flecha')}`;
    boton.disabled = select.disabled;
  };
  // Si otra parte del código cambia el valor del select, el botón se actualiza solo
  const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(select, 'value', { configurable: true, get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); refrescar(); } });
  select.addEventListener('change', refrescar);

  let panel = null;
  const abrir = () => {
    if (boton.disabled) return;
    const items = opcionesDe(select);
    panel = abrirPanel(boton, {
      items, valor: select.value, idLista, marcador,
      buscar: buscar ?? items.length > 9,
      alElegir: (it) => { if (it.valor !== select.value) { proto.set.call(select, it.valor); refrescar(); select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true })); } boton.focus(); },
      alCerrar: () => { panel = null; }
    });
  };
  boton.addEventListener('click', () => (panel ? panel.cerrar() : abrir()));
  boton.addEventListener('keydown', (e) => {
    const letra = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (panel) { if (letra && !panel.conBuscador) { e.preventDefault(); panel.buscarLetra(e.key); return; } if (panel.teclas(e) !== false) return; }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !panel) { e.preventDefault(); abrir(); return; }
    // Escribir una letra abre la lista: filtrada (con buscador) o en la primera opción con esa letra
    if (!panel && letra) {
      e.preventDefault(); abrir();
      const inp = panel?.panel.querySelector('.dsp-buscar input');
      if (inp) { inp.value = e.key; panel.filtrar(e.key); } else panel?.buscarLetra(e.key);
    }
  });
  refrescar();
  select._dsp = { boton, refrescar, abrir };
  return select._dsp;
}

// Aplica mejorarSelect a todos los select de un contenedor
export function mejorarSelects(raiz, opciones = {}) { raiz.querySelectorAll('select:not([data-dsp]):not([data-nativo])').forEach((s) => mejorarSelect(s, opciones)); }

// Campo de texto libre con sugerencias. sugerencias: [{ valor, texto, detalle?, grupo? }]
export function autocompletar(input, sugerencias, { vacio = 'Sin destinos con ese nombre: igual podés buscarlo' } = {}) {
  const idLista = (input.id || 'ac' + ++contador) + '-lista';
  input.removeAttribute('list');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', idLista);
  let panel = null;
  const abrir = () => {
    if (panel) { panel.filtrar(input.value); return; }
    panel = abrirPanel(input, { items: sugerencias, valor: input.value, idLista, textoFiltro: input.value, buscar: false, vacio, alElegir: (it) => { input.value = it.valor; input.dispatchEvent(new Event('change', { bubbles: true })); }, alCerrar: () => { panel = null; } });
  };
  input.addEventListener('focus', abrir);
  input.addEventListener('click', abrir);
  input.addEventListener('input', abrir);
  input.addEventListener('keydown', (e) => {
    if (!panel) { if (e.key === 'ArrowDown') { e.preventDefault(); abrir(); } return; }
    // Enter sin opción marcada por el usuario envía el formulario con el texto escrito
    if (e.key === 'Enter' && !panel.panel.querySelector('.dsp-opcion.activa.tocada')) { panel.cerrar(); return; }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) panel.panel.querySelectorAll('.dsp-opcion').forEach((li) => li.classList.add('tocada'));
    panel.teclas(e);
  });
}
