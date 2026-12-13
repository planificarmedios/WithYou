// Adaptador de almacenamiento: LocalStorage del navegador.
// Es la única pieza que sabe dónde se guardan los datos. Para pasar a una API,
// se reemplaza este adaptador (y el repositorio), sin tocar las pantallas.

export const almacenLocal = {
  leer(clave) {
    try {
      const texto = localStorage.getItem(clave);
      return texto ? JSON.parse(texto) : null;
    } catch (e) {
      console.warn('[WithYou] No se pudo leer el almacenamiento local', e);
      return null;
    }
  },
  escribir(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (e) {
      console.error('[WithYou] No se pudo guardar en el almacenamiento local', e);
      return false;
    }
  },
  borrar(clave) {
    try { localStorage.removeItem(clave); } catch (e) { /* sin acción */ }
  },
  disponible() {
    try {
      const k = '__withyou_prueba__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }
};
