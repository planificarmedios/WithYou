// Vista genérica de una página armada con bloques (Inicio, Nosotros, Promociones, Contacto…).
// La configuración sale del servicio de páginas; si la página no existe, se muestra «no encontrada».

import { paginasService } from '../services/paginas.js';
import { renderPagina } from '../components/bloques.js';

export async function render(ctx) {
  const pagina = await paginasService.publicada(ctx.paginaId);
  if (!pagina) return (await import('./no-encontrado.js')).render(ctx);
  return renderPagina(pagina, ctx);
}
