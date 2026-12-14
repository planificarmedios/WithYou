# WithYou · Traslados a eventos y viajes (prototipo de demostración)

Prototipo navegable de una agencia de Mar del Plata. Su actividad principal son los **traslados grupales a eventos** (recitales, fiestas, festivales, partidos y eventos especiales) con ida y vuelta; también organiza **viajes turísticos**. Las dos modalidades conviven en el mismo modelo: una salida es un traslado a evento o un viaje turístico. Tiene tres áreas:

| Área | Estado |
|---|---|
| **Sitio público**: inicio, viajes (catálogo con filtros), ficha de cada viaje, promociones, calendario de salidas, nosotros, contacto y WhatsApp | Etapa 1 · lista |
| **Administración**: tablero, viajes, pasajeros, reservas, pagos y cuotas, documentación, promociones, consultas y configuración | Etapa 2 · lista |
| **Portal del pasajero**: mis viajes, mis pagos, mi documentación, mis datos y novedades (instalable como aplicación, sin notificaciones Push) | Etapa 3 · lista |
| **Comunicaciones**: motor de reglas, tareas con estados, plantillas, comunicaciones manuales individuales, simulación, historial y avisos de mantenimiento; envío asistido por WhatsApp (wa.me, siempre con confirmación manual) | Etapa C · lista |
| **Contenido del sitio**: constructor visual con biblioteca de bloques, vista previa en escritorio y móvil, propiedades sin código, borrador, publicación, versiones y plantillas | Etapa D · lista |

El alcance completo está en `docs/contexto-maestro.md` y el plan, con las decisiones de arquitectura, en `docs/plan.md`.

Está hecho con HTML, CSS y JavaScript (módulos ES), sin compilación ni dependencias externas: las fuentes, los íconos y las imágenes están dentro de la carpeta.

## Cómo ejecutarlo

Tiene que servirse por HTTP: el navegador no permite leer los datos iniciales si se abre `index.html` como archivo.

- **Servidor local**, desde esta carpeta, con cualquiera de estos comandos:
  - `php -S 127.0.0.1:8000`
  - `python -m http.server 8000`
  - `npx serve .`

  Después se abre `http://127.0.0.1:8000/`.
- **En línea (GitHub Pages)**: https://planificarmedios.github.io/WithYou/ . Se publica sola con cada cambio en la rama `main` (`.github/workflows/pages.yml`: copia `index.html`, `manifest.json`, `sw.js`, `css`, `js`, `data` y `assets`; no hay compilación). Todas las rutas son relativas y la navegación usa `#/…`, así que funciona bajo `/WithYou/` sin configurar nada.

> **Importante:** es una demostración estática. GitHub Pages no ejecuta PHP ni tiene base de datos: cada navegador guarda sus propios datos (LocalStorage), así que lo que se cambia en un dispositivo **no** aparece en otro. La versión de producción (PHP, MySQL, documentos privados, tareas programadas) está prevista en `docs/plan.md`.

## Repositorio

`https://github.com/planificarmedios/WithYou` (rama `main`). Es un proyecto independiente: no comparte archivos, configuración ni dependencias con ningún otro sistema.

## Datos

- Los datos iniciales están en `data/initial-data.json`. La primera vez se copian al LocalStorage del navegador (clave `withyou:datos:v2`), y desde ahí se leen y guardan todos los cambios.
- **Páginas por bloques:** cada página del sitio (inicio, nosotros, promociones, contacto y la portada de viajes) se guarda como una lista de secciones con su tipo y su configuración (colección `paginas`). `js/components/bloques.js` las convierte en pantalla. Los bloques de viajes, promociones y testimonios toman los datos de sus módulos: nada se carga dos veces.
- **Moneda:** cada viaje tiene la suya: pesos (`$`) para Argentina y dólares (`USD`) para el exterior. Los precios de monedas distintas nunca se comparan ni se suman.
- **Promociones:** se muestran solo las activas dentro de su período. El precio con descuento se calcula sobre el precio actual del viaje.
- Las vistas nunca leen el JSON directamente: pasan por la capa de servicios (`js/services/`). Para conectar una API más adelante, alcanza con reemplazar `db.js` (y `storage.js`) por llamadas HTTP con las mismas funciones; las vistas no cambian.
- **Modalidades:** cada salida tiene `modalidad` (`evento`, `menores` o `turismo`). Las salidas para menores guardan además edades, fecha límite, acompañamiento y sus requisitos (`viaje.menores`); la inscripción y la habilitación de cada chico se calculan en `js/services/inscripciones.js`, y los mensajes al responsable quedan en la colección `comunicaciones`. Los eventos guardan el evento, los puntos de encuentro con su horario, el regreso, la entrada, el cronograma y cuántos días antes de salir vence el saldo.
- **Versión de los datos:** si el navegador tiene datos de una versión anterior, al abrir se le suman las novedades (por ejemplo, los eventos) sin tocar lo que ya tenía.
- Los datos son ficticios. Para regenerarlos (son siempre los mismos): `node tools/generar-datos.mjs`.
- En **Administración → Configuración** se puede descargar un respaldo en JSON, cargarlo de nuevo o volver a los datos iniciales.
- La documentación de los pasajeros guarda solo estados, fechas y observaciones: no se piden ni se guardan documentos personales.

