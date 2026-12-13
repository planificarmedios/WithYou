// Viajes y traslados: listado con modalidad, ocupación, estado y filtros.

import { imagen } from '../config.js';
import { crear, esc, ico, $, $$ } from '../components/dom.js';
import { dinero, fechaNumerica, fechasViaje, duracionViaje, esTraslado, esMenores, hoyISO } from '../components/format.js';
import { crearTabla } from '../components/tabla.js';
import { actualizarQuery } from '../router.js';
import { viajesService, ESTADOS_VIAJE, MODALIDADES, modalidadDe } from '../services/viajes.js';
import { cabecera, chip, filtroSelect, opciones, ponerFiltros } from './comun.js';

const VISTAS = [
  { id: 'proximos', texto: 'Próximos', filtro: (v, hoy) => v.fechaRegreso >= hoy && !['finalizado'].includes(v.estado) },
  { id: 'publicados', texto: 'Publicados', filtro: (v, hoy) => v.estado === 'publicado' && v.fechaSalida >= hoy },
  { id: 'borradores', texto: 'Borradores', filtro: (v) => v.estado === 'borrador' },
  { id: 'anteriores', texto: 'Anteriores', filtro: (v, hoy) => v.fechaRegreso < hoy || v.estado === 'finalizado' },
  { id: 'todos', texto: 'Todos', filtro: () => true }
];

