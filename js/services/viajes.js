// Servicio de viajes: oferta pública, disponibilidad, destinos y calendario.
// Devuelve promesas para que, en el futuro, pueda consultar una API sin cambiar las pantallas.

import { db } from './db.js';
import { hoyISO, mesDe } from '../components/format.js';
import { requisitosDefecto, ACOMPANAMIENTO } from './inscripciones.js';

const OCUPAN_LUGAR = ['pre_reservado', 'confirmado'];
// «publicado» es el estado del documento rector; los otros tres se aceptan por compatibilidad con datos anteriores.
const ESTADOS_PUBLICOS = ['publicado', 'en_venta', 'ultimos_lugares', 'agotado'];
const UMBRAL_ULTIMOS = 4;

// Estados guardados del viaje. «Completo» no se guarda: sale de la disponibilidad (sin lugares libres).
export const ESTADOS_VIAJE = {
  borrador: { texto: 'Borrador', clase: 'chip-gris' },
  publicado: { texto: 'Publicado', clase: 'chip-mar' },
  suspendido: { texto: 'Suspendido', clase: 'chip-coral' },
  en_venta: { texto: 'En venta', clase: 'chip-mar' },
  ultimos_lugares: { texto: 'Últimos lugares', clase: 'chip-sol' },
  agotado: { texto: 'Agotado', clase: 'chip-coral' },
  finalizado: { texto: 'Finalizado', clase: 'chip-gris' },
  completo: { texto: 'Completo', clase: 'chip-coral' }
};

// Estado que se muestra en el panel: «Completo» cuando un viaje publicado no tiene lugares libres
export function estadoVisible(viaje, disp) {
  if (viaje.estado === 'publicado' && disp && disp.libres === 0) return 'completo';
  return ESTADOS_VIAJE[viaje.estado] ? viaje.estado : 'borrador';
}

