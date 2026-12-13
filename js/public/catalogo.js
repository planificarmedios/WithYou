// Catálogo de viajes con filtros (qué buscás, destino, región, fecha, categoría, moneda, precio y orden).
// «Eventos» (#/sitio/eventos) es el mismo catálogo con la modalidad fija y su propia portada (página «eventos»).
// La portada sale de la página «viajes» (bloques); los precios nunca se comparan entre pesos y dólares.

import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { viajesService } from '../services/viajes.js';
import { contenidoService } from '../services/contenido.js';
import { tarjetaViaje } from '../components/tarjetaViaje.js';
import { activarRevelado } from '../components/ui.js';
import { actualizarQuery } from '../router.js';
import { dinero, nombreMes } from '../components/format.js';
import { paginasService } from '../services/paginas.js';
import { BLOQUES } from '../components/bloques.js';
import { mejorarSelect } from '../components/desplegable.js';

// Control de precio por moneda: tope redondeado hacia arriba, mínimo y paso
const PASO = { ARS: 50000, USD: 500 };
const MINIMO = { ARS: 100000, USD: 500 };
const SALTO = { ARS: 10000, USD: 50 };
const topeDe = (lista, moneda) => {
  const precios = lista.filter((v) => v.moneda === moneda).map((v) => v.promocion?.precioFinal ?? v.precio);
  return precios.length ? Math.ceil(Math.max(...precios) / PASO[moneda]) * PASO[moneda] : MINIMO[moneda];
};

