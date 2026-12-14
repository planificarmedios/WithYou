// Vista previa de una página del sitio (#/vista-previa/:id), con el diseño público.
// Dentro del editor (iframe) recibe las secciones por mensajes, marca la sección elegida, avisa los clics
// y acepta bloques arrastrados desde la biblioteca. Abierta sola muestra el borrador (o ?version=N del historial).
// En la vista previa los enlaces y formularios no navegan ni envían nada.

import { paginasService } from '../services/paginas.js';
import { viajesService } from '../services/viajes.js';
import { renderPagina } from '../components/bloques.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';

const TIPO_ARRASTRE = 'application/x-withyou-bloque';

export async function render(ctx) {
  const id = ctx.params.id;
  const info = await paginasService.editor(id);
  if (!info) return (await import('./no-encontrado.js')).render(ctx);
  const enEditor = window.parent !== window;
  const raizHtml = document.documentElement;
  raizHtml.classList.add('es-previa');
  if (enEditor) raizHtml.classList.add('es-previa-editor');

  const version = Number(ctx.query.get('version')) || 0;
  const historica = version ? info.versiones.find((v) => v.version === version) : null;
  let secciones = historica ? historica.secciones : (info.borrador?.secciones || info.publicada.secciones);
  let seleccion = null;

  // {cantidad} de las portadas de Eventos y Viajes
  const publicos = await viajesService.publicos();
  const variables = { cantidad: id === 'eventos' ? publicos.filter((v) => v.modalidad === 'evento').length : publicos.length };

  const el = crear(`<div class="vista-previa">
    ${enEditor ? '' : `<div class="previa-aviso"><div class="contenedor">${ico('eye')}<span><strong>Vista previa${historica ? ` de la versión ${historica.version}` : info.borrador ? ' del borrador' : ''}</strong> · ${esc(info.titulo)}. ${historica || info.borrador ? 'No es lo que ven los visitantes.' : 'Es igual a lo publicado.'}</span><a class="btn btn-chico btn-borde" href="#/admin/contenido?pagina=${esc(id)}">${ico('arrow-left')}Volver al editor</a></div></div>`}
    <div class="previa-paginas"></div>
    <div class="previa-linea" hidden></div>
  </div>`);
  const lienzo = $('.previa-paginas', el);
  const linea = $('.previa-linea', el);

  const avisar = (mensaje) => { if (enEditor) window.parent.postMessage(mensaje, location.origin); };
  const encabezado = () => document.querySelector('.encabezado');
  function ajustarEncabezado() {
    const primera = secciones.find((s) => s.visible !== false);
    const e = encabezado();
    if (e) e.dataset.portada = primera?.tipo === 'hero' ? 'si' : 'no';
  }
  function marcar(desplazar) {
    $$('[data-seccion]', lienzo).forEach((n) => n.classList.toggle('previa-elegida', n.dataset.seccion === seleccion));
    const n = seleccion && $(`[data-seccion="${CSS.escape(seleccion)}"]`, lienzo);
    if (n && desplazar) n.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  let turno = 0;
  async function dibujar({ desplazar = false } = {}) {
    const mio = ++turno;
    const y = window.scrollY;
    const pagina = await renderPagina({ id, secciones }, { ...ctx, editor: true, variables });
    if (mio !== turno) return;
    if (info.fija) pagina.appendChild(crear(`<section class="previa-vacia previa-fija"><div class="contenedor"><div>${ico('layout-grid')}<strong>Catálogo de ${id === 'eventos' ? 'eventos' : 'viajes'}</strong><span>Se arma solo con las salidas publicadas en Viajes y traslados: buscador, filtros y tarjetas.</span></div></div></section>`));
    $$('.revelar', pagina).forEach((n) => n.classList.add('visible'));
    $$(':scope > [data-seccion]', pagina).forEach((n) => n.appendChild(crear('<span class="previa-marco" aria-hidden="true"></span>')));
    lienzo.replaceChildren(pagina);
    window.scrollTo(0, y);
    ajustarEncabezado();
    marcar(desplazar);
  }
  await dibujar();

  // Mensajes del editor (mismo origen y solo de la ventana que contiene la vista previa)
  function alMensaje(e) {
    if (!enEditor || e.source !== window.parent || e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
    if (e.data.tipo === 'wy-previa:secciones' && Array.isArray(e.data.secciones)) { secciones = e.data.secciones; seleccion = e.data.seleccion || null; dibujar({ desplazar: Boolean(e.data.desplazar) }); }
    if (e.data.tipo === 'wy-previa:seleccion') { seleccion = e.data.seleccion || null; marcar(e.data.desplazar !== false); }
  }
  window.addEventListener('message', alMensaje);

  // Nada navega ni se envía: un clic elige la sección
  function alClic(e) {
    if (!e.target.closest('.vista-previa, .sitio')) return;
    if (e.target.closest('.previa-aviso a')) return;
    const interactivo = e.target.closest('a, button, input, select, textarea, label, summary, [role="button"]');
    if (interactivo || enEditor) { e.preventDefault(); e.stopPropagation(); }
    const s = e.target.closest('[data-seccion]');
    if (enEditor && s) { seleccion = s.dataset.seccion; marcar(false); avisar({ tipo: 'wy-editor:seleccionar', id: seleccion }); }
  }
  const alEnviar = (e) => e.preventDefault();
  document.addEventListener('click', alClic, true);
  document.addEventListener('submit', alEnviar, true);

  // Bloques arrastrados desde la biblioteca del editor: se marca dónde caerían y se avisa al soltar
  function indiceSoltar(y) {
    const nodos = $$(':scope > .pagina-bloques > [data-seccion]', lienzo);
    let indice = nodos.length; let ref = null;
    for (let i = 0; i < nodos.length; i++) { const r = nodos[i].getBoundingClientRect(); if (y < r.top + r.height / 2) { indice = i; ref = r.top; break; } }
    if (ref === null) { const ultimo = nodos[nodos.length - 1]?.getBoundingClientRect(); ref = ultimo ? ultimo.bottom : 0; }
    const id = nodos[indice]?.dataset.seccion;
    return { indice: id ? secciones.findIndex((s) => s.id === id) : secciones.length, top: ref + window.scrollY };
  }
  const esBloque = (e) => [...(e.dataTransfer?.types || [])].includes(TIPO_ARRASTRE);
  function alArrastrar(e) {
    if (!enEditor || info.fija || !esBloque(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    const { top } = indiceSoltar(e.clientY);
    linea.hidden = false; linea.style.top = top + 'px';
  }
  function alSoltar(e) {
    if (!enEditor || info.fija || !esBloque(e)) return;
    e.preventDefault(); linea.hidden = true;
    const { indice } = indiceSoltar(e.clientY);
    avisar({ tipo: 'wy-editor:soltar', bloque: e.dataTransfer.getData(TIPO_ARRASTRE), indice });
  }
  const alSalirArrastre = (e) => { if (!e.relatedTarget) linea.hidden = true; };
  document.addEventListener('dragover', alArrastrar);
  document.addEventListener('drop', alSoltar);
  document.addEventListener('dragleave', alSalirArrastre);

  // El diseño público pone el encabezado según la ruta: se corrige al terminar de montar
  el.addEventListener('vista-montada', ajustarEncabezado);

  function limpiar() {
    if (location.hash.startsWith('#/vista-previa/')) return;
    window.removeEventListener('message', alMensaje);
    document.removeEventListener('click', alClic, true);
    document.removeEventListener('submit', alEnviar, true);
    document.removeEventListener('dragover', alArrastrar);
    document.removeEventListener('drop', alSoltar);
    document.removeEventListener('dragleave', alSalirArrastre);
    window.removeEventListener('hashchange', limpiar);
    raizHtml.classList.remove('es-previa', 'es-previa-editor');
  }
  window.addEventListener('hashchange', limpiar);
  setTimeout(() => avisar({ tipo: 'wy-editor:lista', id }), 0);
  return el;
}
