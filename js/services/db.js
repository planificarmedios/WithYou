// Repositorio de datos de WithYou.
// - La primera vez carga data/initial-data.json y lo guarda en el almacenamiento local.
// - Cada alta, modificación o baja se guarda automáticamente.
// - Exportar, importar y restaurar los datos de demostración.
// Las pantallas nunca usan este módulo directamente: pasan por los servicios de dominio.

import { CONFIG } from '../config.js';
import { almacenLocal } from './storage.js';

// Colecciones con registros (con su prefijo de identificador)
const COLECCIONES = {
  viajes: 'V-', pasajeros: 'P-', consultas: 'C-', reservas: 'R-', cuotas: 'Q-',
  pagos: 'PG-', documentos: 'D-', notificaciones: 'N-', eventos: 'E-',
  promociones: 'PR-', paginas: 'PAG-', comunicaciones: 'M-'
};
// Colecciones que se sumaron después: si una instalación o un archivo exportado no las tiene, se crean vacías
const OPCIONALES = ['comunicaciones'];
// Contenido de configuración (objetos o listas sin altas desde pantalla)
const CONTENIDO = ['meta', 'agencia', 'categorias', 'beneficios', 'testimonios', 'galeria', 'creditosImagenes', 'usuarios'];

let datos = null;
let persistente = true;
const oyentes = new Set();

const copia = (v) => (v === undefined ? v : structuredClone(v));

async function leerIniciales() {
  const resp = await fetch(CONFIG.datosIniciales, { cache: 'no-cache' });
  if (!resp.ok) throw new Error('No se pudieron cargar los datos iniciales (' + resp.status + ')');
  return resp.json();
}

function validar(objeto) {
  if (!objeto || typeof objeto !== 'object') throw new Error('El archivo no tiene el formato de WithYou.');
  for (const col of OPCIONALES) if (objeto[col] === undefined) objeto[col] = [];
  for (const col of Object.keys(COLECCIONES)) {
    if (!Array.isArray(objeto[col])) throw new Error(`Falta la colección «${col}».`);
  }
  if (!objeto.agencia || !Array.isArray(objeto.usuarios)) throw new Error('Faltan los datos de la agencia o los usuarios.');
  return objeto;
}

// ---------- actualización de instalaciones anteriores ----------
// Cuando los datos iniciales traen una versión nueva, se suman sus registros nuevos (meta.agregados)
// sin tocar lo que la instalación ya tenía. Si un identificador ya lo usa un registro creado en la
// demostración, el registro nuevo recibe otro identificador y se corrigen sus referencias.
const ORDEN_MIGRACION = ['viajes', 'pasajeros', 'reservas', 'cuotas', 'pagos', 'documentos', 'comunicaciones'];
const REFERENCIAS = { viajeId: 'viajes', pasajeroId: 'pasajeros', reservaId: 'reservas', cuotaId: 'cuotas', responsableId: 'pasajeros' };
const AGENCIA_ANTERIOR = { telefono: '+54 11 4555-0199', whatsapp: '+54 9 11 5555-0199', direccion: 'Av. Santa Fe 1450, piso 3, Ciudad Autónoma de Buenos Aires' };