export async function render(ctx) {
  const hoy = hoyISO();
  const viajes = await viajesService.listarAdmin();
  let vista = VISTAS.find((x) => x.id === ctx.query.get('vista')) || VISTAS[0];
  const filtros = { modalidad: ctx.query.get('modalidad') || '', region: ctx.query.get('region') || '', moneda: ctx.query.get('moneda') || '' };

  const el = crear(`<div>
    ${cabecera({ titulo: 'Viajes y traslados', subtitulo: 'Traslados a eventos, salidas para menores y viajes turísticos: fechas, precios, cupos y estado de publicación. La ocupación sale de las reservas pre-reservadas y confirmadas.', acciones: `<a class="btn btn-borde" href="#/admin/viajes/nuevo?modalidad=turismo">${ico('plus')}Nuevo viaje turístico</a><a class="btn btn-borde" href="#/admin/viajes/nuevo?modalidad=menores">${ico('baby')}Nueva salida para menores</a><a class="btn btn-marca" href="#/admin/viajes/nuevo">${ico('plus')}Nuevo traslado a evento</a>` })}
    <section class="panel">
      <div class="vistas" role="group" aria-label="Vistas"></div>
      <div data-tabla></div>
    </section>
  </div>`);

  const tabla = crearTabla({
    titulo: 'viajes', marcador: 'Buscar por nombre, destino o país…',
    buscar: (v) => [v.nombre, v.destino, v.pais, v.provincia, v.id, v.evento?.nombre, v.evento?.lugar, MODALIDADES[modalidadDe(v)].corto, ESTADOS_VIAJE[v.estadoVisible]?.texto].join(' '),
    ordenInicial: { clave: 'salida', dir: vista.id === 'anteriores' ? 'desc' : 'asc' },
    alClic: (v) => ctx.navegar(`/admin/viajes/${v.id}`),
    vacio: { titulo: 'No hay viajes en esta vista', texto: 'Creá un viaje nuevo o cambiá de vista.', icono: 'plane' },
    columnas: [
      { clave: 'viaje', titulo: 'Viaje', orden: (v) => v.nombre, html: (v) => `<div style="display:flex;gap:.75rem;align-items:center"><img src="${imagen(v.imagen, true)}" alt="" style="width:54px;height:42px;object-fit:cover;border-radius:10px;flex:none" loading="lazy"><div><a class="celda-principal" href="#/admin/viajes/${esc(v.id)}">${esc(v.nombre)}</a><span class="celda-sub">${esTraslado(v) ? `${ico(esMenores(v) ? 'baby' : 'ticket')} ${esc(v.evento?.lugar || '')}, ${esc(v.destino)}` : `${esc(v.destino)}, ${esc(v.provincia || v.pais)} · ${v.region === 'internacional' ? 'Internacional' : 'Nacional'}`}</span></div></div>` },
      { clave: 'salida', titulo: 'Fechas', orden: (v) => v.fechaSalida, html: (v) => `<span class="celda-principal">${fechaNumerica(v.fechaSalida)}</span><span class="celda-sub">${esTraslado(v) ? `Sale ${esc(v.puntosEncuentro?.[0]?.hora || '')} h · ${esc(duracionViaje(v))}` : `${esc(fechasViaje(v))} · ${v.noches} noches`}</span>` },
      { clave: 'precio', titulo: 'Precio', alinear: 'der', orden: (v) => (v.moneda === 'USD' ? 1e9 : 0) + v.precio, html: (v) => `<span class="monto celda-principal">${dinero(v.precio, v.moneda)}</span>${v.promocion ? `<span class="celda-sub" style="color:#b3234a">${v.promocion.descuento} % off · ${dinero(v.promocion.precioFinal, v.moneda)}</span>` : `<span class="celda-sub">${v.moneda === 'USD' ? 'Dólares' : 'Pesos'}</span>`}` },
      { clave: 'ocupacion', titulo: 'Ocupación', orden: (v) => v.disponibilidad.porcentaje, html: (v) => `<div class="mini-ocupacion ocupacion ${v.disponibilidad.porcentaje >= 85 ? 'casi-lleno' : ''}"><div class="ocupacion-barra"><span style="width:${v.disponibilidad.porcentaje}%"></span></div><small>${v.disponibilidad.ocupados} de ${v.cupos} · ${v.disponibilidad.libres} libres</small></div>` },
      { clave: 'estado', titulo: 'Estado', orden: (v) => v.estadoVisible, html: (v) => `${chip(ESTADOS_VIAJE, v.estadoVisible)}${v.inscripcionesAbiertas === false && v.estado === 'publicado' ? `<span class="celda-sub">${ico('lock')} Inscripciones cerradas</span>` : ''}` },
      { clave: 'acciones', titulo: 'Acciones', alinear: 'der', clase: 'celda-fin', html: (v) => `<div class="celda-acciones"><a class="btn-fila" href="#/admin/viajes/${esc(v.id)}" title="Ver ficha" aria-label="Ver ficha de ${esc(v.nombre)}">${ico('eye')}</a><a class="btn-fila" href="#/admin/viajes/${esc(v.id)}/editar" title="Editar" aria-label="Editar ${esc(v.nombre)}">${ico('pencil')}</a></div>` }
    ]
  });
  $('[data-tabla]', el).appendChild(tabla.elemento);
  ponerFiltros(tabla, filtroSelect('modalidad', 'Modalidad', opciones([['evento', 'Traslados a eventos'], ['menores', 'Salidas para menores'], ['turismo', 'Viajes turísticos']], filtros.modalidad, 'Todas las modalidades')) + filtroSelect('region', 'Región', opciones([['nacional', 'Nacionales'], ['internacional', 'Internacionales']], filtros.region, 'Todas las regiones')) + filtroSelect('moneda', 'Moneda', opciones([['ARS', 'En pesos'], ['USD', 'En dólares']], filtros.moneda, 'Pesos y dólares')));

  function aplicar({ conservarPagina = false } = {}) {
    const lista = viajes.filter((v) => vista.filtro(v, hoy) && (!filtros.modalidad || modalidadDe(v) === filtros.modalidad) && (!filtros.region || v.region === filtros.region) && (!filtros.moneda || v.moneda === filtros.moneda));
    $('.vistas', el).innerHTML = VISTAS.map((x) => `<button type="button" data-vista="${x.id}" aria-pressed="${x.id === vista.id}">${esc(x.texto)}<b>${viajes.filter((v) => x.filtro(v, hoy)).length}</b></button>`).join('');
    tabla.establecer(lista, { conservarPagina });
    actualizarQuery({ vista: vista.id === 'proximos' ? '' : vista.id, modalidad: filtros.modalidad, region: filtros.region, moneda: filtros.moneda });
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (b) { vista = VISTAS.find((x) => x.id === b.dataset.vista); aplicar(); } });
  $$('[data-filtro]', el).forEach((s) => s.addEventListener('change', () => { filtros[s.dataset.filtro] = s.value; aplicar(); }));
  aplicar();
  return el;
}