const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slugDe = (nombre, salida) => normal(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + String(salida).slice(0, 7);
const lineas = (t) => (Array.isArray(t) ? t : String(t || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);
const nochesEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

// Modalidades de servicio. Los viajes guardados antes de existir la modalidad son turísticos.
export const MODALIDADES = {
  evento: { texto: 'Traslado a evento', corto: 'Evento', icono: 'ticket', clase: 'chip-coral' },
  turismo: { texto: 'Viaje turístico', corto: 'Turismo', icono: 'compass', clase: 'chip-mar' },
  menores: { texto: 'Salida para menores', corto: 'Menores', icono: 'baby', clase: 'chip-sol' }
};
export const modalidadDe = (v) => (MODALIDADES[v?.modalidad] ? v.modalidad : 'turismo');
// Eventos y salidas para menores: traslados con puntos de encuentro, regreso y cronograma
export const conTraslado = (m) => m === 'evento' || m === 'menores';
export const ENTRADA = {
  incluida: 'Entrada incluida',
  no_incluida: 'Entrada no incluida (la sacás vos)',
  opcional: 'Entrada opcional (te la conseguimos)'
};
// Días antes de la salida en que vence el último pago (viajes: 30; eventos: lo que defina cada salida)
export const diasLimitePago = (v) => (Number.isInteger(v?.diasLimitePago) && v.diasLimitePago >= 0 ? v.diasLimitePago : 30);

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const normalHora = (h) => { const m = String(h || '').trim().match(/^(\d{1,2})[:.](\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(h || '').trim(); };
// «Lugar | 09:30» por línea → [{ lugar, hora }]
export const leerPuntos = (t) => lineas(t).map((l) => { const i = l.lastIndexOf('|'); return i < 0 ? { lugar: l, hora: '' } : { lugar: l.slice(0, i).trim(), hora: normalHora(l.slice(i + 1)) }; });
// «20:00 | Título | descripción» por línea → [{ hora, titulo, descripcion }]
export const leerCronograma = (t) => lineas(t).map((l) => { const [h, titulo = '', ...resto] = l.split('|'); return { hora: normalHora(h), titulo: titulo.trim(), descripcion: resto.join('|').trim() }; });

// Valida y normaliza los datos del formulario de viaje
export function validarViaje(d, { ocupados = 0 } = {}) {
  const errores = {};
  const evento = conTraslado(d.modalidad);
  const menores = d.modalidad === 'menores';
  if (!d.nombre || d.nombre.trim().length < 4) errores.nombre = evento ? 'Escribí el nombre de la salida.' : 'Escribí el nombre del viaje.';
  if (!d.destino || !d.destino.trim()) errores.destino = menores ? 'Indicá la ciudad.' : evento ? 'Indicá la ciudad del evento.' : 'Indicá el destino.';
  if (!d.pais || !d.pais.trim()) errores.pais = 'Indicá el país.';
  if (!d.fechaSalida) errores.fechaSalida = 'Indicá la fecha de salida.';
  if (!d.fechaRegreso) errores.fechaRegreso = 'Indicá la fecha de regreso.';
  else if (d.fechaSalida && evento && d.fechaRegreso < d.fechaSalida) errores.fechaRegreso = 'El regreso no puede ser antes de la salida.';
  else if (d.fechaSalida && !evento && d.fechaRegreso <= d.fechaSalida) errores.fechaRegreso = 'El regreso tiene que ser posterior a la salida.';
  if (evento) {
    if (!d.eventoNombre || !d.eventoNombre.trim()) errores.eventoNombre = menores ? 'Indicá la actividad.' : 'Indicá a qué evento se viaja.';
    if (!d.eventoLugar || !d.eventoLugar.trim()) errores.eventoLugar = menores ? 'Indicá el lugar de la actividad.' : 'Indicá dónde es el evento.';
    if (d.eventoHora && !HORA.test(normalHora(d.eventoHora))) errores.eventoHora = 'Usá el formato hh:mm.';
    const puntos = leerPuntos(d.puntosEncuentro);
    if (!puntos.length) errores.puntosEncuentro = 'Cargá al menos un punto de encuentro con su horario.';
    else if (puntos.some((p) => !p.lugar || !HORA.test(p.hora))) errores.puntosEncuentro = 'Cada línea: «Lugar | hh:mm» (por ejemplo: Terminal de Ómnibus | 09:30).';
    if (!HORA.test(normalHora(d.regresoLlegada))) errores.regresoLlegada = 'Indicá la hora estimada de llegada (hh:mm).';
    if (d.regresoSalida && !HORA.test(normalHora(d.regresoSalida))) errores.regresoSalida = 'Usá el formato hh:mm.';
    if (!ENTRADA[d.entrada]) errores.entrada = 'Indicá si la entrada está incluida.';
    if (leerCronograma(d.cronograma).some((c) => !HORA.test(c.hora) || !c.titulo)) errores.cronograma = 'Cada línea: «hh:mm | Título | descripción».';
    const dl = Number(d.diasLimitePago);
    if (!Number.isInteger(dl) || dl < 0 || dl > 60) errores.diasLimitePago = 'Un número de días entre 0 y 60.';
  }
  if (menores) {
    const min = Number(d.edadMin), max = Number(d.edadMax);
    if (!Number.isInteger(min) || min < 0 || min > 17) errores.edadMin = 'Una edad entre 0 y 17.';
    if (!Number.isInteger(max) || max < 0 || max > 17) errores.edadMax = 'Una edad entre 0 y 17.';
    else if (Number.isInteger(min) && max < min) errores.edadMax = 'La edad máxima no puede ser menor que la mínima.';
    if (!d.fechaLimiteMenores) errores.fechaLimiteMenores = 'Indicá hasta cuándo se puede completar la inscripción.';
    else if (d.fechaSalida && d.fechaLimiteMenores > d.fechaSalida) errores.fechaLimiteMenores = 'Tiene que ser antes de la salida.';
    if (!ACOMPANAMIENTO[d.acompanamiento]) errores.acompanamiento = 'Elegí cómo viajan los chicos.';
  }
  if (!(Number(d.precio) > 0)) errores.precio = 'El precio tiene que ser mayor que cero.';
  if (!['ARS', 'USD'].includes(d.moneda)) errores.moneda = 'Elegí la moneda.';
  const cupos = Number(d.cupos);
  if (!Number.isInteger(cupos) || cupos < 1) errores.cupos = 'Los cupos son un número entero mayor que cero.';
  else if (cupos < ocupados) errores.cupos = `Ya hay ${ocupados} lugares ocupados: los cupos no pueden ser menos.`;
  if (!lineas(d.categorias).length) errores.categorias = 'Elegí al menos un tipo de viaje.';
  if (!d.imagen) errores.imagen = 'Elegí la imagen principal.';
  if (!d.resumen || d.resumen.trim().length < 20) errores.resumen = 'Escribí un resumen de al menos 20 caracteres.';
  return errores;
}

function ocupados(viajeId, reservas) {
  return reservas.filter((r) => r.viajeId === viajeId && OCUPAN_LUGAR.includes(r.estado)).length;
}

// Disponibilidad calculada con las reservas (nunca se guarda: siempre coincide con los datos)
export function disponibilidad(viaje, reservas) {
  const ocup = ocupados(viaje.id, reservas);
  const libres = Math.max(0, viaje.cupos - ocup);
  const porcentaje = viaje.cupos ? Math.min(100, Math.round((ocup / viaje.cupos) * 100)) : 0;
  let nivel = 'disponible';
  if (viaje.inscripcionesAbiertas === false) nivel = 'cerrado';
  else if (libres === 0 || viaje.estado === 'agotado') nivel = 'agotado';
  else if (libres <= UMBRAL_ULTIMOS || viaje.estado === 'ultimos_lugares') nivel = 'ultimos';
  const texto = nivel === 'cerrado' ? 'Inscripciones cerradas' : nivel === 'agotado' ? 'Agotado' : nivel === 'ultimos' ? (libres === 1 ? '¡Último lugar!' : `¡Últimos ${libres} lugares!`) : `${libres} lugares disponibles`;
  return { ocupados: ocup, libres, porcentaje, nivel, texto };
}

function conDisponibilidad(lista) {
  const reservas = db.todos('reservas');
  const promos = promocionesVigentes(db.todos('promociones'));
  return lista.map((v) => {
    const promo = promos.find((p) => p.viajeId === v.id) || null;
    return { ...v, disponibilidad: disponibilidad(v, reservas), promocion: promo ? { id: promo.id, titulo: promo.titulo, descuento: promo.descuento, fin: promo.fin, precioFinal: precioConDescuento(v, promo) } : null };
  });
}

// Precio con descuento, redondeado según la moneda (pesos al millar, dólares a la decena)
export function precioConDescuento(viaje, promo) {
  const paso = viaje.moneda === 'USD' ? 10 : 1000;
  return Math.round((viaje.precio * (1 - promo.descuento / 100)) / paso) * paso;
}
// Promociones que se ven en el sitio: activas y dentro de sus fechas (las demás se ignoran sin borrarse)
export function promocionesVigentes(promos, hoy = hoyISO()) {
  return promos.filter((p) => p.estado === 'activa' && p.inicio <= hoy && p.fin >= hoy);
}
// Precio que se usa para filtrar y ordenar (el de la promoción, si hay)
const precioEfectivo = (v) => v.promocion?.precioFinal ?? v.precio;

const esPublico = (v, hoy = hoyISO()) => ESTADOS_PUBLICOS.includes(v.estado) && v.fechaSalida >= hoy;
const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const viajesService = {
  async publicos() {
    return conDisponibilidad(db.filtrar('viajes', (v) => esPublico(v)).sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida)));
  },

  async listar(filtros = {}) {
    const texto = normalizar(filtros.texto);
    let lista = await this.publicos();
    if (texto) lista = lista.filter((v) => normalizar([v.nombre, v.destino, v.pais, v.provincia, v.evento?.nombre, v.evento?.lugar].join(' ')).includes(texto));
    if (filtros.modalidad) lista = lista.filter((v) => modalidadDe(v) === filtros.modalidad);
    if (filtros.region) lista = lista.filter((v) => v.region === filtros.region);
    if (filtros.categoria) lista = lista.filter((v) => v.categorias.includes(filtros.categoria));
    if (filtros.mes) lista = lista.filter((v) => mesDe(v.fechaSalida) === filtros.mes);
    if (filtros.moneda) lista = lista.filter((v) => v.moneda === filtros.moneda);
    // El tope de precio solo tiene sentido dentro de una moneda: nunca se comparan pesos con dólares
    if (filtros.precioMax && filtros.moneda) lista = lista.filter((v) => precioEfectivo(v) <= Number(filtros.precioMax));
    if (filtros.soloDisponibles) lista = lista.filter((v) => !['agotado', 'cerrado'].includes(v.disponibilidad.nivel));
    if (filtros.conPromocion) lista = lista.filter((v) => v.promocion);
    const orden = filtros.orden || 'fecha';
    // Por precio: primero los viajes en pesos y después los en dólares, cada grupo ordenado por su precio
    const porMoneda = (a, b) => (a.moneda === b.moneda ? 0 : a.moneda === 'ARS' ? -1 : 1);
    if (orden === 'precio-asc') lista.sort((a, b) => porMoneda(a, b) || precioEfectivo(a) - precioEfectivo(b));
    if (orden === 'precio-desc') lista.sort((a, b) => porMoneda(a, b) || precioEfectivo(b) - precioEfectivo(a));
    if (orden === 'duracion') lista.sort((a, b) => b.noches - a.noches);
    return lista;
  },

  async porSlug(slug) {
    const v = db.filtrar('viajes', (x) => x.slug === slug)[0];
    if (!v || ['borrador', 'suspendido'].includes(v.estado)) return null;
    return conDisponibilidad([v])[0];
  },

  async porId(id) {
    const v = db.buscar('viajes', id);
    return v ? conDisponibilidad([v])[0] : null;
  },

  async destacados(cantidad = 6, modalidad = '') {
    const lista = (await this.publicos()).filter((v) => !modalidad || modalidadDe(v) === modalidad);
    const dest = lista.filter((v) => v.destacado);
    return (dest.length >= cantidad ? dest : dest.concat(lista.filter((v) => !v.destacado))).slice(0, cantidad);
  },

  async relacionados(viaje, cantidad = 3) {
    const lista = (await this.publicos()).filter((v) => v.id !== viaje.id);
    const puntaje = (v) => (modalidadDe(v) === modalidadDe(viaje) ? 4 : 0) + v.categorias.filter((c) => viaje.categorias.includes(c)).length * 2 + (v.region === viaje.region ? 1 : 0);
    return lista.sort((a, b) => puntaje(b) - puntaje(a) || a.fechaSalida.localeCompare(b.fechaSalida)).slice(0, cantidad);
  },

  // Destinos agrupados (para «Destinos populares»): solo viajes turísticos; los eventos tienen su propio bloque
  async destinos() {
    const lista = (await this.publicos()).filter((v) => modalidadDe(v) === 'turismo');
    const mapa = new Map();
    for (const v of lista) {
      const clave = v.destino;
      const d = mapa.get(clave) || { destino: v.destino, pais: v.pais, region: v.region, imagen: v.imagen, salidas: 0, desde: Infinity, moneda: v.moneda, viajeros: 0, slug: v.slug };
      d.salidas += 1; d.viajeros += v.disponibilidad.ocupados;
      if (precioEfectivo(v) < d.desde) { d.desde = precioEfectivo(v); d.moneda = v.moneda; }
      mapa.set(clave, d);
    }
    return [...mapa.values()].sort((a, b) => b.viajeros - a.viajeros);
  },

  // Meses con salidas publicadas (AAAA-MM)
  async meses() {
    return [...new Set((await this.publicos()).map((v) => mesDe(v.fechaSalida)))].sort();
  },

  // Viajes que ocupan algún día del mes (para el calendario)
  async delMes(anio, mes) {
    const inicio = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const fin = `${anio}-${String(mes).padStart(2, '0')}-31`;
    return (await this.publicos()).filter((v) => v.fechaSalida <= fin && v.fechaRegreso >= inicio);
  },

  // ── Administración ──────────────────────────────────────────────

  // Todos los viajes con disponibilidad y estado visible
  async listarAdmin() {
    return conDisponibilidad(db.todos('viajes'))
      .map((v) => ({ ...v, estadoVisible: estadoVisible(v, v.disponibilidad) }))
      .sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));
  },

  // Pasajeros con reserva en un viaje (todas las reservas, incluidas las canceladas)
  async inscriptos(viajeId) {
    const pasajeros = new Map(db.todos('pasajeros').map((p) => [p.id, p]));
    return db.filtrar('reservas', (r) => r.viajeId === viajeId).map((r) => ({ ...r, pasajero: pasajeros.get(r.pasajeroId) || null }));
  },

  // Imágenes disponibles en la demostración (las que ya usa el sitio). La carga de imágenes propias llega con la etapa 5.
  async imagenes() {
    const nombres = new Set();
    db.todos('viajes').forEach((v) => { nombres.add(v.imagen); (v.galeria || []).forEach((g) => nombres.add(g)); });
    db.contenido('galeria').forEach((g) => nombres.add(g.imagen));
    db.todos('promociones').forEach((p) => p.imagen && nombres.add(p.imagen));
    return [...nombres].filter(Boolean).sort();
  },

  async guardar(datos, id = null) {
    const actual = id ? db.buscar('viajes', id) : null;
    if (id && !actual) throw new Error('El viaje no existe.');
    const ocupados = actual ? disponibilidad(actual, db.todos('reservas')).ocupados : 0;
    const errores = validarViaje(datos, { ocupados });
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    const evento = conTraslado(datos.modalidad);
    const itinerario = evento ? [] : lineas(datos.itinerario).map((l, i) => { const [t, ...resto] = l.split('|'); return { dia: i + 1, titulo: t.trim(), descripcion: resto.join('|').trim() }; });
    // Datos propios de cada modalidad (los de la otra se descartan para no dejar información que no se ve)
    const propios = evento
      ? {
        modalidad: datos.modalidad,
        evento: { nombre: datos.eventoNombre.trim(), lugar: datos.eventoLugar.trim(), hora: normalHora(datos.eventoHora) },
        puntosEncuentro: leerPuntos(datos.puntosEncuentro),
        regreso: { salida: normalHora(datos.regresoSalida), llegada: normalHora(datos.regresoLlegada), lugar: (datos.regresoLugar || '').trim() },
        entrada: datos.entrada, diasLimitePago: Number(datos.diasLimitePago), cronograma: leerCronograma(datos.cronograma), alojamiento: '',
        // salidas para menores: edades, plazo, acompañamiento y requisitos (los requisitos se editan en la ficha de la salida)
        menores: datos.modalidad === 'menores' ? {
          edadMin: Number(datos.edadMin), edadMax: Number(datos.edadMax), fechaLimite: datos.fechaLimiteMenores, acompanamiento: datos.acompanamiento,
          coordinacion: (datos.coordinacion || '').trim(), requisitos: actual?.menores?.requisitos || requisitosDefecto()
        } : null
      }
      : { modalidad: 'turismo', evento: null, puntosEncuentro: [], regreso: null, entrada: null, diasLimitePago: null, cronograma: [], alojamiento: (datos.alojamiento || '').trim(), menores: null };
    const registro = {
      ...propios,
      nombre: datos.nombre.trim(), destino: datos.destino.trim(), pais: datos.pais.trim(), provincia: (datos.provincia || '').trim(),
      region: datos.region === 'internacional' ? 'internacional' : 'nacional', categorias: lineas(datos.categorias),
      fechaSalida: datos.fechaSalida, fechaRegreso: datos.fechaRegreso, noches: nochesEntre(datos.fechaSalida, datos.fechaRegreso),
      precio: Math.round(Number(datos.precio)), moneda: datos.moneda, cupos: Number(datos.cupos),
      transporte: (datos.transporte || '').trim(),
      incluye: lineas(datos.incluye), noIncluye: lineas(datos.noIncluye), itinerario,
      resumen: datos.resumen.trim(), descripcion: (datos.descripcion || '').trim() || datos.resumen.trim(),
      imagen: datos.imagen, galeria: lineas(datos.galeria).length ? lineas(datos.galeria) : [datos.imagen],
      condiciones: (datos.condiciones || '').trim(), observaciones: (datos.observaciones || '').trim(),
      destacado: Boolean(datos.destacado)
    };
    // Dirección pública única (se conserva al editar, salvo que cambien el nombre o el mes de salida)
    let slug = actual && slugDe(actual.nombre, actual.fechaSalida) === slugDe(registro.nombre, registro.fechaSalida) ? actual.slug : slugDe(registro.nombre, registro.fechaSalida);
    const base = slug; let n = 2;
    while (db.filtrar('viajes', (v) => v.slug === slug && v.id !== id).length) slug = `${base}-${n++}`;
    registro.slug = slug;
    if (actual) return db.actualizar('viajes', id, registro);
    return db.insertar('viajes', { ...registro, estado: 'borrador', inscripcionesAbiertas: true });
  },

  // Publicar, volver a borrador, suspender o finalizar
  async cambiarEstado(id, estado) {
    const v = db.buscar('viajes', id);
    if (!v) throw new Error('El viaje no existe.');
    if (!['borrador', 'publicado', 'suspendido', 'finalizado'].includes(estado)) throw new Error('Estado desconocido.');
    if (estado === 'publicado' && v.fechaSalida < hoyISO()) throw new Error('No se puede publicar un viaje que ya salió.');
    if (estado === 'finalizado' && v.fechaSalida > hoyISO()) throw new Error('Un viaje se finaliza después de su salida.');
    return db.actualizar('viajes', id, { estado });
  },

  async inscripciones(id, abiertas) { return db.actualizar('viajes', id, { inscripcionesAbiertas: Boolean(abiertas) }); },

  async estadisticas() {
    const lista = await this.publicos();
    return {
      salidas: lista.length,
      destinos: new Set(lista.map((v) => v.pais)).size,
      viajeros: db.todos('pasajeros').filter((p) => p.estado !== 'interesado').length,
      // traslados a eventos: cuántos hay, desde cuántos puntos de Mar del Plata y el menor precio ida y vuelta
      eventos: lista.filter((v) => modalidadDe(v) === 'evento').length,
      puntos: new Set(lista.filter((v) => modalidadDe(v) === 'evento').flatMap((v) => (v.puntosEncuentro || []).map((x) => x.lugar))).size,
      desdeEvento: Math.min(...lista.filter((v) => modalidadDe(v) === 'evento').map(precioEfectivo).concat([0].filter(() => !lista.some((v) => modalidadDe(v) === 'evento')))),
      // «Desde» en pesos (los viajes nacionales); si no hubiera, el menor en dólares
      ...(() => {
        const ars = lista.filter((v) => v.moneda !== 'USD');
        const base = ars.length ? ars : lista;
        return { desde: base.length ? Math.min(...base.map(precioEfectivo)) : 0, monedaDesde: ars.length ? 'ARS' : 'USD' };
      })()
    };
  }
};