function migrar(guardados, iniciales) {
  const desde = Number(guardados.meta?.version) || 1;
  const hasta = Number(iniciales.meta?.version) || 1;
  if (desde >= hasta) return false;
  const d = guardados;
  // categorías: la modalidad de las existentes y las nuevas que falten
  d.categorias = Array.isArray(d.categorias) ? d.categorias : [];
  d.categorias.forEach((c) => { if (!c.modalidad) c.modalidad = iniciales.categorias.find((x) => x.id === c.id)?.modalidad || 'turismo'; });
  for (const c of iniciales.categorias || []) if (!d.categorias.some((x) => x.id === c.id)) d.categorias.push(copia(c));
  // viajes anteriores sin modalidad: son turísticos
  d.viajes.forEach((v) => { if (!v.modalidad) v.modalidad = 'turismo'; });
  // agencia: solo si conserva los datos de contacto de la versión anterior (nunca pisa cambios propios)
  if (d.agencia && Object.entries(AGENCIA_ANTERIOR).every(([k, v]) => d.agencia[k] === v)) {
    for (const k of Object.keys(AGENCIA_ANTERIOR)) d.agencia[k] = iniciales.agencia[k];
  }
  // registros nuevos de cada versión intermedia
  const mapa = Object.fromEntries(ORDEN_MIGRACION.map((c) => [c, {}]));
  const omitidos = Object.fromEntries(ORDEN_MIGRACION.map((c) => [c, new Set()]));
  const pasajerosNuevos = [];
  for (let ver = desde + 1; ver <= hasta; ver++) {
    const agregados = iniciales.meta?.agregados?.[ver];
    if (!agregados) continue;
    for (const col of ORDEN_MIGRACION) {
      const ids = new Set(agregados[col] || []);
      const prefijo = COLECCIONES[col];
      for (const original of (iniciales[col] || []).filter((r) => ids.has(r.id))) {
        const r = copia(original);
        // referencias a registros que también se agregan (y quizá cambiaron de identificador)
        for (const [campo, destino] of Object.entries(REFERENCIAS)) if (r[campo] && mapa[destino][r[campo]]) r[campo] = mapa[destino][r[campo]];
        // si falta algo a lo que apunta (un pasajero eliminado, o un registro nuevo que no se agregó), tampoco se agrega
        if (Object.entries(REFERENCIAS).some(([campo, destino]) => r[campo] && (omitidos[destino].has(original[campo]) || !d[destino].some((x) => x.id === r[campo])))) { omitidos[col].add(original.id); continue; }
        if (d[col].some((x) => x.id === r.id)) {
          const max = d[col].reduce((m, x) => Math.max(m, parseInt(String(x.id).slice(prefijo.length), 10) || 0), 0);
          const largo = String(r.id).length - prefijo.length;
          const nuevo = prefijo + String(max + 1).padStart(largo, '0');
          mapa[col][r.id] = nuevo;
          r.id = nuevo;
        }
        d[col].push(r);
        if (col === 'pasajeros') pasajerosNuevos.push(r);
      }
    }
  }
  // representantes de los menores agregados: pueden apuntar a un pasajero agregado después o que cambió de identificador
  for (const p of pasajerosNuevos) for (const x of Array.isArray(p.representantes) ? p.representantes : []) {
    if (!x.pasajeroId) continue;
    if (mapa.pasajeros[x.pasajeroId]) x.pasajeroId = mapa.pasajeros[x.pasajeroId];
    else if (omitidos.pasajeros.has(x.pasajeroId)) delete x.pasajeroId;
  }
  // cambios sobre registros existentes: solo si siguen como estaban (nunca pisa lo que se editó en la demostración)
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // «faltan»: campos que tienen que estar vacíos (un «si» con undefined no sobrevive al JSON)
  const aplica = (t, c) => Object.entries(c.si || {}).every(([k, v]) => igual(t[k], v)) && (c.faltan || []).every((k) => t[k] === undefined || t[k] === null);
  for (let ver = desde + 1; ver <= hasta; ver++) {
    for (const c of iniciales.meta?.cambios?.[ver] || []) {
      if (c.agregarPagina) {
        // una página nueva del sitio, si la instalación todavía no tiene una con ese identificador
        if (Array.isArray(d.paginas) && !d.paginas.some((x) => x.id === c.agregarPagina.id)) d.paginas.push(copia(c.agregarPagina));
      } else if (c.publicarSi) {
        // una versión nueva de una página, solo si sigue publicada la versión indicada (nunca pisa lo que se editó);
        // la que estaba publicada pasa al historial y las plantillas se suman si la página no tiene
        const r = Array.isArray(d.paginas) ? d.paginas.find((x) => x.id === c.id) : null;
        if (r && Number(r.publicada?.version) === Number(c.publicarSi)) {
          r.versiones = [...(Array.isArray(r.versiones) ? r.versiones : []), { ...copia(r.publicada), nota: c.nota || '' }];
          r.publicada = copia(c.publicada);
        }
        if (r && c.plantillas && !r.plantillas) r.plantillas = copia(c.plantillas);
      } else if (c.coleccion && Array.isArray(d[c.coleccion])) {
        const r = d[c.coleccion].find((x) => x.id === c.id);
        // en una página, el cambio va a una sección (publicada y borrador)
        const destinos = !r ? [] : c.seccion ? [r.publicada, r.borrador].map((v) => v?.secciones?.find((x) => x.id === c.seccion)?.props).filter(Boolean) : [r];
        for (const t of destinos) if (aplica(t, c)) Object.assign(t, copia(c.poner));
      } else if (c.contenido && Array.isArray(d[c.contenido]) && c.agregar) {
        if (!d[c.contenido].some((x) => x[c.clave] === c.agregar[c.clave])) d[c.contenido].push(copia(c.agregar));
      } else if (c.contenido && d[c.contenido] && typeof d[c.contenido] === 'object' && !Array.isArray(d[c.contenido]) && c.poner) {
        // contenido que es un objeto (por ejemplo, la agencia): igual, solo si conserva el valor anterior
        const t = d[c.contenido];
        if (aplica(t, c)) Object.assign(t, copia(c.poner));
      }
    }
  }
  d.meta = { ...(d.meta || {}), version: hasta, migrado: new Date().toISOString(), migradoDesde: desde };
  return true;
}

