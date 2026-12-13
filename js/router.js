// Enrutador por hash (#/ruta?parametros). Funciona en cualquier servidor estático y en GitHub Pages.
// Cada ruta pertenece a un área (selector, pública, administración, pasajero) con su propio diseño.

const rutas = [];
let layoutActual = null;
let areaActual = null;
let contenedor = null;
let contadorNavegacion = 0;

// guarda: función opcional (ctx) => ruta a la que redirigir si no se puede entrar (por ejemplo, sin sesión)
export function definirRuta(patron, { area, vista, layout, guarda }) {
  const nombres = [];
  const regex = patron === '*' ? /(?!)/ : new RegExp('^' + patron.replace(/\/:([a-zA-Z]+)/g, (_, n) => { nombres.push(n); return '/([^/]+)'; }) + '/?$');
  rutas.push({ patron, regex, nombres, area, vista, layout, guarda });
}

export function leerHash() {
  const crudo = location.hash.replace(/^#/, '') || '/';
  const [camino, consulta = ''] = crudo.split('?');
  return { camino: camino || '/', query: new URLSearchParams(consulta) };
}

export function navegar(destino, { reemplazar = false } = {}) {
  const hash = destino.startsWith('#') ? destino : '#' + destino;
  if (reemplazar) history.replaceState(null, '', hash); else location.hash = hash;
  if (reemplazar) resolver();
}

// Actualiza los parámetros de la ruta actual sin volver a montar el diseño
export function actualizarQuery(params) {
  const { camino } = leerHash();
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined && v !== false) q.set(k, v); });
  const texto = q.toString();
  history.replaceState(null, '', '#' + camino + (texto ? '?' + texto : ''));
}

async function resolver() {
  const numero = ++contadorNavegacion;
  const { camino, query } = leerHash();
  let r = rutas.find((x) => x.regex.test(camino));
  let params = {};
  if (r) { const m = camino.match(r.regex); r.nombres.forEach((n, i) => (params[n] = decodeURIComponent(m[i + 1]))); }
  else r = rutas.find((x) => x.patron === '*');
  const ctx = { camino, query, params, navegar };
  const desvio = r.guarda ? r.guarda(ctx) : null;
  if (desvio) { navegar(desvio, { reemplazar: true }); return; }
  try {
    if (areaActual !== r.area) {
      layoutActual?.desmontar?.();
      contenedor.innerHTML = '';
      layoutActual = r.layout ? await r.layout(contenedor) : null;
      areaActual = r.area;
    }
    const destino = layoutActual ? layoutActual.principal : contenedor;
    const elemento = await r.vista(ctx);
    if (numero !== contadorNavegacion) return; // llegó otra navegación mientras se cargaba
    destino.replaceChildren(elemento);
    sessionStorage.removeItem('withyou:recargado');
    elemento.classList?.add('vista-entra');
    layoutActual?.alNavegar?.(ctx);
    if (!ctx.mantenerScroll) window.scrollTo(0, 0);
    elemento.dispatchEvent(new CustomEvent('vista-montada', { bubbles: true }));
  } catch (e) {
    console.error('[WithYou] Error al mostrar la ruta', camino, e);
    // Archivos de una versión anterior en memoria (la aplicación se actualizó con la pestaña abierta): se recarga una vez
    const viejo = /does not provide an export|dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(e?.message || e));
    if (viejo && !sessionStorage.getItem('withyou:recargado')) { sessionStorage.setItem('withyou:recargado', '1'); location.reload(); return; }
    const destino = layoutActual ? layoutActual.principal : contenedor;
    destino.innerHTML = `<div class="contenedor seccion vacio"><h3>No pudimos mostrar esta página</h3><p>${String(e.message || e)}</p><a class="btn btn-marca" href="#/">Volver al inicio</a></div>`;
  }
}

export function iniciarRouter(elemento) {
  contenedor = elemento;
  window.addEventListener('hashchange', resolver);
  resolver();
}
