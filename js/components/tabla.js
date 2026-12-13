// Tabla del panel: búsqueda mientras se escribe (sin acentos, con varias palabras), orden por columna,
// «Mostrar N», paginación completa y «Mostrando X a Y de Z». En pantallas angostas cada fila se ve como tarjeta.
//
// columnas: [{ clave, titulo, html(fila), orden?(fila) → valor, clase?, alinear?: 'der', ancho?, movil?: false (no se muestra como tarjeta) }]
// opciones: { filas, buscar(fila) → texto, porPagina = 10, vacio: { titulo, texto }, ordenInicial: { clave, dir }, alClic?(fila, evento), claveFila?(fila) }

import { crear, esc, ico, $, $$ } from './dom.js';
import { mejorarSelect } from './desplegable.js';

export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const OPCIONES_PAGINA = [10, 25, 50, 0];

export function crearTabla({ columnas, filas = [], buscar = null, porPagina = 10, vacio = {}, ordenInicial = null, alClic = null, claveFila = (f) => f.id, titulo = 'registros', marcador = 'Buscar…' }) {
  const estado = { texto: '', pagina: 1, porPagina, orden: ordenInicial ? { ...ordenInicial } : null, filas };
  const id = 'tb' + Math.random().toString(36).slice(2, 8);
  const el = crear(`
    <div class="tb">
      <div class="tb-barra">
        ${buscar ? `<label class="tb-buscar"><span class="sr-only">Buscar en ${esc(titulo)}</span>${ico('search')}<input type="search" class="control" placeholder="${esc(marcador)}" autocomplete="off"><button type="button" class="tb-limpiar" aria-label="Limpiar la búsqueda" hidden>${ico('x')}</button></label>` : ''}
        <div class="tb-filtros"></div>
        <label class="tb-cantidad">Mostrar <select class="control">${OPCIONES_PAGINA.map((n) => `<option value="${n}" ${n === porPagina ? 'selected' : ''}>${n || 'Todos'}</option>`).join('')}</select></label>
      </div>
      <div class="tb-marco">
        <table class="tb-tabla" id="${id}">
          <thead><tr>${columnas.map((c) => `<th scope="col" class="${c.alinear === 'der' ? 'der' : ''} ${c.clase || ''}" ${c.ancho ? `style="width:${c.ancho}"` : ''} ${c.orden ? `data-orden="${c.clave}" aria-sort="none"` : ''}>${c.orden ? `<button type="button" class="tb-orden">${esc(c.titulo)}${ico('chevron-down')}</button>` : esc(c.titulo)}</th>`).join('')}</tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <div class="tb-pie"><span class="tb-info" aria-live="polite"></span><nav class="tb-paginas" aria-label="Páginas"></nav></div>
    </div>`);
  const tbody = $('tbody', el);
  const entrada = $('.tb-buscar input', el);
  const limpiar = $('.tb-limpiar', el);

  const indice = new WeakMap();
  const textoDe = (f) => { if (!indice.has(f)) indice.set(f, normalizar(buscar(f))); return indice.get(f); };

  function visibles() {
    let lista = estado.filas;
    const palabras = normalizar(estado.texto).split(/\s+/).filter(Boolean);
    if (palabras.length && buscar) lista = lista.filter((f) => { const t = textoDe(f); return palabras.every((p) => t.includes(p)); });
    if (estado.orden) {
      const col = columnas.find((c) => c.clave === estado.orden.clave);
      if (col?.orden) {
        const s = estado.orden.dir === 'desc' ? -1 : 1;
        lista = [...lista].sort((a, b) => {
          const x = col.orden(a), y = col.orden(b);
          if (x === y) return 0;
          if (x === null || x === undefined || x === '') return 1;
          if (y === null || y === undefined || y === '') return -1;
          return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * s;
        });
      }
    }
    return lista;
  }

  function dibujar() {
    const lista = visibles();
    const total = lista.length;
    const tam = estado.porPagina || total || 1;
    const paginas = Math.max(1, Math.ceil(total / tam));
    if (estado.pagina > paginas) estado.pagina = paginas;
    const desde = (estado.pagina - 1) * tam;
    const pagina = lista.slice(desde, desde + tam);
    if (!total) {
      const filtrado = estado.texto || estado.filas.length;
      tbody.innerHTML = `<tr class="tb-vacia"><td colspan="${columnas.length}"><div class="vacio"><div class="vacio-ico">${ico(filtrado ? 'search' : (vacio.icono || 'clipboard-list'))}</div><h3>${esc(filtrado ? 'Sin resultados' : (vacio.titulo || 'Todavía no hay registros'))}</h3><p>${esc(filtrado ? 'Probá con otras palabras o quitá los filtros.' : (vacio.texto || ''))}</p></div></td></tr>`;
    } else {
      tbody.innerHTML = pagina.map((f) => `<tr data-fila="${esc(claveFila(f))}" ${alClic ? 'class="tb-clic"' : ''}>${columnas.map((c) => `<td class="${c.alinear === 'der' ? 'der' : ''} ${c.clase || ''} ${c.movil === false ? 'tb-sin-movil' : ''}" data-label="${esc(c.titulo)}">${c.html(f)}</td>`).join('')}</tr>`).join('');
    }
    $('.tb-info', el).textContent = total ? `Mostrando ${desde + 1} a ${Math.min(desde + tam, total)} de ${total} ${titulo}` + (estado.texto || total < estado.filas.length ? ` (de ${estado.filas.length} en total)` : '') : `0 ${titulo}`;
    const nav = $('.tb-paginas', el);
    if (paginas <= 1) { nav.innerHTML = ''; } else {
      const n = estado.pagina;
      const nums = [...new Set([1, n - 1, n, n + 1, paginas])].filter((x) => x >= 1 && x <= paginas).sort((a, b) => a - b);
      let html = `<button type="button" data-pag="${n - 1}" ${n === 1 ? 'disabled' : ''} aria-label="Página anterior">${ico('chevron-left')}</button>`;
      nums.forEach((x, i) => { if (i && x - nums[i - 1] > 1) html += '<span class="tb-salto">…</span>'; html += `<button type="button" data-pag="${x}" ${x === n ? 'aria-current="page" class="activa"' : ''}>${x}</button>`; });
      html += `<button type="button" data-pag="${n + 1}" ${n === paginas ? 'disabled' : ''} aria-label="Página siguiente">${ico('chevron-right')}</button>`;
      nav.innerHTML = html;
    }
    $$('th[data-orden]', el).forEach((th) => {
      const activo = estado.orden?.clave === th.dataset.orden;
      th.setAttribute('aria-sort', activo ? (estado.orden.dir === 'desc' ? 'descending' : 'ascending') : 'none');
      th.classList.toggle('ordenada', activo);
      th.classList.toggle('desc', activo && estado.orden.dir === 'desc');
    });
  }

  let espera = null;
  entrada?.addEventListener('input', () => {
    limpiar.hidden = !entrada.value;
    clearTimeout(espera);
    espera = setTimeout(() => { estado.texto = entrada.value; estado.pagina = 1; dibujar(); }, 120);
  });
  entrada?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && entrada.value) { e.stopPropagation(); entrada.value = ''; limpiar.hidden = true; estado.texto = ''; estado.pagina = 1; dibujar(); } });
  limpiar?.addEventListener('click', () => { entrada.value = ''; limpiar.hidden = true; estado.texto = ''; estado.pagina = 1; dibujar(); entrada.focus(); });
  $('.tb-cantidad select', el).addEventListener('change', (e) => { estado.porPagina = Number(e.target.value); estado.pagina = 1; dibujar(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pag]');
    if (b && !b.disabled) { estado.pagina = Number(b.dataset.pag); dibujar(); $('.tb-marco', el).scrollIntoView({ block: 'nearest' }); return; }
    const th = e.target.closest('th[data-orden]');
    if (th) {
      const clave = th.dataset.orden;
      estado.orden = estado.orden?.clave === clave ? { clave, dir: estado.orden.dir === 'asc' ? 'desc' : 'asc' } : { clave, dir: 'asc' };
      estado.pagina = 1; dibujar(); return;
    }
    if (alClic && !e.target.closest('a, button, input, select, label')) {
      const tr = e.target.closest('tr[data-fila]');
      if (tr) { const f = estado.filas.find((x) => String(claveFila(x)) === tr.dataset.fila); if (f) alClic(f, e); }
    }
  });

  mejorarSelect($('.tb-cantidad select', el));
  dibujar();
  return {
    elemento: el,
    filtros: $('.tb-filtros', el),
    // Filtros externos: vuelven a la página 1. Una recarga con los mismos filtros conserva la página.
    establecer(nuevas, { conservarPagina = false } = {}) { estado.filas = nuevas; if (!conservarPagina) estado.pagina = 1; dibujar(); },
    buscarTexto(texto) { if (entrada) { entrada.value = texto; limpiar.hidden = !texto; } estado.texto = texto; estado.pagina = 1; dibujar(); },
    cantidad: () => visibles().length
  };
}