export async function render({ query, modalidadFija = '' }) {
  const [categorias, meses, todosLista, pagina] = await Promise.all([contenidoService.categorias(), viajesService.meses(), viajesService.publicos(), paginasService.publicada(modalidadFija === 'evento' ? 'eventos' : 'viajes')]);
  const todos = modalidadFija ? todosLista.filter((v) => (v.modalidad || 'turismo') === modalidadFija) : todosLista;
  const modDe = (c) => c.modalidad || 'turismo';
  const topes = { ARS: topeDe(todos, 'ARS'), USD: topeDe(todos, 'USD') };
  const monedaInicial = ['ARS', 'USD'].includes(query.get('moneda')) ? query.get('moneda') : '';
  const filtros = {
    modalidad: modalidadFija || (['evento', 'menores', 'turismo'].includes(query.get('modalidad')) ? query.get('modalidad') : ''),
    texto: query.get('texto') || '', region: query.get('region') || '', mes: query.get('mes') || '',
    categoria: query.get('categoria') || '', moneda: monedaInicial,
    precioMax: monedaInicial ? Number(query.get('precioMax')) || topes[monedaInicial] : 0,
    orden: query.get('orden') || 'fecha', soloDisponibles: query.get('soloDisponibles') === '1', conPromocion: query.get('promocion') === '1'
  };
  // Portada configurable (página «viajes»); si no existiera, la de siempre
  const portada = pagina?.secciones.find((s) => s.tipo === 'portada')?.props || (modalidadFija === 'evento'
    ? { antetitulo: 'Traslados a eventos', titulo: 'Próximos eventos desde Mar del Plata', texto: '{cantidad} eventos con traslado ida y vuelta.', imagen: 'estadio-celulares' }
    : { antetitulo: 'Viajes y destinos', titulo: 'Encontrá tu próximo viaje', texto: '{cantidad} salidas programadas por Argentina y el mundo.', imagen: 'dolomitas-bote' });

  const el = crear(`
  <div class="pagina-catalogo">
    ${BLOQUES.portada.html(portada, { vars: { cantidad: todos.length } })}
    <div class="contenedor catalogo">
      <button type="button" class="btn btn-borde btn-filtros" aria-expanded="false" aria-controls="panelFiltros">${ico('sliders-horizontal')}Filtros <span class="contador-filtros" hidden></span></button>
      <aside class="filtros tarjeta" id="panelFiltros" aria-label="Filtros">
        <form class="filtros-form">
          ${modalidadFija ? `<input type="hidden" name="modalidad" value="${esc(modalidadFija)}">` : `<fieldset class="campo"><legend class="etiqueta">Qué buscás</legend><div class="segmentado dos-filas">
            ${[['', 'Todo'], ['evento', 'Eventos'], ['menores', 'Para chicos'], ['turismo', 'Turismo']].map(([v, t]) => `<label><input type="radio" name="modalidad" value="${v}" ${filtros.modalidad === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}
          </div></fieldset>`}
          <div class="campo"><label for="fTexto">Buscar</label><div class="control-icono">${ico('search')}<input class="control" id="fTexto" name="texto" placeholder="${modalidadFija === 'evento' ? 'Evento, lugar o ciudad' : 'Evento, destino o país'}" value="${esc(filtros.texto)}"></div></div>
          <fieldset class="campo" data-solo-turismo><legend class="etiqueta">Región</legend><div class="segmentado">
            ${[['', 'Todas'], ['nacional', 'Argentina'], ['internacional', 'Exterior']].map(([v, t]) => `<label><input type="radio" name="region" value="${v}" ${filtros.region === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}
          </div></fieldset>
          <div class="campo"><label for="fMes">Mes de salida</label><select class="control" id="fMes" name="mes"><option value="">Cualquier mes</option>${meses.map((m) => `<option value="${m}" ${filtros.mes === m ? 'selected' : ''}>${esc(nombreMes(m))}</option>`).join('')}</select></div>
          <fieldset class="campo"><legend class="etiqueta">${modalidadFija === 'evento' ? 'Tipo de evento' : 'Tipo de salida'}</legend><div class="chips-filtro">
            <label><input type="radio" name="categoria" value="" ${!filtros.categoria ? 'checked' : ''}><span>Todos</span></label>
            ${categorias.filter((c) => !modalidadFija || modDe(c) === modalidadFija).map((c) => `<label data-modalidad="${esc(modDe(c))}"><input type="radio" name="categoria" value="${esc(c.id)}" ${filtros.categoria === c.id ? 'checked' : ''}><span>${ico(c.icono)}${esc(c.nombre)}</span></label>`).join('')}
          </div></fieldset>
          <fieldset class="campo" data-solo-turismo><legend class="etiqueta">Moneda del precio</legend><div class="segmentado">
            ${[['', 'Todas'], ['ARS', 'Pesos'], ['USD', 'Dólares']].map(([v, t]) => `<label><input type="radio" name="moneda" value="${v}" ${filtros.moneda === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}
          </div><p class="ayuda-campo">Los viajes por Argentina se cotizan en pesos y los del exterior, en dólares.</p></fieldset>
          <div class="campo campo-precio" ${filtros.moneda ? '' : 'hidden'}><label for="fPrecio">Precio máximo por persona: <strong class="valor-precio"></strong></label>
            <input type="range" class="rango" id="fPrecio" name="precioMax"></div>
          <label class="casilla"><input type="checkbox" name="conPromocion" ${filtros.conPromocion ? 'checked' : ''}><span>Solo viajes en promoción</span></label>
          <label class="casilla"><input type="checkbox" name="soloDisponibles" ${filtros.soloDisponibles ? 'checked' : ''}><span>Solo viajes con lugares disponibles</span></label>
          <button type="button" class="btn btn-borde btn-chico btn-bloque" data-limpiar>${ico('filter-x')}Limpiar filtros</button>
        </form>
      </aside>
      <section class="resultados" aria-live="polite">
        <div class="resultados-barra">
          <p class="resultados-total"></p>
          <div class="campo campo-orden"><label for="fOrden" class="sr-only">Ordenar por</label>
            <select class="control" id="fOrden" name="orden">
              <option value="fecha">Próximas salidas primero</option><option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option><option value="duracion">Más días de viaje</option></select></div>
        </div>
        <div class="filtros-activos"></div>
        <div class="grilla-viajes grilla-catalogo"></div>
      </section>
    </div>
  </div>`);

  const form = $('.filtros-form', el);
  const orden = $('#fOrden', el);
  orden.value = filtros.orden;
  mejorarSelect($('#fMes', el), { marcador: 'Buscar un mes…' });
  mejorarSelect(orden);
  const grilla = $('.grilla-catalogo', el);
  const rango = $('#fPrecio', el);
  const campoPrecio = $('.campo-precio', el);
  // Ajusta el control de precio a la moneda elegida (sin moneda no se filtra por precio)
  let monedaRango = '';
  const prepararRango = (moneda, valor) => {
    campoPrecio.hidden = !moneda;
    if (!moneda) { monedaRango = ''; return; }
    if (moneda !== monedaRango) {
      rango.min = MINIMO[moneda]; rango.max = topes[moneda]; rango.step = SALTO[moneda];
      rango.value = valor && valor <= topes[moneda] ? valor : topes[moneda];
      monedaRango = moneda;
    }
  };
  prepararRango(filtros.moneda, filtros.precioMax);

  const leer = () => {
    const fd = new FormData(form);
    return {
      modalidad: fd.get('modalidad') || '',
      texto: (fd.get('texto') || '').trim(), region: fd.get('region') || '', mes: fd.get('mes') || '',
      categoria: fd.get('categoria') || '', moneda: fd.get('moneda') || '', precioMax: Number(fd.get('precioMax')) || 0, orden: orden.value,
      soloDisponibles: fd.get('soloDisponibles') === 'on', conPromocion: fd.get('conPromocion') === 'on'
    };
  };

  const etiquetasActivas = (f) => {
    const lista = [];
    if (f.modalidad && !modalidadFija) lista.push(['modalidad', f.modalidad === 'evento' ? 'Eventos' : f.modalidad === 'menores' ? 'Para chicos' : 'Turismo']);
    if (f.texto) lista.push(['texto', `“${f.texto}”`]);
    if (f.region) lista.push(['region', f.region === 'nacional' ? 'Argentina' : 'Exterior']);
    if (f.mes) lista.push(['mes', nombreMes(f.mes)]);
    if (f.categoria) lista.push(['categoria', categorias.find((c) => c.id === f.categoria)?.nombre || f.categoria]);
    if (f.moneda) lista.push(['moneda', f.moneda === 'ARS' ? 'En pesos' : 'En dólares']);
    if (f.moneda && f.precioMax < topes[f.moneda]) lista.push(['precioMax', `Hasta ${dinero(f.precioMax, f.moneda)}`]);
    if (f.conPromocion) lista.push(['conPromocion', 'En promoción']);
    if (f.soloDisponibles) lista.push(['soloDisponibles', 'Con lugares']);
    return lista;
  };

  // Con «Eventos» elegido: solo sus tipos, y sin región ni moneda (todos salen de Mar del Plata y se pagan en pesos)
  const ajustarModalidad = () => {
    const m = leer().modalidad;
    $$('[data-modalidad]', form).forEach((l) => { l.hidden = Boolean(m) && l.dataset.modalidad !== m; if (l.hidden && l.querySelector('input').checked) $$('input[name="categoria"]', form).forEach((r) => (r.checked = r.value === '')); });
    $$('[data-solo-turismo]', form).forEach((f) => { f.hidden = m === 'evento' || m === 'menores'; if (f.hidden) $$('input[type="radio"]', f).forEach((r) => (r.checked = r.value === '')); });
  };

  async function aplicar() {
    ajustarModalidad();
    prepararRango(leer().moneda);
    const f = leer();
    const conTope = Boolean(f.moneda) && f.precioMax < topes[f.moneda];
    if (f.moneda) $('.valor-precio', el).textContent = dinero(f.precioMax, f.moneda);
    const lista = await viajesService.listar({ ...f, precioMax: conTope ? f.precioMax : '' });
    const palabra = f.modalidad === 'evento' ? ['evento encontrado', 'eventos encontrados'] : f.modalidad === 'menores' ? ['salida encontrada', 'salidas encontradas'] : ['viaje encontrado', 'viajes encontrados'];
    $('.resultados-total', el).innerHTML = `<strong>${lista.length}</strong> ${lista.length === 1 ? palabra[0] : palabra[1]}`;
    const activos = etiquetasActivas(f);
    $('.filtros-activos', el).innerHTML = activos.map(([k, t]) => `<button type="button" class="chip chip-filtro" data-quitar="${k}">${esc(t)}${ico('x')}</button>`).join('');
    const contador = $('.contador-filtros', el);
    contador.hidden = !activos.length; contador.textContent = activos.length;
    grilla.innerHTML = lista.length
      ? lista.map((v) => tarjetaViaje(v, categorias, { revelar: false })).join('')
      : `<div class="vacio tarjeta"><div class="vacio-ico">${ico('search')}</div><h3>No encontramos viajes con esos filtros</h3><p>Probá con otro mes o destino, o escribinos y armamos un viaje a tu medida.</p>
         <div class="vacio-acciones"><button type="button" class="btn btn-marca btn-chico" data-limpiar>${ico('filter-x')}Limpiar filtros</button><a class="btn btn-borde btn-chico" href="#/sitio/contacto">Hacer una consulta</a></div></div>`;
    actualizarQuery({ ...f, modalidad: modalidadFija ? '' : f.modalidad, orden: f.orden === 'fecha' ? '' : f.orden, precioMax: conTope ? f.precioMax : '', soloDisponibles: f.soloDisponibles ? '1' : '', conPromocion: '', promocion: f.conPromocion ? '1' : '' });
    activarRevelado(grilla);
  }

  let espera;
  form.addEventListener('input', (e) => { clearTimeout(espera); espera = setTimeout(aplicar, e.target.name === 'texto' ? 220 : 0); });
  form.addEventListener('submit', (e) => { e.preventDefault(); aplicar(); });
  orden.addEventListener('change', aplicar);
  el.addEventListener('click', (e) => {
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) {
      const k = quitar.dataset.quitar;
      if (k === 'precioMax') rango.value = rango.max;
      else if (k === 'soloDisponibles' || k === 'conPromocion') form.elements[k].checked = false;
      else if (k === 'region' || k === 'categoria' || k === 'moneda' || k === 'modalidad') $$(`input[name="${k}"]`, form).forEach((r) => (r.checked = r.value === ''));
      else form.elements[k].value = '';
      aplicar();
    }
    if (e.target.closest('[data-limpiar]')) {
      form.reset();
      form.elements.texto.value = ''; form.elements.mes.value = ''; form.elements.soloDisponibles.checked = false; form.elements.conPromocion.checked = false;
      $$('input[type="radio"]', form).forEach((r) => (r.checked = r.value === ''));
      if (modalidadFija) form.elements.modalidad.value = modalidadFija;
      orden.value = 'fecha';
      aplicar();
    }
  });
  const botonFiltros = $('.btn-filtros', el);
  botonFiltros.addEventListener('click', () => {
    const abierto = el.querySelector('.filtros').classList.toggle('abierto');
    botonFiltros.setAttribute('aria-expanded', String(abierto));
  });

  aplicar();
  return el;
}
