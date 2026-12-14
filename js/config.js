// Configuración general de WithYou. Todas las rutas son relativas a index.html,
// así el proyecto funciona en cualquier carpeta (servidor local o GitHub Pages).

export const CONFIG = {
  nombre: 'WithYou',
  version: '0.7.0',
  // Datos iniciales de demostración (se cargan solo la primera vez o al restaurar)
  datosIniciales: 'data/initial-data.json',
  // Versión de esos datos: si una instalación tiene una anterior, se le suman las novedades (eventos, categorías…)
  versionDatos: 12,
  // Clave del almacenamiento local (LocalStorage)
  claveDatos: 'withyou:datos:v2',
  claveSesion: 'withyou:sesion:v1',
  imagenes: 'assets/images/',
  imagenesChicas: 'assets/images/sm/',
  sprite: 'assets/icons/sprite.svg',
  logoClaro: 'assets/logo/withyou-claro.png',
  logoOscuro: 'assets/logo/withyou-oscuro.png',
  // Moneda predeterminada: pesos. Cada viaje indica la suya (ARS para Argentina, USD para el exterior).
  moneda: 'ARS',
  monedas: { ARS: { simbolo: '$', nombre: 'pesos' }, USD: { simbolo: 'USD', nombre: 'dólares' } },
  idioma: 'es-AR'
};

// Imagen de un viaje o de la galería (versión grande o chica)
// Dirección absoluta (resuelta contra la página): sirve también dentro de variables CSS, que resuelven url() contra la hoja de estilos.
export const imagen = (nombre, chica = false) => new URL((chica ? CONFIG.imagenesChicas : CONFIG.imagenes) + nombre + '.jpg', document.baseURI).href;
