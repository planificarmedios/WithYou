// Página no encontrada.

import { crear, ico } from '../components/dom.js';

export async function render() {
  return crear(`<div class="contenedor seccion pagina-sin-portada"><div class="vacio tarjeta">
    <div class="vacio-ico">${ico('compass')}</div>
    <h3>Esta página se fue de viaje</h3>
    <p>No encontramos la dirección que buscás.</p>
    <div class="vacio-acciones"><a class="btn btn-marca" href="#/sitio">Ir al inicio</a><a class="btn btn-borde" href="#/">Selector de la demostración</a></div>
  </div></div>`);
}
