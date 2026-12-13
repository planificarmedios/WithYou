// Sesión de la demostración.
// ATENCIÓN: es un acceso solo demostrativo, no un mecanismo de autenticación seguro:
// las claves están en el JSON de datos y se comparan en el navegador. En producción (etapa 7)
// se reemplaza por autenticación en el servidor con contraseñas protegidas y sesiones seguras.

import { CONFIG } from '../config.js';
import { db } from './db.js';

let memoria = null;
const leer = () => { try { return JSON.parse(sessionStorage.getItem(CONFIG.claveSesion) || 'null'); } catch (e) { return null; } };

export const sesionService = {
  // Ingreso con usuario o correo; devuelve la sesión o lanza un error con mensaje para la pantalla
  async ingresar(identificador, clave) {
    const id = String(identificador || '').trim().toLowerCase();
    if (!id || !clave) { const e = new Error('Completá el usuario y la clave.'); e.campo = !id ? 'usuario' : 'clave'; throw e; }
    const u = db.contenido('usuarios').find((x) => x.usuario.toLowerCase() === id || (x.email || '').toLowerCase() === id);
    if (!u || u.clave !== clave) { const e = new Error('El usuario o la clave no son correctos.'); e.campo = 'clave'; throw e; }
    const sesion = { usuario: u.usuario, nombre: u.nombre, email: u.email || '', rol: u.rol, pasajeroId: u.pasajeroId || null, desde: new Date().toISOString() };
    try { sessionStorage.setItem(CONFIG.claveSesion, JSON.stringify(sesion)); } catch (e) { /* sin almacenamiento: la sesión dura lo que la página */ }
    memoria = sesion;
    return sesion;
  },
  salir() { memoria = null; try { sessionStorage.removeItem(CONFIG.claveSesion); } catch (e) { /* sin acción */ } },
  actual() { return memoria || leer(); },
  esAdmin() { return this.actual()?.rol === 'admin'; }
};
