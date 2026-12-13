// Contenido institucional del sitio (agencia, categorías, beneficios, testimonios, galería).

import { db } from './db.js';

export const contenidoService = {
  async agencia() { return db.contenido('agencia'); },
  async categorias() { return db.contenido('categorias'); },
  async categoria(id) { return db.contenido('categorias').find((c) => c.id === id) || null; },
  async beneficios() { return db.contenido('beneficios'); },
  async testimonios() { return db.contenido('testimonios'); },
  async galeria() { return db.contenido('galeria'); },
  async creditos() { return db.contenido('creditosImagenes'); },

  // Configuración general (Administración)
  async guardarAgencia(datos) {
    const errores = {};
    const req = { nombre: 'Escribí el nombre comercial.', razonSocial: 'Escribí la razón social.', telefono: 'Escribí el teléfono.', email: 'Escribí el correo.', direccion: 'Escribí la dirección.' };
    Object.entries(req).forEach(([k, m]) => { if (!String(datos[k] || '').trim()) errores[k] = m; });
    if (datos.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.email.trim())) errores.email = 'Revisá el correo.';
    if (datos.whatsapp && String(datos.whatsapp).replace(/\D/g, '').length < 10) errores.whatsapp = 'Revisá el número de WhatsApp (con código de área).';
    if (Object.keys(errores).length) { const e = new Error('Hay datos para revisar.'); e.errores = errores; throw e; }
    const actual = db.contenido('agencia');
    const limpio = {};
    ['nombre', 'razonSocial', 'lema', 'telefono', 'whatsapp', 'email', 'direccion', 'horarios', 'legajo', 'whatsappMensaje'].forEach((k) => (limpio[k] = String(datos[k] ?? actual[k] ?? '').trim()));
    return db.guardarContenido('agencia', { ...actual, ...limpio });
  }
};
