// Enlaces de WhatsApp (wa.me) para el sitio y, más adelante, el centro de comunicaciones.
// Solo arma enlaces: nunca envía mensajes ni usa la API de WhatsApp Business. Abrir WhatsApp no es «enviado».

// Normaliza un teléfono argentino al formato internacional de WhatsApp (549 + código de área + número, 13 dígitos).
// Acepta formatos habituales: «+54 9 11 5555-0199», «011 15 5555-0199», «(0351) 15-555-0199», «11 5555 0199».
// Devuelve null si no puede obtener un número válido.
export function normalizarTelefonoAR(texto) {
  let d = String(texto || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('54')) d = d.slice(2);
  if (d.startsWith('9') && d.length >= 11) d = d.slice(1); // el 9 de celular (ningún código de área empieza con 9)
  if (d.startsWith('0')) d = d.slice(1);
  // «15» después del código de área (2, 3 o 4 dígitos): se quita
  if (d.length === 12) {
    for (const largo of [2, 3, 4]) {
      if (d.substr(largo, 2) === '15') { d = d.slice(0, largo) + d.slice(largo + 2); break; }
    }
  }
  return d.length === 10 ? '549' + d : null;
}

// Enlace wa.me con el mensaje precargado (sin número, WhatsApp pide elegir el contacto)
export function enlaceWhatsApp(telefono, mensaje = '') {
  const numero = telefono ? normalizarTelefonoAR(telefono) : '';
  if (telefono && !numero) return null;
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${numero || ''}${texto}`;
}
