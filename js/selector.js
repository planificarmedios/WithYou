// Pantalla inicial: selector de acceso a las tres áreas de la demostración.

import { CONFIG, imagen } from './config.js';
import { crear, esc, ico } from './components/dom.js';
import { db } from './services/db.js';

const AREAS = [
  {
    id: 'sitio', titulo: 'Sitio público', texto: 'La vidriera de la agencia: eventos con traslado desde Mar del Plata, viajes, calendario y consultas.',
    imagen: 'fiesta-escenario', icono: 'globe', enlace: '#/sitio', accion: 'Entrar al sitio', disponible: true
  },
  {
    id: 'admin', titulo: 'Administración', texto: 'Pasajeros, viajes, reservas, cuenta corriente, documentación y reportes.',
    imagen: 'planificacion', icono: 'layout-dashboard', enlace: '#/admin', accion: 'Entrar al panel', disponible: true
  },
  {
    id: 'pasajero', titulo: 'Mi cuenta (pasajero)', texto: 'El espacio del viajero: próximos viajes, pagos, documentación y avisos.',
    imagen: 'viajera-callejon', icono: 'circle-user', enlace: '#/portal', accion: 'Entrar al portal', disponible: true
  }
];

export async function render() {
  const usuarios = db.contenido('usuarios');
  const el = crear(`
  <div class="selector">
    <div class="selector-fondo" aria-hidden="true"></div>
    <header class="selector-cabecera contenedor">
      <img class="selector-logo" src="${CONFIG.logoClaro}" alt="WithYou" width="320" height="58">
      <span class="chip selector-chip">${ico('sparkles')}Prototipo de demostración</span>
    </header>
    <main class="contenedor selector-cuerpo">
      <div class="selector-intro">
        <h1>¡Viajemos <span>juntos!</span></h1>
        <p>Traslados a eventos y viajes grupales, con acompañamiento en cada paso. Elegí cómo querés recorrer WithYou: todo funciona en este navegador, con datos ficticios.</p>
      </div>
      <div class="selector-areas">
        ${AREAS.map((a, i) => `
        <article class="area ${a.disponible ? '' : 'area-pronto'}" style="--retraso:${i * 90}ms">
          <div class="area-foto"><img src="${imagen(a.imagen, true)}" alt="" loading="eager"></div>
          <div class="area-cuerpo">
            <span class="area-icono">${ico(a.icono)}</span>
            <h2>${esc(a.titulo)}</h2>
            <p>${esc(a.texto)}</p>
            ${a.disponible
              ? `<a class="btn btn-acento" href="${a.enlace}">${esc(a.accion)}${ico('arrow-right')}</a>`
              : `<span class="btn btn-vidrio" aria-disabled="true">${ico('clock')}Próximamente · ${esc(a.etapa)}</span>`}
          </div>
        </article>`).join('')}
      </div>
      <section class="selector-perfiles" aria-labelledby="perfilesTitulo">
        <h2 id="perfilesTitulo">${ico('user')}Perfiles de prueba</h2>
        <p>Accesos de demostración, sin seguridad real: se ingresa con el usuario o el correo. El portal del pasajero también se puede instalar en el celular como aplicación.</p>
        <ul>
          ${usuarios.map((u) => `<li><strong>${esc(u.nombre)}</strong><span>${u.rol === 'admin' ? 'Administración' : 'Pasajero'}</span><code>${esc(u.usuario)} / ${esc(u.clave)}</code>${u.email ? `<small>${ico('mail')}${esc(u.email)}</small>` : ''}</li>`).join('')}
        </ul>
      </section>
    </main>
    <footer class="selector-pie contenedor">WithYou · prototipo v${esc(CONFIG.version)} · Los datos se guardan solo en este navegador.</footer>
  </div>`);
  return el;
}