## Perfiles de demostración

| Usuario | Clave | Perfil |
|---|---|---|
| `admin` o `planificarmedios@gmail.com` | `admin123` | Administración |
| `juan` o `juan.perez@ejemplo.com` | `juan123` | Pasajero (Juan Pérez) |
| `maria` o `maria.gonzalez@ejemplo.com` | `maria123` | Pasajera (María González), responsable de dos chicos en salidas para menores |

Son accesos **solo de demostración**: no son un mecanismo de autenticación seguro. Las claves están en el JSON y se comparan en el navegador.

El panel se abre en `#/admin` y el portal del pasajero en `#/portal`; sin sesión, los dos llevan a `#/ingreso`. Cada perfil entra solo a su área, y un pasajero ve únicamente sus propios datos.

## RoadMap de la presentación

En el panel, el botón **RoadMap** (junto a «Ver sitio») abre una guía de 10 etapas para presentar WithYou en unos 20 minutos con un solo caso: Juan Pérez reserva el «Festival Rock en el Río». Cada etapa explica qué mostrar y qué valor tiene, y lleva a las pantallas reales; la píldora «RoadMap n/10» vuelve a la guía desde cualquier pantalla. El escenario se arma con datos ficticios marcados y se puede reiniciar sin tocar el resto. Detalle en `docs/plan.md`, sección 14.

## Aplicación instalable

El portal se puede instalar como aplicación (PWA) desde el navegador: en Chrome, Edge y Android, con «Instalar la app» (en Inicio o en Mis datos) o desde el menú del navegador; en iPhone y iPad, con «Compartir» → «Agregar a inicio». La aplicación abre directo en el portal.

- `sw.js` guarda los archivos de la aplicación, así que el portal abre sin conexión con los últimos datos guardados en el navegador.
- Necesita HTTPS (GitHub Pages lo da) o `127.0.0.1`.
- **No usa notificaciones Push:** las novedades de la agencia se ven al abrir el portal.
- Al cambiar archivos de la aplicación, subir `VERSION` en `sw.js` para que los navegadores tomen la versión nueva.

## Estructura

```
index.html          página única
manifest.json       datos de la aplicación instalable (PWA)
sw.js               service worker: archivos guardados para usar sin conexión (sin Push)
css/                variables (sistema de diseño), base, sitio público, selector, administración y portal
js/app.js           arranque y rutas
js/router.js        enrutador por hash
js/config.js        configuración
js/services/        datos: storage, db (repositorio) y servicios de dominio
js/components/      componentes reutilizables (tarjetas, calendario, tabla, desplegables, formularios, modales)
js/public/          vistas del sitio público
js/admin/           vistas del panel de Administración
js/portal/          vistas del portal del pasajero
data/               datos iniciales
assets/             logo, íconos, fuentes e imágenes
tools/              generador de los datos de demostración
docs/               documento rector y plan de trabajo
```

## Créditos

- Fotografías: Unsplash (licencia Unsplash) y Wikimedia Commons. El detalle de autor y licencia de cada imagen de Wikimedia está en «Créditos de las imágenes», al pie del sitio.
- Íconos: [Lucide](https://lucide.dev) (licencia ISC).
- Tipografías: Nunito e Inter (SIL Open Font License).
