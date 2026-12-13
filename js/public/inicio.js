// Portada del sitio público: se arma con los bloques de la página «inicio» (ver js/components/bloques.js).

import { render as renderPaginaVista } from './pagina.js';

export const render = (ctx) => renderPaginaVista({ ...ctx, paginaId: 'inicio' });