function guardar(motivo) {
  if (persistente) persistente = almacenLocal.escribir(CONFIG.claveDatos, datos);
  oyentes.forEach((fn) => { try { fn(motivo); } catch (e) { console.error(e); } });
}

function siguienteId(coleccion) {
  const prefijo = COLECCIONES[coleccion];
  const max = datos[coleccion].reduce((m, r) => {
    const n = parseInt(String(r.id).slice(prefijo.length), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  const largo = Math.max(3, String(datos[coleccion][0]?.id || '').length - prefijo.length);
  return prefijo + String(max + 1).padStart(largo, '0');
}

function exigirColeccion(col) {
  if (!COLECCIONES[col]) throw new Error('Colección desconocida: ' + col);
}

export const db = {
  // Inicializa el repositorio (carga inicial solo si no hay una instalación previa)
  async iniciar() {
    persistente = almacenLocal.disponible();
    const guardados = persistente ? almacenLocal.leer(CONFIG.claveDatos) : null;
    if (guardados) {
      try {
        datos = validar(guardados);
        // si los datos iniciales son de una versión más nueva, se suman sus novedades
        try {
          if ((Number(datos.meta?.version) || 1) >= CONFIG.versionDatos) return { instalacion: 'existente' };
          const iniciales = await leerIniciales();
          if (migrar(datos, iniciales)) { guardar('migrar'); return { instalacion: 'actualizada', persistente }; }
        } catch (e) { console.warn('[WithYou] No se pudo comprobar la versión de los datos', e); }
        return { instalacion: 'existente' };
      } catch (e) { console.warn('[WithYou] Datos guardados inválidos, se reinstalan', e); }
    }
    datos = validar(await leerIniciales());
    datos.meta = { ...(datos.meta || {}), instalado: new Date().toISOString() };
    guardar('instalar');
    return { instalacion: 'nueva', persistente };
  },

  esPersistente: () => persistente,

  // Lectura
  todos(col) { exigirColeccion(col); return copia(datos[col]); },
  buscar(col, id) { exigirColeccion(col); return copia(datos[col].find((r) => r.id === id) || null); },
  filtrar(col, fn) { exigirColeccion(col); return copia(datos[col].filter(fn)); },
  contenido(clave) { if (!CONTENIDO.includes(clave)) throw new Error('Contenido desconocido: ' + clave); return copia(datos[clave]); },
  guardarContenido(clave, valor) {
    if (!CONTENIDO.includes(clave)) throw new Error('Contenido desconocido: ' + clave);
    datos[clave] = copia(valor);
    guardar('contenido:' + clave);
    return copia(datos[clave]);
  },

  // Escritura
  insertar(col, registro) {
    exigirColeccion(col);
    const nuevo = { ...copia(registro), id: siguienteId(col) };
    datos[col].push(nuevo);
    guardar('insertar:' + col);
    return copia(nuevo);
  },
  actualizar(col, id, cambios) {
    exigirColeccion(col);
    const i = datos[col].findIndex((r) => r.id === id);
    if (i < 0) throw new Error('No existe el registro ' + id);
    datos[col][i] = { ...datos[col][i], ...copia(cambios), id };
    guardar('actualizar:' + col);
    return copia(datos[col][i]);
  },
  eliminar(col, id) {
    exigirColeccion(col);
    const antes = datos[col].length;
    datos[col] = datos[col].filter((r) => r.id !== id);
    if (datos[col].length === antes) throw new Error('No existe el registro ' + id);
    guardar('eliminar:' + col);
    return true;
  },

  // Respaldo
  exportar() { return { ...copia(datos), meta: { ...(datos.meta || {}), exportado: new Date().toISOString(), aplicacion: CONFIG.nombre, versionApp: CONFIG.version } }; },
  importar(objeto) { datos = validar(copia(objeto)); guardar('importar'); return true; },
  async restaurar() { datos = validar(await leerIniciales()); datos.meta = { ...(datos.meta || {}), instalado: new Date().toISOString(), restaurado: true }; guardar('restaurar'); return true; },

  // Cambios (para refrescar vistas abiertas)
  alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
};
