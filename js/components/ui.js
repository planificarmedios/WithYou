// Componentes de interfaz: avisos, ventanas, confirmaciones, visor de imágenes y animaciones al desplazar.

import { crear, esc, ico, $ } from './dom.js';

// ---------- Avisos ----------
function contenedorAvisos() {
  let c = $('.avisos');
  if (!c) { c = crear('<div class="avisos" role="status" aria-live="polite"></div>'); document.body.appendChild(c); }
  return c;
}
export function avisar(titulo, texto = '', tipo = 'exito') {
  const icono = tipo === 'error' ? 'triangle-alert' : tipo === 'info' ? 'info' : 'circle-check';
  const el = crear(`<div class="aviso ${tipo}">${ico(icono)}<div><strong>${esc(titulo)}</strong>${texto ? `<span>${esc(texto)}</span>` : ''}</div></div>`);
  contenedorAvisos().appendChild(el);
  setTimeout(() => { el.classList.add('saliendo'); setTimeout(() => el.remove(), 230); }, tipo === 'error' ? 6000 : 4200);
}

// ---------- Ventana modal ----------
let ultimoFoco = null;
export function abrirModal({ titulo, subtitulo = '', contenido = '', pie = '', ancho = false, alCerrar }) {
  ultimoFoco = document.activeElement;
  const fondo = crear(`
    <div class="modal-fondo">
      <div class="modal ${ancho ? 'modal-ancho' : ''}" role="dialog" aria-modal="true" aria-labelledby="modalTitulo">
        <div class="modal-cabecera">
          <div><h2 id="modalTitulo">${esc(titulo)}</h2>${subtitulo ? `<p>${esc(subtitulo)}</p>` : ''}</div>
          <button type="button" class="boton-cerrar" data-cerrar aria-label="Cerrar">${ico('x')}</button>
        </div>
        <div class="modal-cuerpo"></div>
        ${pie ? `<div class="modal-pie">${pie}</div>` : ''}
      </div>
    </div>`);
  const cuerpo = $('.modal-cuerpo', fondo);
  if (typeof contenido === 'string') cuerpo.innerHTML = contenido; else cuerpo.appendChild(contenido);
  const cerrar = () => {
    document.removeEventListener('keydown', teclas);
    fondo.remove();
    document.body.style.overflow = '';
    if (alCerrar) alCerrar();
    ultimoFoco?.focus?.();
  };
  const teclas = (e) => { if (e.key === 'Escape') cerrar(); };
  fondo.addEventListener('click', (e) => { if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', teclas);
  document.body.appendChild(fondo);
  document.body.style.overflow = 'hidden';
  setTimeout(() => (fondo.querySelector('input, select, textarea, button:not([data-cerrar])') || $('.boton-cerrar', fondo)).focus(), 60);
  return { elemento: fondo, cuerpo, cerrar };
}

// Confirmación (devuelve una promesa con true / false)
export function confirmar({ titulo, texto = '', aceptar = 'Confirmar', peligro = false }) {
  return new Promise((resolver) => {
    let respuesta = false;
    const m = abrirModal({
      titulo,
      contenido: `<div class="modal-icono ${peligro ? 'peligro' : ''}">${ico(peligro ? 'triangle-alert' : 'info')}</div><p>${esc(texto)}</p>`,
      pie: `<button type="button" class="btn btn-borde" data-cerrar>Cancelar</button><button type="button" class="btn ${peligro ? 'btn-primario' : 'btn-marca'}" data-aceptar>${esc(aceptar)}</button>`,
      alCerrar: () => resolver(respuesta)
    });
    $('[data-aceptar]', m.elemento).addEventListener('click', () => { respuesta = true; m.cerrar(); });
  });
}

// ---------- Visor de imágenes ----------
export function abrirVisor(imagenes, inicio = 0) {
  let i = inicio;
  const v = crear(`
    <div class="visor" role="dialog" aria-modal="true" aria-label="Galería de imágenes">
      <div class="visor-barra"><span class="visor-contador"></span><button type="button" class="boton-cerrar" aria-label="Cerrar galería">${ico('x')}</button></div>
      <div class="visor-escena">
        <button type="button" class="visor-flecha" data-dir="-1" aria-label="Imagen anterior">${ico('chevron-left')}</button>
        <img alt="">
        <button type="button" class="visor-flecha" data-dir="1" aria-label="Imagen siguiente">${ico('chevron-right')}</button>
      </div>
      <div class="visor-pie"></div>
    </div>`);
  const img = $('img', v);
  const mostrar = () => {
    const item = imagenes[i];
    img.src = item.src; img.alt = item.titulo || '';
    $('.visor-pie', v).textContent = item.titulo || '';
    $('.visor-contador', v).textContent = `${i + 1} / ${imagenes.length}`;
  };
  const mover = (d) => { i = (i + d + imagenes.length) % imagenes.length; mostrar(); };
  const cerrar = () => { document.removeEventListener('keydown', teclas); v.remove(); document.body.style.overflow = ''; };
  const teclas = (e) => { if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); };
  v.addEventListener('click', (e) => {
    const f = e.target.closest('[data-dir]');
    if (f) mover(Number(f.dataset.dir));
    else if (e.target.closest('.boton-cerrar') || e.target === v || e.target.classList.contains('visor-escena')) cerrar();
  });
  document.addEventListener('keydown', teclas);
  document.body.appendChild(v);
  document.body.style.overflow = 'hidden';
  if (imagenes.length < 2) v.querySelectorAll('.visor-flecha').forEach((b) => (b.hidden = true));
  mostrar();
  $('.boton-cerrar', v).focus();
}

// ---------- Aparición al desplazar ----------
let observador = null;
export function activarRevelado(raiz = document) {
  const elementos = raiz.querySelectorAll('.revelar:not(.visible)');
  if (!('IntersectionObserver' in window)) { elementos.forEach((e) => e.classList.add('visible')); return; }
  observador = observador || new IntersectionObserver((entradas) => {
    entradas.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visible'); observador.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  elementos.forEach((e) => observador.observe(e));
}
