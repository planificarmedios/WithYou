// Promociones: descuento sobre el precio de un viaje, con fechas de vigencia.
// En el sitio se ven solo las activas y dentro de sus fechas; el precio promocional se calcula, no se guarda.

import { imagen } from '../config.js';
import { crear, esc, ico, $ } from '../components/dom.js';
import { dinero, fechaNumerica, hoyISO } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { avisar, confirmar } from '../components/ui.js';
import { promocionesService, ESTADOS_PROMOCION } from '../services/promociones.js';
import { viajesService, precioConDescuento } from '../services/viajes.js';
import { cabecera, chip, formularioModal, campo, entrada, area, seleccion, opciones } from './comun.js';

async function abrirFormPromocion(promo = null) {
  const hoy = hoyISO();
  const viajes = (await viajesService.listarAdmin()).filter((v) => v.fechaSalida >= hoy || v.id === promo?.viajeId);
  const imagenes = await viajesService.imagenes();
  const p = promo || { estado: 'borrador', descuento: 10, inicio: hoy, fin: '', destacada: false };
  return new Promise((resolver) => {
    let guardada = null;
    formularioModal({
      titulo: promo ? 'Editar promoción' : 'Nueva promoción',
      subtitulo: 'El descuento se aplica al precio del viaje y se redondea según la moneda.',
      aceptar: promo ? 'Guardar cambios' : 'Crear promoción',
      cuerpo: `
        ${campo('titulo', 'Título', entrada('titulo', p.titulo, 'maxlength="90" placeholder="Ej.: Bariloche con 10 % de descuento"'), { ancho: true })}
        ${campo('viajeId', 'Viaje', seleccion('viajeId', opciones(viajes.map((v) => [v.id, `${v.nombre} · ${fechaNumerica(v.fechaSalida)} · ${dinero(v.precio, v.moneda)}`]), p.viajeId, 'Elegí el viaje…')), { ancho: true })}
        ${campo('descuento', 'Descuento (%)', entrada('descuento', p.descuento, 'type="number" min="1" max="99" step="1"'))}
        ${campo('estado', 'Estado', seleccion('estado', opciones(Object.entries(ESTADOS_PROMOCION).map(([k, e]) => [k, e.texto]), p.estado)), { ayuda: 'Solo «Activa» se publica, y únicamente entre las fechas.' })}
        <div class="aviso-form" data-precio hidden></div>
        ${campo('inicio', 'Desde', entrada('inicio', p.inicio, 'type="date"'))}
        ${campo('fin', 'Hasta', entrada('fin', p.fin, 'type="date"'))}
        ${campo('descripcion', 'Descripción', area('descripcion', p.descripcion, 'rows="2"'), { ancho: true, opcional: true })}
        ${campo('textoComercial', 'Texto comercial (etiqueta)', entrada('textoComercial', p.textoComercial, 'maxlength="40" placeholder="Ej.: ¡Últimos días!"'), { opcional: true })}
        ${campo('imagen', 'Imagen', seleccion('imagen', opciones(imagenes, p.imagen, 'La del viaje')), { opcional: true })}
        ${campo('condiciones', 'Condiciones', area('condiciones', p.condiciones, 'rows="2"'), { ancho: true, opcional: true })}
        <label class="casilla ancho-total"><input type="checkbox" name="destacada" ${p.destacada ? 'checked' : ''}>Destacar en la página de promociones</label>`,
      alAbrir(form) {
        const info = $('[data-precio]', form);
        const previa = () => {
          const v = viajes.find((x) => x.id === form.elements.viajeId.value);
          const d = Number(form.elements.descuento.value);
          if (!v || !(d > 0 && d < 100)) { info.hidden = true; return; }
          info.hidden = false;
          info.innerHTML = `${ico('badge-percent')}<span>${esc(v.nombre)}: <s>${dinero(v.precio, v.moneda)}</s> → <strong>${dinero(precioConDescuento(v, { descuento: d }), v.moneda)}</strong> por persona.</span>`;
        };
        ['viajeId', 'descuento'].forEach((n) => form.elements[n].addEventListener('input', previa));
        form.elements.viajeId.addEventListener('change', previa);
        previa();
      },
      async alEnviar(d) { guardada = await promocionesService.guardar(d, promo?.id || null); return guardada; },
      alCerrar: () => resolver(guardada),
      exito: (r) => (promo ? 'Promoción actualizada' : `Promoción «${r.titulo}» creada`)
    });
  });
}

