// Editor visual del sitio (etapa D): biblioteca de bloques, estructura de la página, vista previa y propiedades.
// Trabaja sobre el borrador de cada página (se guarda solo) y publica versiones; no genera ni guarda HTML, CSS ni código.
// Los formularios salen de los esquemas de bloques-esquema.js; los datos dinámicos se eligen, no se copian.

import { CONFIG, imagen } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { abrirModal, confirmar, avisar } from '../components/ui.js';
import { mejorarSelect } from '../components/desplegable.js';
import { actualizarQuery, leerHash } from '../router.js';
import { fechaNumerica } from '../components/format.js';
import { paginasService } from '../services/paginas.js';
import { viajesService } from '../services/viajes.js';
import { sesionService } from '../services/sesion.js';
import { cabecera, opciones } from './comun.js';
import { ESQUEMAS, BIBLIOTECA, GRUPOS, IMAGENES, ICONOS, DESTINOS, MAX_SECCIONES, normalizarProps, nuevoIdSeccion, resumenSeccion } from '../components/bloques-esquema.js';

const TIPO_ARRASTRE = 'application/x-withyou-bloque';
const TIPO_ORDEN = 'application/x-withyou-orden';
const MAX_HISTORIAL = 60;
const copia = (v) => structuredClone(v);
const fechaHora = (f) => (f ? `${fechaNumerica(f)} ${String(f).slice(11, 16)}` : '');
const nombreImagen = (n) => String(n).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
const editable = (el) => el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export async function render(ctx) {
  const paginas = (await paginasService.todas()).filter((p) => p.publicada);
  const viajes = await viajesService.publicos();
  let paginaId = paginas.some((p) => p.id === ctx.query.get('pagina')) ? ctx.query.get('pagina') : 'inicio';
  let info = null;
  let secciones = [];
  let seleccion = null;
  let vista = 'escritorio';
  let pestana = 'estructura';
  let pasado = [];
  let futuro = [];
  let ultimaEscritura = { ruta: '', momento: 0 };
  let previaLista = false;
  let estadoGuardado = '';
  const abiertos = new Set();

  const el = crear(`<div class="editor-sitio">
    ${cabecera({ titulo: 'Contenido del sitio', subtitulo: 'Armá cada página con bloques. Los precios, fechas y cupos se toman de cada módulo; acá solo elegís qué mostrar y cómo.' })}
    <div class="ed-barra">
      <div class="ed-barra-pagina">
        <label for="edPagina">Página</label>
        <select id="edPagina" class="control">${opciones(paginas.map((p) => [p.id, p.titulo]), paginaId)}</select>
        <span class="ed-estado" data-estado aria-live="polite"></span>
      </div>
      <div class="ed-barra-acciones">
        <div class="ed-grupo" role="group" aria-label="Historial de cambios">
          <button type="button" class="ed-icono-btn" data-deshacer title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${ico('undo-2')}</button>
          <button type="button" class="ed-icono-btn" data-rehacer title="Rehacer (Ctrl+Y)" aria-label="Rehacer">${ico('redo-2')}</button>
        </div>
        <div class="ed-segmento" role="group" aria-label="Vista previa">
          <button type="button" data-vista="escritorio" aria-pressed="true">${ico('monitor')}<span>Escritorio</span></button>
          <button type="button" data-vista="movil" aria-pressed="false">${ico('smartphone')}<span>Móvil</span></button>
        </div>
        <button type="button" class="ed-icono-btn ed-solo-ancho" data-ampliar title="Ocultar el menú lateral" aria-label="Ampliar el editor" aria-pressed="false">${ico('maximize-2')}</button>
        <a class="ed-icono-btn" data-abrir target="_blank" rel="noopener" title="Abrir la vista previa en otra pestaña" aria-label="Abrir la vista previa en otra pestaña">${ico('external-link')}</a>
        <button type="button" class="btn btn-chico btn-borde" data-versiones aria-label="Versiones">${ico('history')}<span>Versiones</span></button>
        <button type="button" class="btn btn-chico btn-borde" data-descartar aria-label="Descartar los cambios">${ico('rotate-ccw')}<span>Descartar</span></button>
        <button type="button" class="btn btn-chico btn-acento" data-publicar aria-label="Publicar">${ico('send')}<span>Publicar</span></button>
      </div>
    </div>
    <div class="ed-cuerpo">
      <aside class="ed-panel ed-izq" aria-label="Bloques de la página">
        <div class="ed-pestanas" role="tablist">
          <button type="button" role="tab" id="edTabEstructura" aria-controls="edPaneEstructura" data-pestana="estructura">${ico('layers')}Estructura</button>
          <button type="button" role="tab" id="edTabAgregar" aria-controls="edPaneAgregar" data-pestana="agregar">${ico('plus')}Agregar</button>
        </div>
        <div class="ed-pane" id="edPaneEstructura" role="tabpanel" aria-labelledby="edTabEstructura" data-pane="estructura">
          <ol class="ed-estructura" data-estructura></ol>
          <p class="ed-ayuda" data-ayuda-estructura></p>
        </div>
        <div class="ed-pane" id="edPaneAgregar" role="tabpanel" aria-labelledby="edTabAgregar" data-pane="agregar" hidden>
          <div class="ed-buscar">${ico('search')}<input type="search" class="control" data-buscar-bloque placeholder="Buscar un bloque…" aria-label="Buscar un bloque"></div>
          <div class="ed-biblioteca" data-biblioteca></div>
        </div>
      </aside>
      <section class="ed-centro" aria-label="Vista previa">
        <div class="ed-lienzo" data-lienzo>
          <div class="ed-marco" data-marco><iframe title="Vista previa de la página" data-iframe></iframe></div>
        </div>
      </section>
      <aside class="ed-panel ed-der" aria-label="Propiedades del bloque"><div data-props></div></aside>
    </div>
  </div>`);

  const iframe = $('[data-iframe]', el);
  const lienzo = $('[data-lienzo]', el);
  const marco = $('[data-marco]', el);
  const estructura = $('[data-estructura]', el);
  const panelProps = $('[data-props]', el);
  const selectPagina = $('#edPagina', el);
  mejorarSelect(selectPagina, { buscar: false });

  const actual = () => secciones.find((s) => s.id === seleccion) || null;
  const instantanea = () => JSON.stringify({ secciones, seleccion });

  // ---------- Historial (deshacer / rehacer) ----------
  function registrar() { pasado.push(instantanea()); if (pasado.length > MAX_HISTORIAL) pasado.shift(); futuro = []; ultimaEscritura = { ruta: '', momento: 0 }; }
  function registrarEscritura(ruta) {
    const ahora = Date.now();
    if (ultimaEscritura.ruta !== ruta || ahora - ultimaEscritura.momento > 1200) registrar();
    ultimaEscritura = { ruta, momento: ahora };
  }
  function volver(desde, hacia) {
    if (!desde.length) return;
    hacia.push(instantanea());
    const e = JSON.parse(desde.pop());
    secciones = e.secciones;
    seleccion = secciones.some((s) => s.id === e.seleccion) ? e.seleccion : null;
    ultimaEscritura = { ruta: '', momento: 0 };
    cambio();
  }
  const deshacer = () => volver(pasado, futuro);
  const rehacer = () => volver(futuro, pasado);

  // ---------- Guardado del borrador ----------
  let temporizador = null;
  async function guardarAhora() {
    clearTimeout(temporizador); temporizador = null;
    try {
      await paginasService.guardarBorrador(paginaId, secciones);
      info = await paginasService.editor(paginaId);
      estadoGuardado = '';
    } catch (e) { estadoGuardado = 'error'; avisar('No se pudo guardar el borrador', e.message, 'error'); }
    pintarEstado();
  }
  function programarGuardado() { estadoGuardado = 'guardando'; pintarEstado(); clearTimeout(temporizador); temporizador = setTimeout(guardarAhora, 450); }

  // ---------- Vista previa ----------
  let envio = null;
  function enviarPrevia({ desplazar = false, inmediato = false } = {}) {
    if (!previaLista) return;
    const mandar = () => iframe.contentWindow?.postMessage({ tipo: 'wy-previa:secciones', secciones, seleccion, desplazar }, location.origin);
    clearTimeout(envio);
    if (inmediato) mandar(); else envio = setTimeout(mandar, 140);
  }
  function cargarPrevia() {
    previaLista = false;
    iframe.src = `${location.pathname}${location.search}#/vista-previa/${encodeURIComponent(paginaId)}`;
    $('[data-abrir]', el).href = `#/vista-previa/${encodeURIComponent(paginaId)}`;
  }
  const ANCHO = { escritorio: 1280, movil: 390 };
  function escalar() {
    const ancho = ANCHO[vista];
    const disponible = Math.max(lienzo.clientWidth - (vista === 'movil' ? 24 : 0), 200);
    const escala = Math.min(1, disponible / ancho);
    const alto = lienzo.clientHeight - (vista === 'movil' ? 24 : 0);
    marco.style.width = `${Math.round(ancho * escala)}px`;
    marco.style.height = `${alto}px`;
    iframe.style.width = `${ancho}px`;
    iframe.style.height = `${Math.round(alto / escala)}px`;
    iframe.style.transform = `scale(${escala})`;
    lienzo.dataset.vista = vista;
  }
  const observador = new ResizeObserver(escalar);
  observador.observe(lienzo);

  function alMensaje(e) {
    if (e.origin !== location.origin || e.source !== iframe.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.tipo === 'wy-editor:lista' && e.data.id === paginaId) { previaLista = true; enviarPrevia({ inmediato: true, desplazar: Boolean(seleccion) }); }
    if (e.data.tipo === 'wy-editor:seleccionar') seleccionar(e.data.id, { desdePrevia: true });
    if (e.data.tipo === 'wy-editor:soltar') agregar(String(e.data.bloque || ''), Number.isInteger(e.data.indice) ? e.data.indice : null);
  }
  window.addEventListener('message', alMensaje);

  // ---------- Pintado ----------
  function pintarEstado() {
    const nodo = $('[data-estado]', el);
    const hayBorrador = Boolean(info?.borrador);
    if (estadoGuardado === 'guardando') nodo.innerHTML = `<span class="ed-guardando">${ico('refresh-cw')}Guardando…</span>`;
    else if (estadoGuardado === 'error') nodo.innerHTML = `<span class="chip chip-coral">${ico('triangle-alert')}Sin guardar</span>`;
    else nodo.innerHTML = hayBorrador
      ? `<span class="chip chip-sol">${ico('pencil')}Borrador sin publicar</span><small>Guardado ${esc(fechaHora(info.borrador.fecha).slice(-5))}</small>`
      : `<span class="chip chip-mar">${ico('circle-check')}Publicada · versión ${info?.publicada.version ?? ''}</span>`;
    $('[data-publicar]', el).disabled = !hayBorrador || estadoGuardado === 'guardando';
    $('[data-descartar]', el).disabled = !hayBorrador;
    $('[data-deshacer]', el).disabled = !pasado.length;
    $('[data-rehacer]', el).disabled = !futuro.length;
  }

  function pintarPestanas() {
    $$('[data-pestana]', el).forEach((b) => { const activa = b.dataset.pestana === pestana; b.setAttribute('aria-selected', String(activa)); b.tabIndex = activa ? 0 : -1; });
    $$('[data-pane]', el).forEach((p) => { p.hidden = p.dataset.pane !== pestana; });
  }

  function pintarEstructura() {
    const fija = info.fija;
    estructura.innerHTML = secciones.length ? secciones.map((s, i) => {
      const esq = ESQUEMAS[s.tipo];
      const nombre = esq?.nombre || s.tipo;
      const resumen = resumenSeccion(s);
      const oculta = s.visible === false;
      return `<li class="ed-item ${s.id === seleccion ? 'activo' : ''} ${oculta ? 'oculta' : ''}" data-id="${esc(s.id)}" ${fija ? '' : 'draggable="true"'}>
        ${fija ? '' : `<span class="ed-asa" aria-hidden="true">${ico('grip-vertical')}</span>`}
        <button type="button" class="ed-item-sel" data-sel aria-pressed="${s.id === seleccion}">
          <span class="ed-item-icono">${ico(esq?.icono || 'layers')}</span>
          <span class="ed-item-texto"><strong>${esc(nombre)}${oculta ? ' <em>· oculto</em>' : ''}</strong>${resumen ? `<small>${esc(resumen)}</small>` : ''}</span>
        </button>
        ${fija ? '' : `<span class="ed-item-acc">
          <button type="button" data-mover="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(nombre)}" title="Subir">${ico('chevron-up')}</button>
          <button type="button" data-mover="1" ${i === secciones.length - 1 ? 'disabled' : ''} aria-label="Bajar ${esc(nombre)}" title="Bajar">${ico('chevron-down')}</button>
          <button type="button" data-visible aria-pressed="${oculta}" aria-label="${oculta ? 'Mostrar' : 'Ocultar'} ${esc(nombre)}" title="${oculta ? 'Mostrar' : 'Ocultar'}">${ico(oculta ? 'eye-off' : 'eye')}</button>
          <button type="button" data-duplicar aria-label="Duplicar ${esc(nombre)}" title="Duplicar">${ico('copy')}</button>
          <button type="button" data-eliminar aria-label="Eliminar ${esc(nombre)}" title="Eliminar">${ico('trash-2')}</button>
        </span>`}
      </li>`;
    }).join('') : `<li class="ed-vacio">${ico('layers')}<span>La página no tiene bloques. Agregá el primero desde «Agregar bloque».</span></li>`;
    $('[data-ayuda-estructura]', el).innerHTML = fija
      ? `${ico('info')}En esta página el catálogo se arma solo con las salidas publicadas: acá se edita su portada.`
      : `${ico('info')}Arrastrá los bloques para ordenarlos, o usá las flechas. Tocá un bloque en la vista previa para editarlo.`;
    $$('[data-pestana="agregar"]', el).forEach((b) => { b.disabled = fija; });
  }

  function pintarBiblioteca() {
    const filtro = $('[data-buscar-bloque]', el).value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const coincide = (b) => !filtro || `${b.nombre} ${b.descripcion} ${b.grupo}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(filtro);
    const html = GRUPOS.map((g) => {
      const lista = BIBLIOTECA.filter((b) => b.grupo === g && coincide(b));
      return lista.length ? `<div class="ed-bib-grupo"><h3>${esc(g)}</h3>${lista.map((b) => `<button type="button" class="ed-bib-item" draggable="true" data-bloque="${esc(b.id)}" title="Tocá para agregarlo o arrastralo a la página">
        <span class="ed-item-icono">${ico(b.icono || ESQUEMAS[b.tipo]?.icono || 'layers')}</span><span><strong>${esc(b.nombre)}</strong><small>${esc(b.descripcion)}</small></span>${ico('plus', 'ed-bib-mas')}</button>`).join('')}</div>` : '';
    }).join('');
    $('[data-biblioteca]', el).innerHTML = html || `<p class="ed-ayuda">${ico('search')}No hay bloques con ese nombre.</p>`;
  }

  // ---------- Formulario de propiedades ----------
  function opcionesEnlace(valor, opcional) {
    const conocidos = new Set([...DESTINOS.map(([v]) => v), ...viajes.map((v) => `#/sitio/viajes/${v.slug}`)]);
    const paginasHtml = DESTINOS.filter(([v]) => !v.startsWith('accion:')).map(([v, t]) => `<option value="${esc(v)}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const accionesHtml = DESTINOS.filter(([v]) => v.startsWith('accion:')).map(([v, t]) => `<option value="${esc(v)}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const viajesHtml = viajes.map((v) => { const d = `#/sitio/viajes/${v.slug}`; return `<option value="${esc(d)}" ${d === valor ? 'selected' : ''}>${esc(v.nombre)}</option>`; }).join('');
    return `${opcional ? `<option value="" ${!valor ? 'selected' : ''}>Sin enlace</option>` : ''}${valor && !conocidos.has(valor) ? `<option value="${esc(valor)}" selected>Actual: ${esc(valor)}</option>` : ''}
      <optgroup label="Páginas del sitio">${paginasHtml}</optgroup><optgroup label="Acciones">${accionesHtml}</optgroup><optgroup label="Un viaje o evento">${viajesHtml}</optgroup>`;
  }

  function control(f, valor, ruta) {
    const id = 'ed-' + ruta.replace(/\./g, '-');
    const etiqueta = `<label for="${id}">${esc(f.etiqueta)}${f.opcional ? ' <span class="opcional">(opcional)</span>' : ''}</label>`;
    const ayuda = f.ayuda ? `<small class="ayuda">${esc(f.ayuda)}</small>` : '';
    const campo = (interior, extra = '') => `<div class="ed-campo ${extra}">${interior}${ayuda}</div>`;
    switch (f.tipo) {
      case 'texto': return campo(`${etiqueta}<input class="control" id="${id}" data-ruta="${ruta}" value="${esc(valor ?? '')}" maxlength="${f.max}">`);
      case 'area': return campo(`${etiqueta}<textarea class="control" id="${id}" data-ruta="${ruta}" rows="${f.filas}" maxlength="${f.max}">${esc(valor ?? '')}</textarea>`);
      case 'numero': return campo(`${etiqueta}<input class="control" type="number" inputmode="numeric" id="${id}" data-ruta="${ruta}" value="${esc(valor ?? f.min)}" min="${f.min}" max="${f.max}" step="1">`, 'ed-campo-corto');
      case 'casilla': return campo(`<label class="casilla-regla"><input type="checkbox" id="${id}" data-ruta="${ruta}" ${valor ? 'checked' : ''}><span><strong>${esc(f.etiqueta)}</strong></span></label>`);
      case 'opcion': {
        const v = f.opciones.some(([x]) => x === valor) ? valor : (valor === true && f.verdadero) ? f.verdadero : f.opciones[0][0];
        return campo(`${etiqueta}<select class="control" id="${id}" data-ruta="${ruta}">${opciones(f.opciones, v)}</select>`);
      }
      case 'imagen': return campo(`<span class="ed-etiqueta">${esc(f.etiqueta)}</span><div class="ed-imagen"><img src="${imagen(valor || IMAGENES[0], true)}" alt=""><div><span>${esc(nombreImagen(valor || ''))}</span><button type="button" class="btn btn-chico btn-borde" data-elegir-imagen="${ruta}">${ico('image')}Cambiar imagen</button></div></div>`);
      case 'enlace': return campo(`${etiqueta}<select class="control" id="${id}" data-ruta="${ruta}">${opcionesEnlace(valor || '', f.opcional)}</select>`);
      case 'icono': {
        const lista = valor && !ICONOS.includes(valor) ? [valor, ...ICONOS] : ICONOS;
        return campo(`${etiqueta}<div class="ed-icono-campo"><span class="ed-icono-prev" aria-hidden="true">${valor ? ico(valor) : ''}</span><select class="control" id="${id}" data-ruta="${ruta}">${f.opcional ? `<option value="">Sin ícono</option>` : ''}${opciones(lista.map((x) => [x, nombreImagen(x)]), valor || '')}</select></div>`);
      }
      case 'lista': {
        const items = Array.isArray(valor) ? valor : [];
        return campo(`<span class="ed-etiqueta">${esc(f.etiqueta)}</span><div class="ed-lista">${items.map((x, i) => `<div class="ed-lista-fila"><input class="control" data-ruta="${ruta}.${i}" value="${esc(x)}" maxlength="${f.maxTexto}" aria-label="${esc(f.etiqueta)} ${i + 1}"><button type="button" class="ed-icono-btn" data-quitar-lista="${ruta}" data-i="${i}" aria-label="Quitar ${i + 1}">${ico('x')}</button></div>`).join('')}
          <button type="button" class="btn-texto" data-agregar-lista="${ruta}" ${items.length >= f.max ? 'disabled' : ''}>${ico('plus')}Agregar</button></div>`);
      }
      case 'items': {
        const items = Array.isArray(valor) ? valor : [];
        return `<fieldset class="ed-items"><legend>${esc(f.etiqueta)} <span class="texto-suave">(${items.length} de ${f.max})</span></legend>
          ${items.map((it, i) => {
            const clave = `${seleccion}:${ruta}.${i}`;
            const titulo = it?.[f.titulo] || `Elemento ${i + 1}`;
            return `<details class="ed-item-prop" data-abierto="${esc(clave)}" ${abiertos.has(clave) ? 'open' : ''}>
              <summary><span class="ed-item-prop-titulo">${i + 1}. ${esc(titulo)}</span><span class="ed-item-acc">
                <button type="button" data-mover-item="${ruta}" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${i + 1}">${ico('chevron-up')}</button>
                <button type="button" data-mover-item="${ruta}" data-i="${i}" data-d="1" ${i === items.length - 1 ? 'disabled' : ''} aria-label="Bajar ${i + 1}">${ico('chevron-down')}</button>
                <button type="button" data-quitar-item="${ruta}" data-i="${i}" aria-label="Quitar ${i + 1}">${ico('trash-2')}</button></span></summary>
              <div class="ed-campos">${f.campos.map((c) => control(c, it?.[c.clave], `${ruta}.${i}.${c.clave}`)).join('')}</div>
            </details>`;
          }).join('')}
          <button type="button" class="btn btn-chico btn-borde" data-agregar-item="${ruta}" ${items.length >= f.max ? 'disabled' : ''}>${ico('plus')}Agregar</button></fieldset>`;
      }
      default: return '';
    }
  }

  function pintarPropiedades() {
    const s = actual();
    const desplazamiento = panelProps.parentElement.scrollTop;
    if (!s) {
      panelProps.innerHTML = `<div class="ed-props-vacio">${ico('pencil')}<h2>${esc(info.titulo)}</h2>
        <p>Elegí un bloque en la estructura o tocalo en la vista previa para cambiar sus textos, imágenes y botones.</p>
        <ul><li>${ico('check')}Los cambios se guardan solos como borrador.</li><li>${ico('check')}El sitio no cambia hasta que tocás «Publicar».</li><li>${ico('check')}Cada publicación queda en «Versiones» y se puede restaurar.</li></ul>
        <p class="texto-suave">Dirección: ${esc(info.ruta)}</p></div>`;
      return;
    }
    const esq = ESQUEMAS[s.tipo];
    if (!esq) { panelProps.innerHTML = `<div class="ed-props-vacio">${ico('triangle-alert')}<p>Este bloque no se puede editar en esta versión.</p></div>`; return; }
    panelProps.innerHTML = `<div class="ed-props-cabecera"><span class="ed-item-icono">${ico(esq.icono)}</span><div><h2>${esc(esq.nombre)}</h2>${s.visible === false ? '<span class="chip chip-gris">Oculto en el sitio</span>' : ''}</div>
      <button type="button" class="ed-icono-btn" data-deseleccionar aria-label="Cerrar las propiedades" title="Cerrar">${ico('x')}</button></div>
      ${esq.dinamico ? `<p class="ed-dinamico">${ico('refresh-cw')}${esc(esq.dinamico)}</p>` : ''}
      <form class="ed-form" data-form novalidate>${esq.campos.map((f) => control(f, s.props?.[f.clave], f.clave)).join('')}</form>`;
    $$('select[data-ruta]', panelProps).forEach((sel) => mejorarSelect(sel, { buscar: sel.options.length > 12 }));
    panelProps.parentElement.scrollTop = desplazamiento;
  }

  // Lectura y escritura por ruta (por ejemplo «pasos.1.titulo»)
  const partes = (ruta) => ruta.split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x));
  function leer(obj, ruta) { return partes(ruta).reduce((o, k) => (o == null ? undefined : o[k]), obj); }
  function escribir(obj, ruta, valor) {
    const p = partes(ruta);
    let o = obj;
    p.slice(0, -1).forEach((k, i) => { if (o[k] == null || typeof o[k] !== 'object') o[k] = typeof p[i + 1] === 'number' ? [] : {}; o = o[k]; });
    o[p[p.length - 1]] = valor;
  }
  const campoDe = (s, ruta) => ESQUEMAS[s.tipo]?.campos.find((f) => f.clave === ruta.split('.')[0]);

  function aplicar(ruta, valor, { escritura = false, repintar = false } = {}) {
    const s = actual();
    if (!s) return;
    if (escritura) registrarEscritura(`${s.id}:${ruta}`); else registrar();
    s.props = s.props || {};
    escribir(s.props, ruta, valor);
    s.props = normalizarProps(s.tipo, s.props);
    cambio({ props: repintar });
  }

  // ---------- Operaciones sobre la estructura ----------
  function cambio({ props = true, desplazar = false } = {}) {
    pintarEstructura();
    if (props) pintarPropiedades();
    enviarPrevia({ desplazar });
    programarGuardado();
  }
  function seleccionar(id, { desdePrevia = false } = {}) {
    seleccion = secciones.some((s) => s.id === id) ? id : null;
    pintarEstructura();
    pintarPropiedades();
    if (!desdePrevia && previaLista) iframe.contentWindow?.postMessage({ tipo: 'wy-previa:seleccion', seleccion }, location.origin);
    if (desdePrevia && seleccion && window.matchMedia('(max-width: 860px)').matches) el.querySelector('.ed-der')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function agregar(bloqueId, indice = null) {
    if (info.fija) return;
    const b = BIBLIOTECA.find((x) => x.id === bloqueId);
    if (!b) return;
    if (secciones.length >= MAX_SECCIONES) { avisar('La página está completa', `Una página puede tener hasta ${MAX_SECCIONES} bloques.`, 'error'); return; }
    registrar();
    const s = { id: nuevoIdSeccion(b.tipo), tipo: b.tipo, visible: true, props: copia(b.props) };
    const posicion = indice ?? (seleccion ? secciones.findIndex((x) => x.id === seleccion) + 1 : secciones.length);
    secciones.splice(Math.max(0, Math.min(posicion, secciones.length)), 0, s);
    seleccion = s.id;
    pestana = 'estructura';
    pintarPestanas();
    cambio({ desplazar: true });
    avisar('Bloque agregado', `${b.nombre}: completá sus datos a la derecha.`);
  }
  function moverA(id, destino) {
    const desde = secciones.findIndex((s) => s.id === id);
    if (desde < 0) return;
    const hasta = Math.max(0, Math.min(destino > desde ? destino - 1 : destino, secciones.length - 1));
    if (hasta === desde) return;
    registrar();
    const [s] = secciones.splice(desde, 1);
    secciones.splice(hasta, 0, s);
    cambio({ props: false });
  }
  async function eliminar(id) {
    const s = secciones.find((x) => x.id === id);
    if (!s) return;
    const ok = await confirmar({ titulo: 'Eliminar el bloque', texto: `Se quita «${ESQUEMAS[s.tipo]?.nombre || s.tipo}» del borrador. Podés deshacerlo con «Deshacer».`, aceptar: 'Eliminar', peligro: true });
    if (!ok) return;
    registrar();
    secciones = secciones.filter((x) => x.id !== id);
    if (seleccion === id) seleccion = null;
    cambio();
  }
  function duplicar(id) {
    const i = secciones.findIndex((x) => x.id === id);
    if (i < 0) return;
    if (secciones.length >= MAX_SECCIONES) { avisar('La página está completa', `Una página puede tener hasta ${MAX_SECCIONES} bloques.`, 'error'); return; }
    registrar();
    const s = { ...copia(secciones[i]), id: nuevoIdSeccion(secciones[i].tipo) };
    secciones.splice(i + 1, 0, s);
    seleccion = s.id;
    cambio({ desplazar: true });
  }
  function alternarVisible(id) {
    const s = secciones.find((x) => x.id === id);
    if (!s) return;
    registrar();
    s.visible = s.visible === false;
    cambio();
  }

  // ---------- Carga de una página ----------
  async function cargar(id) {
    if (temporizador) await guardarAhora();
    paginaId = id;
    info = await paginasService.editor(id);
    secciones = copia(info.borrador?.secciones || info.publicada.secciones);
    seleccion = null; pasado = []; futuro = []; estadoGuardado = ''; abiertos.clear();
    if (info.fija) pestana = 'estructura';
    actualizarQuery({ pagina: id === 'inicio' ? '' : id });
    pintarPestanas(); pintarEstructura(); pintarBiblioteca(); pintarPropiedades(); pintarEstado();
    cargarPrevia();
  }

  // ---------- Selector de imágenes ----------
  function elegirImagen(actualImg) {
    return new Promise((resolver) => {
      let elegida = null;
      const cont = crear(`<div class="ed-galeria-sel">
        <div class="ed-buscar">${ico('search')}<input type="search" class="control" placeholder="Buscar por nombre…" aria-label="Buscar una imagen"></div>
        <div class="ed-galeria-grilla">${IMAGENES.map((n) => `<button type="button" data-img="${n}" class="${n === actualImg ? 'activa' : ''}" aria-pressed="${n === actualImg}"><img src="${imagen(n, true)}" alt="" loading="lazy"><span>${esc(nombreImagen(n))}</span></button>`).join('')}</div>
        <p class="texto-suave">${ico('info')}En la demostración se usa la biblioteca de imágenes del sitio. La carga de imágenes propias llega con la versión de producción.</p>
      </div>`);
      const m = abrirModal({ titulo: 'Elegir una imagen', subtitulo: 'Biblioteca de imágenes del sitio', contenido: cont, ancho: true, alCerrar: () => resolver(elegida) });
      $('input', cont).addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(); $$('[data-img]', cont).forEach((b) => { b.hidden = q && !nombreImagen(b.dataset.img).toLowerCase().includes(q); }); });
      cont.addEventListener('click', (e) => { const b = e.target.closest('[data-img]'); if (b) { elegida = b.dataset.img; m.cerrar(); } });
    });
  }

  // ---------- Versiones y publicación ----------
  function diferencias(antes, despues) {
    const a = new Map(antes.map((s) => [s.id, s]));
    const d = new Map(despues.map((s) => [s.id, s]));
    const agregados = despues.filter((s) => !a.has(s.id)).length;
    const quitados = antes.filter((s) => !d.has(s.id)).length;
    const modificados = despues.filter((s) => a.has(s.id) && JSON.stringify(s) !== JSON.stringify(a.get(s.id))).length;
    const comunesA = antes.filter((s) => d.has(s.id)).map((s) => s.id).join();
    const comunesD = despues.filter((s) => a.has(s.id)).map((s) => s.id).join();
    return { agregados, quitados, modificados, orden: comunesA !== comunesD };
  }
  async function publicar() {
    await guardarAhora();
    if (!info.borrador) { avisar('No hay cambios para publicar', 'El borrador es igual a lo publicado.', 'info'); return; }
    const d = diferencias(info.publicada.secciones, info.borrador.secciones);
    const lineas = [d.agregados && `${d.agregados} ${d.agregados === 1 ? 'bloque nuevo' : 'bloques nuevos'}`, d.quitados && `${d.quitados} ${d.quitados === 1 ? 'bloque quitado' : 'bloques quitados'}`, d.modificados && `${d.modificados} ${d.modificados === 1 ? 'bloque modificado' : 'bloques modificados'}`, d.orden && 'cambio de orden'].filter(Boolean);
    const cont = crear(`<div class="ed-publicar">
      <p>Se publica la versión <strong>${info.publicada.version + 1}</strong> de «${esc(info.titulo)}». Desde ese momento es lo que ven los visitantes.</p>
      <ul class="ed-cambios">${lineas.map((l) => `<li>${ico('check')}${esc(l)}</li>`).join('')}</ul>
      <div class="campo"><label for="edNota">Nota de la versión <span class="opcional">(opcional)</span></label><input class="control" id="edNota" maxlength="200" placeholder="Por ejemplo: nueva promoción de verano"></div>
      <p class="texto-suave">${ico('history')}La versión actual pasa al historial y se puede restaurar cuando quieras.</p>
    </div>`);
    const m = abrirModal({ titulo: 'Publicar la página', contenido: cont, pie: `<button type="button" class="btn btn-borde" data-cerrar>Cancelar</button><button type="button" class="btn btn-acento" data-confirmar-publicar>${ico('send')}Publicar ahora</button>` });
    $('[data-confirmar-publicar]', m.elemento).addEventListener('click', async () => {
      try {
        const nota = $('#edNota', m.elemento).value.trim();
        await paginasService.publicar(paginaId, { autor: sesionService.actual()?.nombre || '', nota });
        m.cerrar();
        info = await paginasService.editor(paginaId);
        secciones = copia(info.publicada.secciones);
        pintarEstado(); pintarEstructura();
        avisar('Página publicada', `Versión ${info.publicada.version}: ya se ve en el sitio.`);
      } catch (e) { avisar('No se pudo publicar', e.message, 'error'); }
    });
  }
  async function descartar() {
    if (!info.borrador) return;
    const ok = await confirmar({ titulo: 'Descartar los cambios', texto: 'El borrador vuelve a ser igual a la versión publicada. Podés recuperarlo con «Deshacer» mientras sigas en esta pantalla.', aceptar: 'Descartar', peligro: true });
    if (!ok) return;
    registrar();
    clearTimeout(temporizador); temporizador = null;
    await paginasService.descartarBorrador(paginaId);
    info = await paginasService.editor(paginaId);
    secciones = copia(info.publicada.secciones);
    if (!secciones.some((s) => s.id === seleccion)) seleccion = null;
    estadoGuardado = '';
    pintarEstructura(); pintarPropiedades(); pintarEstado(); enviarPrevia();
    avisar('Cambios descartados', 'La página quedó como la versión publicada.', 'info');
  }
  async function verVersiones() {
    await guardarAhora();
    const fila = (v, { publicada = false } = {}) => `<li class="ed-version ${publicada ? 'actual' : ''}">
      <div><strong>Versión ${v.version}${publicada ? ' · publicada' : ''}</strong><span>${esc(fechaHora(v.fecha))}${v.autor ? ` · ${esc(v.autor)}` : ''} · ${v.secciones.length} ${v.secciones.length === 1 ? 'bloque' : 'bloques'}</span>${v.nota ? `<small>${esc(v.nota)}</small>` : ''}</div>
      <div class="ed-version-acc">${publicada ? `<a class="btn btn-chico btn-borde" href="${esc(info.ruta)}" target="_blank" rel="noopener">${ico('external-link')}Ver en el sitio</a>`
        : `<a class="btn btn-chico btn-borde" href="#/vista-previa/${esc(paginaId)}?version=${v.version}" target="_blank" rel="noopener">${ico('eye')}Ver</a><button type="button" class="btn btn-chico btn-marca" data-restaurar="${v.version}">${ico('rotate-ccw')}Restaurar</button>`}</div></li>`;
    const cont = crear(`<div><ol class="ed-versiones">
      ${info.borrador ? `<li class="ed-version borrador"><div><strong>Borrador sin publicar</strong><span>Guardado ${esc(fechaHora(info.borrador.fecha))} · basado en la versión ${info.borrador.base}</span></div></li>` : ''}
      ${fila(info.publicada, { publicada: true })}
      ${info.versiones.map((v) => fila(v)).join('')}
    </ol>${info.versiones.length ? '' : '<p class="texto-suave">Todavía no hay versiones anteriores: aparecen acá cuando publicás cambios.</p>'}
    ${info.plantillas.length ? `<h3 class="titulo-chico">Plantillas de la página</h3><ol class="ed-versiones">${info.plantillas.map((t) => `<li class="ed-version"><div><strong>${esc(t.nombre)}</strong><span>${t.secciones.length} bloques${t.descripcion ? ` · ${esc(t.descripcion)}` : ''}</span></div><div class="ed-version-acc"><button type="button" class="btn btn-chico btn-borde" data-plantilla="${esc(t.id)}">${ico('layout-grid')}Usar como borrador</button></div></li>`).join('')}</ol>` : ''}
    <p class="texto-suave">${ico('info')}Restaurar carga esa versión en el borrador; el sitio no cambia hasta publicar. Se guardan las últimas 15 versiones.</p></div>`);
    const m = abrirModal({ titulo: 'Versiones de la página', subtitulo: info.titulo, contenido: cont, ancho: true });
    cont.addEventListener('click', async (e) => {
      const tp = e.target.closest('[data-plantilla]');
      if (tp) {
        const t = info.plantillas.find((x) => x.id === tp.dataset.plantilla);
        m.cerrar();
        const ok = await confirmar({ titulo: `Usar la plantilla «${t.nombre}»`, texto: 'Reemplaza el borrador con los bloques de la plantilla (podés deshacerlo). El sitio no cambia hasta que publiques.', aceptar: 'Usar la plantilla' });
        if (!ok) return;
        try {
          registrar();
          await paginasService.usarPlantilla(paginaId, t.id);
          info = await paginasService.editor(paginaId);
          secciones = copia(info.borrador?.secciones || info.publicada.secciones);
          seleccion = null;
          pintarEstructura(); pintarPropiedades(); pintarEstado(); enviarPrevia();
          avisar('Plantilla cargada', `«${t.nombre}» quedó como borrador.`);
        } catch (err) { avisar('No se pudo usar la plantilla', err.message, 'error'); }
        return;
      }
      const b = e.target.closest('[data-restaurar]');
      if (!b) return;
      const n = Number(b.dataset.restaurar);
      m.cerrar();
      const ok = await confirmar({ titulo: `Restaurar la versión ${n}`, texto: info.borrador ? 'Reemplaza el borrador actual (podés deshacerlo). El sitio no cambia hasta que publiques.' : 'Se carga en el borrador. El sitio no cambia hasta que publiques.', aceptar: 'Restaurar' });
      if (!ok) return;
      try {
        registrar();
        await paginasService.restaurar(paginaId, n);
        info = await paginasService.editor(paginaId);
        secciones = copia(info.borrador?.secciones || info.publicada.secciones);
        seleccion = null;
        pintarEstructura(); pintarPropiedades(); pintarEstado(); enviarPrevia();
        avisar('Versión restaurada', `La versión ${n} quedó como borrador: revisala y publicala cuando quieras.`);
      } catch (err) { avisar('No se pudo restaurar', err.message, 'error'); }
    });
  }

  // ---------- Eventos ----------
  selectPagina.addEventListener('change', () => cargar(selectPagina.value));
  el.addEventListener('click', async (e) => {
    const t = e.target;
    const pest = t.closest('[data-pestana]');
    if (pest && !pest.disabled) { pestana = pest.dataset.pestana; pintarPestanas(); if (pestana === 'agregar') $('[data-buscar-bloque]', el).focus(); return; }
    if (t.closest('[data-deshacer]')) return deshacer();
    if (t.closest('[data-rehacer]')) return rehacer();
    const bv = t.closest('[data-vista]');
    if (bv) { vista = bv.dataset.vista; $$('[data-vista]', el).forEach((b) => b.setAttribute('aria-pressed', String(b === bv))); escalar(); return; }
    const amp = t.closest('[data-ampliar]');
    if (amp) { const raiz = document.querySelector('.adm'); const activo = !raiz?.classList.contains('adm-editor-amplio'); raiz?.classList.toggle('adm-editor-amplio', activo); amp.setAttribute('aria-pressed', String(activo)); amp.title = activo ? 'Mostrar el menú lateral' : 'Ocultar el menú lateral'; return; }
    if (t.closest('[data-versiones]')) return verVersiones();
    if (t.closest('[data-descartar]')) return descartar();
    if (t.closest('[data-publicar]')) return publicar();
    const bib = t.closest('[data-bloque]');
    if (bib) return agregar(bib.dataset.bloque);
    const item = t.closest('.ed-item[data-id]');
    if (item) {
      const id = item.dataset.id;
      const mov = t.closest('[data-mover]');
      if (mov) { const i = secciones.findIndex((s) => s.id === id); const d = Number(mov.dataset.mover); moverA(id, d > 0 ? i + 2 : i - 1); $(`.ed-item[data-id="${CSS.escape(id)}"] [data-mover="${d}"]:not(:disabled)`, el)?.focus(); return; }
      if (t.closest('[data-visible]')) return alternarVisible(id);
      if (t.closest('[data-duplicar]')) return duplicar(id);
      if (t.closest('[data-eliminar]')) return eliminar(id);
      if (t.closest('[data-sel]')) return seleccionar(id === seleccion ? null : id);
    }
    if (t.closest('[data-deseleccionar]')) return seleccionar(null);
    // Propiedades: imágenes, listas e ítems
    const s = actual();
    if (!s) return;
    const bImg = t.closest('[data-elegir-imagen]');
    if (bImg) { const ruta = bImg.dataset.elegirImagen; const n = await elegirImagen(leer(s.props, ruta)); if (n) aplicar(ruta, n, { repintar: true }); return; }
    const agL = t.closest('[data-agregar-lista]');
    if (agL) { const ruta = agL.dataset.agregarLista; aplicar(ruta, [...(leer(s.props, ruta) || []), ''], { repintar: true }); $(`[data-ruta="${ruta}.${(leer(s.props, ruta) || []).length - 1}"]`, panelProps)?.focus(); return; }
    const qL = t.closest('[data-quitar-lista]');
    if (qL) { const ruta = qL.dataset.quitarLista; const arr = [...(leer(s.props, ruta) || [])]; arr.splice(Number(qL.dataset.i), 1); aplicar(ruta, arr, { repintar: true }); return; }
    const agI = t.closest('[data-agregar-item]');
    if (agI) { const ruta = agI.dataset.agregarItem; const f = campoDe(s, ruta); const arr = [...(leer(s.props, ruta) || [])]; abiertos.add(`${s.id}:${ruta}.${arr.length}`); arr.push(copia(f?.nuevo || {})); aplicar(ruta, arr, { repintar: true }); return; }
    const mI = t.closest('[data-mover-item]');
    if (mI) { e.preventDefault(); const ruta = mI.dataset.moverItem; const arr = [...(leer(s.props, ruta) || [])]; const i = Number(mI.dataset.i); const j = i + Number(mI.dataset.d); if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; const ai = abiertos.has(`${s.id}:${ruta}.${i}`); const aj = abiertos.has(`${s.id}:${ruta}.${j}`); abiertos[aj ? 'add' : 'delete'](`${s.id}:${ruta}.${i}`); abiertos[ai ? 'add' : 'delete'](`${s.id}:${ruta}.${j}`); aplicar(ruta, arr, { repintar: true }); return; }
    const qI = t.closest('[data-quitar-item]');
    if (qI) { e.preventDefault(); const ruta = qI.dataset.quitarItem; const arr = [...(leer(s.props, ruta) || [])]; arr.splice(Number(qI.dataset.i), 1); [...abiertos].filter((k) => k.startsWith(`${s.id}:${ruta}.`)).forEach((k) => abiertos.delete(k)); aplicar(ruta, arr, { repintar: true }); }
  });
  panelProps.addEventListener('toggle', (e) => { const d = e.target.closest?.('[data-abierto]'); if (d) d.open ? abiertos.add(d.dataset.abierto) : abiertos.delete(d.dataset.abierto); }, true);
  const valorDe = (c) => (c.type === 'checkbox' ? c.checked : c.type === 'number' ? Number(c.value) : c.value);
  panelProps.addEventListener('input', (e) => {
    const c = e.target;
    if (!c.dataset.ruta || c.type === 'checkbox' || c.tagName === 'SELECT') return;
    aplicar(c.dataset.ruta, valorDe(c), { escritura: true, repintar: false });
    // El título de un elemento de la lista se actualiza mientras se escribe
    const det = c.closest('details[data-abierto]');
    if (det) { const s = actual(); const ruta = c.dataset.ruta.split('.'); const f = campoDe(s, ruta[0]); if (f?.titulo && ruta[2] === f.titulo) $('.ed-item-prop-titulo', det).textContent = `${Number(ruta[1]) + 1}. ${c.value || `Elemento ${Number(ruta[1]) + 1}`}`; }
  });
  panelProps.addEventListener('change', (e) => {
    const c = e.target;
    if (!c.dataset.ruta || !(c.type === 'checkbox' || c.tagName === 'SELECT')) return;
    aplicar(c.dataset.ruta, valorDe(c));
    const prev = c.closest('.ed-icono-campo')?.querySelector('.ed-icono-prev');
    if (prev) prev.innerHTML = c.value ? ico(c.value) : '';
  });
  panelProps.addEventListener('submit', (e) => e.preventDefault());
  $('[data-buscar-bloque]', el).addEventListener('input', pintarBiblioteca);

  // Arrastrar: de la biblioteca a la estructura o a la vista previa, y para ordenar la estructura
  el.addEventListener('dragstart', (e) => {
    const bib = e.target.closest?.('[data-bloque]');
    if (bib) { e.dataTransfer.setData(TIPO_ARRASTRE, bib.dataset.bloque); e.dataTransfer.effectAllowed = 'copy'; el.classList.add('arrastrando'); return; }
    const item = e.target.closest?.('.ed-item[draggable="true"]');
    if (item) { e.dataTransfer.setData(TIPO_ORDEN, item.dataset.id); e.dataTransfer.effectAllowed = 'move'; item.classList.add('moviendo'); el.classList.add('arrastrando'); }
  });
  el.addEventListener('dragend', () => { el.classList.remove('arrastrando'); $$('.moviendo, .soltar-antes, .soltar-despues', el).forEach((n) => n.classList.remove('moviendo', 'soltar-antes', 'soltar-despues')); });
  function destinoEnEstructura(y) {
    const items = $$('.ed-item[data-id]', estructura);
    for (let i = 0; i < items.length; i++) { const r = items[i].getBoundingClientRect(); if (y < r.top + r.height / 2) return { indice: i, nodo: items[i], antes: true }; }
    return { indice: items.length, nodo: items[items.length - 1], antes: false };
  }
  estructura.addEventListener('dragover', (e) => {
    const tipos = [...e.dataTransfer.types];
    if (info.fija || !(tipos.includes(TIPO_ARRASTRE) || tipos.includes(TIPO_ORDEN))) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = tipos.includes(TIPO_ORDEN) ? 'move' : 'copy';
    $$('.soltar-antes, .soltar-despues', estructura).forEach((n) => n.classList.remove('soltar-antes', 'soltar-despues'));
    const d = destinoEnEstructura(e.clientY);
    d.nodo?.classList.add(d.antes ? 'soltar-antes' : 'soltar-despues');
  });
  estructura.addEventListener('drop', (e) => {
    if (info.fija) return;
    e.preventDefault();
    const d = destinoEnEstructura(e.clientY);
    const orden = e.dataTransfer.getData(TIPO_ORDEN);
    const bloque = e.dataTransfer.getData(TIPO_ARRASTRE);
    if (orden) moverA(orden, d.indice); else if (bloque) agregar(bloque, d.indice);
  });

  // Atajos de teclado y limpieza al salir de la pantalla
  function alTeclear(e) {
    if (!(e.ctrlKey || e.metaKey) || editable(e.target) || document.querySelector('.modal-fondo')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); }
    if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); rehacer(); }
  }
  document.addEventListener('keydown', alTeclear);
  const alOcultar = () => { if (temporizador) { clearTimeout(temporizador); paginasService.guardarBorrador(paginaId, secciones); } };
  window.addEventListener('pagehide', alOcultar);
  function alSalir() {
    if (leerHash().camino === '/admin/contenido') return;
    alOcultar();
    window.removeEventListener('message', alMensaje);
    window.removeEventListener('pagehide', alOcultar);
    window.removeEventListener('hashchange', alSalir);
    document.removeEventListener('keydown', alTeclear);
    observador.disconnect();
    document.querySelector('.adm')?.classList.remove('adm-editor-amplio');
  }
  window.addEventListener('hashchange', alSalir);

  await cargar(paginaId);
  requestAnimationFrame(escalar);
  document.title = `Contenido del sitio · ${CONFIG.nombre} Administración`;
  return el;
}
