// Tarjeta «Instalá WithYou en tu celular» (PWA). Sin notificaciones Push.

import { esc, ico } from '../components/dom.js';
import { avisar } from '../components/ui.js';
import { instalacion } from '../services/instalacion.js';

const TEXTO = 'Abrí tu viaje con un toque desde la pantalla de inicio, también sin conexión.';

export function montarInstalar(contenedor, { siempre = false } = {}) {
  if (!contenedor) return;
  function dibujar() {
    const estado = instalacion.estado();
    if (estado === 'aplicacion' || (estado === 'no' && !siempre)) { contenedor.innerHTML = ''; return; }
    let cuerpo;
    if (estado === 'disponible') cuerpo = `<p>${esc(TEXTO)}</p><button type="button" class="btn btn-marca btn-chico" data-instalar-app>${ico('download')}Instalar la app</button>`;
    else if (estado === 'instalada') cuerpo = `<p>${ico('circle-check')} Listo: ya podés abrir WithYou desde la pantalla de inicio.</p>`;
    else if (estado === 'ios') cuerpo = `<p>${esc(TEXTO)}</p><ol class="pt-pasos"><li>Tocá ${ico('share-2')} <b>Compartir</b> en Safari.</li><li>Elegí <b>Agregar a inicio</b>.</li><li>Confirmá con <b>Agregar</b>.</li></ol>`;
    else cuerpo = '<p>Desde Chrome o Edge en Android, o Safari en iPhone, podés agregar el portal a la pantalla de inicio desde el menú del navegador.</p>';
    contenedor.innerHTML = `<section class="pt-tarjeta pt-instalar" aria-labelledby="ptInstalar"><span class="pt-instalar-ico">${ico('luggage')}</span><div><h2 id="ptInstalar">Tené tu viaje en el celular</h2>${cuerpo}<small>No envía notificaciones: las novedades se ven al abrirla y te avisamos por WhatsApp.</small></div></section>`;
  }
  contenedor.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-instalar-app]')) return;
    if (await instalacion.instalar()) avisar('WithYou instalada', 'La encontrás en la pantalla de inicio.');
  });
  const quitar = instalacion.alCambiar(() => { if (contenedor.isConnected) dibujar(); else quitar(); });
  dibujar();
}