export async function render() {
  let promos = await promocionesService.listarAdmin();
  const el = crear(`<div>
    ${cabecera({ titulo: 'Promociones', subtitulo: 'Se publican solas mientras estén activas y dentro de sus fechas; al vencer dejan de verse sin borrarse.', acciones: `<a class="btn btn-borde" href="#/sitio/promociones">${ico('eye')}Ver en el sitio</a><button type="button" class="btn btn-marca" data-nueva>${ico('plus')}Nueva promoción</button>` })}
    <section class="panel"><div data-tabla></div></section>
  </div>`);
  const tabla = crearTabla({
    titulo: 'promociones', marcador: 'Buscar por título o viaje…',
    buscar: (p) => [p.titulo, p.viaje?.nombre, ESTADOS_PROMOCION[p.estado]?.texto, p.vigencia.texto].join(' '),
    ordenInicial: { clave: 'vigencia', dir: 'desc' },
    vacio: { titulo: 'Sin promociones', texto: 'Creá la primera con «Nueva promoción».', icono: 'badge-percent' },
    columnas: [
      { clave: 'titulo', titulo: 'Promoción', orden: (p) => p.titulo, html: (p) => `<div style="display:flex;gap:.75rem;align-items:center"><img src="${imagen(p.imagen || 'hero-ruta-van', true)}" alt="" style="width:54px;height:42px;object-fit:cover;border-radius:10px;flex:none" loading="lazy"><div><span class="celda-principal">${esc(p.titulo)}${p.destacada ? ` ${ico('star')}` : ''}</span><span class="celda-sub">${esc(p.viaje?.nombre || 'Viaje inexistente')}</span></div></div>` },
      { clave: 'descuento', titulo: 'Descuento', alinear: 'der', orden: (p) => p.descuento, html: (p) => `<span class="celda-principal">${p.descuento} %</span>${p.viaje ? `<span class="celda-sub"><s>${dinero(p.viaje.precio, p.viaje.moneda)}</s> ${dinero(p.precioFinal, p.viaje.moneda)}</span>` : ''}` },
      { clave: 'vigencia', titulo: 'Vigencia', orden: (p) => p.inicio, html: (p) => `<span class="celda-principal" style="font-weight:600">${fechaNumerica(p.inicio)} al ${fechaNumerica(p.fin)}</span><span class="celda-sub">${chip({ x: p.vigencia }, 'x')}</span>` },
      { clave: 'estado', titulo: 'Estado', orden: (p) => p.estado, html: (p) => chip(ESTADOS_PROMOCION, p.estado) },
      { clave: 'acciones', titulo: 'Acciones', alinear: 'der', clase: 'celda-fin', html: (p) => `<div class="celda-acciones"><button type="button" class="btn-fila" data-editar="${esc(p.id)}" title="Editar" aria-label="Editar ${esc(p.titulo)}">${ico('pencil')}</button><button type="button" class="btn-fila peligro" data-borrar="${esc(p.id)}" title="Borrar" aria-label="Borrar ${esc(p.titulo)}">${ico('trash-2')}</button></div>` }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  const recargar = async () => { promos = await promocionesService.listarAdmin(); tabla.establecer(promos, { conservarPagina: true }); };
  tabla.establecer(promos);
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-nueva]')) { if (await abrirFormPromocion()) recargar(); }
    const ed = e.target.closest('[data-editar]');
    if (ed) { if (await abrirFormPromocion(promos.find((x) => x.id === ed.dataset.editar))) recargar(); }
    const br = e.target.closest('[data-borrar]');
    if (br) {
      const p = promos.find((x) => x.id === br.dataset.borrar);
      if (!(await confirmar({ titulo: 'Borrar la promoción', texto: `«${p.titulo}» se borra definitivamente. Las reservas que ya la usaron conservan su importe. Si solo querés que deje de verse, pasala a «Pausada».`, aceptar: 'Borrar', peligro: true }))) return;
      await promocionesService.eliminar(p.id); avisar('Promoción borrada'); recargar();
    }
  });
  return el;
}
