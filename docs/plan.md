# WithYou: plan de trabajo y decisiones de arquitectura

Este documento explica cómo se implementa el documento rector (`docs/contexto-maestro.md`) sobre el código que ya existía. El criterio es extender lo que funciona, no rehacerlo.

Última actualización: 12/12/2026.

## 1. Punto de partida (11/12/2026)

La primera versión ya tenía la base que pide el documento rector:

- **Página única** con módulos ES, sin compilación y con rutas relativas. Funciona en GitHub Pages.
- **Enrutador por hash** (`#/sitio/...`). Cada área tiene su propio diseño y sus vistas se cargan a demanda.
- **Capa de datos separada de las pantallas**:
  - `db.js` es el repositorio: guarda en LocalStorage y la primera vez carga `data/initial-data.json`;
  - los servicios de dominio son asíncronos, para que más adelante se puedan reemplazar por una API.
- **Sitio público completo**: inicio, catálogo con filtros, ficha del viaje, calendario, contacto y consultas que quedan guardadas.
- **Generador de datos** (`tools/generar-datos.mjs`): siempre produce los mismos datos ficticios.

## 2. Decisiones tomadas con Leandro (12/12/2026)

| Tema | Decisión |
|---|---|
| Páginas del sitio | Se arman con bloques desde ahora. La versión publicada se ve igual que antes. |
| Moneda | Cada viaje tiene su moneda: pesos para Argentina y dólares para el exterior. Los totales nunca suman monedas distintas. |
| Cuenta de administración | `planificarmedios@gmail.com` (clave de demostración `admin123`). Queda visible en el JSON, porque es una demostración. |

## 3. Arquitectura

### 3.1 Datos

- La clave del almacenamiento pasa a `withyou:datos:v2`. Los datos de la v1 no se migran: la demostración se reinstala.
- **Colecciones nuevas:**
  - `promociones` (`PR-`): título, viaje, descuento, inicio, fin, estado, condiciones, texto comercial y si es destacada;
  - `paginas`: configuración de cada página del sitio.
- **Viajes:**
  - estados guardados: `borrador`, `publicado`, `suspendido` y `finalizado`. «Completo» no se guarda: sale de la disponibilidad;
  - campos nuevos: `moneda`, `inscripcionesAbiertas` y `observaciones`.
- **Documentación:** campo `fechaLimite` y estado `observada`. Solo se guardan metadatos y estados, nunca archivos personales.
- **Fecha de referencia** de los datos: 12/12/2026. Las pantallas usan la fecha real del navegador.
  - Más adelante se suma un control «fecha de la demostración», para recorrer los avisos de los escenarios sin esperar.

### 3.2 Páginas por bloques

Una página se guarda así:

```
{ id, titulo, ruta,
  publicada: { version, fecha, secciones: [ { id, tipo, visible, props } ] },
  borrador: null | { ... },
  versiones: [] }
```

- El sitio muestra siempre `publicada`. `borrador` y `versiones` quedan para el editor (etapas 5 y 6).
- **Renderizador** (`js/components/bloques.js`):
  - cada bloque define `datos()` (lo pide a los servicios), `html()` y, si lo necesita, `montar()`;
  - un bloque desconocido o con error se omite sin romper la página.
- **Bloques disponibles:** `hero`, `viajes`, `categorias`, `destinos`, `promociones`, `beneficios`, `imagen_texto`, `testimonios`, `galeria`, `contacto_banda`, `portada`, `cifras`, `contacto` y `preguntas`.
- **Los bloques dinámicos no duplican datos:** viajes, promociones y testimonios salen de sus módulos, y la configuración solo dice cuántos mostrar y de dónde.
- Los textos admiten variables, por ejemplo `{cantidad}` en la portada del catálogo.

### 3.3 Precios y promociones

- **Una promoción se ve en el sitio solo si cumple todo esto:**
  - estado `activa`;
  - la fecha de hoy está dentro de su período;
  - su viaje está publicado y todavía no salió.
  Una promoción vencida o en borrador no se borra: simplemente no se muestra.
- **Precio con descuento:** siempre se calcula sobre el precio actual del viaje, redondeado (pesos al millar, dólares a la decena). Nunca se guarda.
- **En el catálogo:**
  - filtro de moneda (Todas, Pesos, Dólares); el tope de precio aparece recién al elegir una moneda;
  - el orden por precio muestra primero los viajes en pesos y después los en dólares, cada grupo ordenado;
  - filtro «Solo viajes en promoción».

### 3.4 WhatsApp

- `js/services/whatsapp.js` normaliza teléfonos argentinos al formato `549…` y arma enlaces `wa.me`. Lo va a reutilizar el centro de comunicaciones (etapa 4).
- En el sitio, el botón flotante y los enlaces muestran primero el mensaje. WhatsApp se abre solo si la persona lo confirma.
- Nunca se envía nada automáticamente, ni se usa la API de WhatsApp Business ni automatizaciones no oficiales. Abrir WhatsApp no equivale a «enviado»: en el centro de comunicaciones lo va a confirmar Natalia a mano.

## 4. Escenarios de demostración (sección 6.6)

| # | Escenario | Dónde está en los datos |
|---|---|---|
| 1 | Cataratas del Iguazú: salida 15/03/2027, 5 días, $ 450.000, 12 cupos | `V-102` |
| 2 | María González: documentación pendiente, límite 20/02/2027 | `P-0002`, reserva de `V-102`, DNI pendiente |
| 3 | Juan Pérez: cuota de $ 85.000 de Bariloche, vencimiento 20/12/2026 | `P-0001`, reserva de `V-103`, cuota 2 de 8 |
| 4 | Mantenimiento de WithYou: $ 45.000, vence 20/12/2026 | Etapa 4 (obligaciones y avisos) |
| 5 | Mar del Plata: salida 18/12/2026, recordatorio 3 días antes | `V-115` |
| 6 | Promoción Mendoza: 15 % hasta el 31/01/2027 | `PR-001` sobre `V-116` |

Además, los datos traen:

- un viaje con inscripciones cerradas (`V-099`) y uno suspendido (`V-112`);
- una promoción vencida (`PR-003`) y una en borrador (`PR-004`);
- documentos observados.

## 5. Etapas

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Sitio público, con Nosotros, Promociones, WhatsApp, acceso al portal y páginas por bloques | Lista (12/12/2026) |
| 2 | Panel de Natalia: ingreso de demostración, tablero, viajes, pasajeros, reservas, pagos y cuotas, documentación, promociones, consultas y configuración | Lista (12/12/2026) |
| 3 | Portal del pasajero + PWA instalable (sin notificaciones Push) | Lista (12/12/2026) |
| 3 bis | Traslados a eventos como actividad principal (sin perder lo turístico) y gestión de menores: bloque 1 (dos modalidades) listo; bloques 2 a 4 pendientes | En curso |
| 4 | Motor de eventos y reglas, plantillas, centro de comunicaciones por WhatsApp y obligación de mantenimiento | Pendiente |
| 5 | Administración de contenidos (textos, imágenes, testimonios, galería, preguntas) | Lista (etapa D, 13/12/2026; sección 13) |
| 6 | Constructor visual: agregar, ordenar y configurar bloques; borrador, publicación y versiones | Lista (etapa D, 13/12/2026; sección 13) |
| 7 | Preparación para producción (PHP/MySQL, tareas programadas) | Pendiente |

## 6. Archivos de la etapa 1 bis (12/12/2026)

**Nuevos:**

- `js/components/bloques.js`
- `js/services/paginas.js`
- `js/services/promociones.js`
- `js/services/whatsapp.js`
- `js/public/pagina.js`
- `docs/contexto-maestro.md`
- `docs/plan.md`
- cuatro fotos de Mar del Plata y Mendoza en `assets/images/` y `assets/images/sm/`

**Modificados:**

- **Datos:** `tools/generar-datos.mjs` y `data/initial-data.json` (regenerado).
- **Configuración y servicios:**
  - `js/config.js`: moneda, monedas y clave v2;
  - `js/services/db.js`: colecciones nuevas;
  - `js/services/viajes.js`: estados, inscripciones, promociones y precios por moneda.
- **Componentes:**
  - `js/components/format.js`: símbolo de la moneda;
  - `js/components/tarjetaViaje.js`: promoción e inscripciones cerradas.
- **Vistas y rutas:**
  - `js/app.js`: rutas Nosotros y Promociones;
  - `js/public/inicio.js`: ahora usa los bloques;
  - `js/public/catalogo.js`: portada configurable, moneda y promoción;
  - `js/public/viaje.js`: promoción, inscripciones cerradas y observaciones;
  - `js/public/calendario.js`: moneda de cada viaje;
  - `js/public/layout.js`: menú, WhatsApp y acceso al portal;
  - `js/selector.js`: correos de los perfiles.
- **Estilos e íconos:** `css/public.css`, `css/selector.css`, `css/styles.css` y `assets/icons/sprite.svg` (la estrella se rellena desde CSS).
- `README.md`.

**Eliminados:**

- `js/public/contacto.js`: lo reemplazan los bloques `contacto` y `preguntas` de la página «contacto».

## 7. Etapa 2: panel de Administración (12/12/2026)

### 7.1 Pantallas

- **Ingreso** (`#/ingreso`): usuario o correo y clave, con botones que completan un perfil de demostración. Sin sesión, cualquier dirección `#/admin…` lleva al ingreso y vuelve a ella después de entrar. Desde la etapa 3, un pasajero entra a su portal (sección 8).
- **Tablero:**
  - indicadores: saldo a cobrar, vencidas, vencen en 7 días, documentación, viajes, reservas, pasajeros y consultas;
  - «Requiere atención» con enlaces al listado ya filtrado;
  - próximas salidas, próximos cobros, agenda de 45 días y consultas nuevas.
- **Viajes:**
  - listado con vistas y filtros;
  - ficha con ocupación, cobros, documentación y acciones de estado: publicar, suspender, pasar a borrador, finalizar, abrir o cerrar inscripciones;
  - formulario de alta y edición: la región define la moneda.
- **Pasajeros:** listado con vistas (clientes, interesados, con deuda, documentación, inactivos) y ficha con reservas, saldos por moneda, documentos y contactos. El alta y la edición controlan DNI y correo repetidos mientras se escribe.
- **Reservas:**
  - alta con vista previa del plan de cuotas;
  - cambios de estado: la cancelación pide motivo y deja las cuotas sin efecto;
  - ficha con plan de pagos, pagos registrados, documentación y observaciones.
- **Pagos y cuotas:** vencidas, por vencer, todas las cuotas a cobrar y pagos registrados, con totales separados por moneda y exportación CSV. El pago se imputa a una cuota y no puede superar su saldo.
- **Documentación:**
  - alertas fuera de término y por vencer (15 días), documentos para revisar y observados;
  - «Observada» exige el motivo;
  - solo estados y fechas, sin archivos.
- **Promociones:** alta, edición (con el precio final calculado) y borrado.
- **Consultas:** seguimiento (respondida, descartada, reabrir). «Crear pasajero» trae los datos precargados y vincula la consulta. Si el correo ya existe, se asocia a ese pasajero.
- **Configuración:** datos de la agencia (los muestra el sitio público al instante) y datos de la demostración (cantidades, descargar y cargar un respaldo JSON, volver a los datos iniciales).
- Comunicaciones (etapa 4) y Contenido del sitio (etapa 5) figuraban en el menú como deshabilitados; hoy están habilitados (secciones 12 y 13).

### 7.2 Decisiones

- **Acceso:** la sesión de demostración vive en `sessionStorage` y se cierra con «Salir». No es un mecanismo de seguridad; en la etapa 7 lo reemplaza el ingreso en el servidor.
- **Lógica en los servicios:** las vistas no tocan `db.js`. El estado de la cuota se calcula a partir de los pagos, y «Completo» sale de la ocupación: ninguno de los dos se guarda.
- **Importes:** siempre agrupados por moneda (`montos()` en `js/admin/comun.js`); nunca se suman pesos con dólares.
- **Componentes compartidos:**
  - tabla `crearTabla()`, en `js/components/tabla.js`: búsqueda sin acentos y con varias palabras, orden, «Mostrar» 10/25/50/Todos, paginación, filtros, «Mostrando X a Y de Z» y tarjetas en celulares;
  - formularios en ventana: `formularioModal()`.
- **Desplegables:** `js/components/desplegable.js` es un componente propio, al estilo de Select2 y sin dependencias:
  - búsqueda cuando hay más de 9 opciones, grupos, resaltado de coincidencias, teclado completo, apertura hacia abajo y cierre al tocar afuera;
  - el `select` original queda oculto en el formulario, así que la lectura de datos no cambia;
  - se usa en el buscador de la portada (destino con sugerencias agrupadas Argentina / Exterior, mes agrupado por año y tipo), en el catálogo y en todo el panel.

### 7.3 Archivos

**Nuevos:**

- `css/admin.css`
- `js/admin/`: `comun.js`, `layout.js`, `ingreso.js`, `tablero.js`, `viajes.js`, `viaje.js`, `viaje-form.js`, `pasajeros.js`, `pasajero.js`, `pasajero-form.js`, `reservas.js`, `reserva.js`, `reserva-form.js`, `acciones.js`, `pagos.js`, `documentacion.js`, `promociones.js`, `consultas.js`, `configuracion.js`
- `js/components/tabla.js`, `js/components/desplegable.js`
- `js/services/tablero.js`, `js/services/notificaciones.js`, `js/services/respaldo.js`

**Modificados:**

- `js/app.js`: rutas del panel y del ingreso, con la guarda de acceso;
- `index.html`: carga `css/admin.css`;
- `js/selector.js`: la tarjeta de Administración queda habilitada;
- `js/services/consultas.js`: estados, cambio de estado y vínculo con el pasajero;
- `js/services/contenido.js`: `guardarAgencia()`;
- `js/components/dom.js`: el foco de un error puede caer en un grupo de opciones;
- `js/components/bloques.js` y `js/public/catalogo.js`: desplegables nuevos;
- `css/styles.css` y `css/public.css`: estilos de los desplegables;
- `README.md`.

### 7.4 Pruebas

- **Panel:** 55 casos a 1920 y 1366 px y 57 a 1024, 768 y 500 px, todos correctos. Cubren:
  - ingreso, clave incorrecta y guarda;
  - todos los módulos, sin desborde;
  - alta con duplicado, reserva con cuotas y documentos, pago y sobrepago, documento observado y cancelación;
  - viaje nuevo publicado, promoción, consulta convertida y configuración reflejada en el sitio;
  - salir, menú del celular y ningún error de JavaScript.
- **Desplegables:** 23/23 a 1920, 1366, 768 y 500 px.
- **Sitio público (regresión):** 74/74 a 1920, 1366 y 1024 px y 76/76 a 768 y 500 px.

## 8. Etapa 3: portal del pasajero y aplicación instalable (12/12/2026)

### 8.1 Pantallas

Pensadas primero para el celular: barra superior con campana y avatar, pestañas abajo (Inicio, Mis viajes, Pagos, Documentos, Mis datos) y, desde 900 px, menú arriba.

- **Ingreso** (`#/ingreso?perfil=pasajero`): la misma pantalla del panel, con foto y textos para pasajeros. Sin sesión, cualquier dirección `#/portal…` lleva al ingreso y vuelve a ella después de entrar. Cada perfil va a su área: Administración no ve el portal y un pasajero nunca entra al panel.
- **Inicio** (`#/portal`):
  - saludo y próximo viaje, con cuenta regresiva y avance de pagos;
  - «Para tener en cuenta»: cuotas vencidas o por vencer, documentación observada o faltante y novedades sin leer;
  - saldo por moneda y documentación pendiente, tarjeta para instalar la aplicación, novedades y ayuda (WhatsApp y teléfono de la agencia).
- **Mis viajes** (`#/portal/viajes`): próximos e historial (`?ver=anteriores`), con estado, fechas y saldo.
- **Reserva** (`#/portal/reservas/:id`):
  - estado de la inscripción explicado con palabras del pasajero;
  - pagos: total, pagado, saldo, avance, cuotas y pagos registrados;
  - documentación, datos del viaje (transporte, alojamiento, itinerario, qué incluye, condiciones) y consulta por WhatsApp.
  - Una reserva ajena o inexistente responde igual: «No encontramos esa reserva».
- **Pagos** (`#/portal/pagos`): saldo y pagado por moneda; cuotas agrupadas por viaje (vencidas y la próxima a la vista, el resto plegado); «Ya pagué: enviar comprobante» por WhatsApp; «Cómo pagar» con texto fijo; pagos registrados.
- **Documentación** (`#/portal/documentacion`): qué pide la agencia para cada viaje, en qué estado está, qué hacer y, si está observada, qué corregir. «Enviar por WhatsApp» abre el chat con el mensaje listo. No se suben archivos; lo de viajes anteriores queda plegado.
- **Novedades** (`#/portal/novedades`): avisos de la agencia, marcar uno o todos como leídos.
- **Mis datos** (`#/portal/datos`): datos personales de solo lectura (las correcciones se piden por WhatsApp) y formulario de contacto y contacto de emergencia; instalar la aplicación y salir.

### 8.2 Decisiones

- **Privacidad:** `js/services/portal.js` toma el pasajero solo de la sesión; ninguna función recibe un identificador de pasajero desde la pantalla. Del viaje se entrega una lista cerrada de campos (`viajePublico`).
- **Qué puede cambiar el pasajero:** teléfono, correo, domicilio, localidad, provincia y contacto de emergencia, con las mismas validaciones del panel y sin aceptar el correo de otro pasajero. Nombre, DNI y fecha de nacimiento los corrige la agencia.
- **Reglas compartidas:** el estado de las cuotas, los saldos por moneda y las alertas de documentación salen de los mismos servicios que usa el panel. Nunca se suman pesos con dólares.
- **WhatsApp:** el portal solo abre `wa.me` con el mensaje precargado; el pasajero lo envía desde su teléfono.
- **Aplicación instalable (PWA):**
  - `manifest.json` abre directamente el portal (`start_url`), con accesos directos a Pagos, Documentos y Novedades;
  - `sw.js`: guarda al instalarse los archivos necesarios para abrir el portal (uno por uno: si alguno falla, los demás quedan); primero la red para los archivos de la aplicación y, sin conexión, lo guardado; imágenes y fuentes desde lo guardado; cachés con versión, que se renuevan al cambiarla;
  - «Instalar la app» aparece cuando el navegador lo permite (`beforeinstallprompt`); en iPhone y iPad se explica cómo agregarla desde «Compartir»;
  - aviso «Sin conexión» mientras no hay red; los datos son los últimos guardados en el navegador.
- **Sin notificaciones Push:** no hay eventos `push` ni `notificationclick`, ni suscripciones, claves VAPID, servicios externos o pedidos de permiso. Las novedades se ven al abrir el portal.
- Al cambiar los archivos de la aplicación hay que subir `VERSION` en `sw.js` (y `CONFIG.version`).

### 8.3 Archivos

- Nuevos:
  - `js/services/portal.js`: datos del portal, siempre del pasajero de la sesión;
  - `js/services/instalacion.js`: registro del service worker y estado de la instalación;
  - `js/portal/`: `layout.js`, `comun.js`, `inicio.js`, `viajes.js`, `reserva.js`, `pagos.js`, `documentacion.js`, `novedades.js`, `datos.js` e `instalar.js`;
  - `css/portal.css` y `sw.js`.
- Modificados:
  - `js/app.js`: rutas del portal, guarda del pasajero y registro del service worker;
  - `js/admin/ingreso.js`: destino según el perfil, foto y textos para pasajeros;
  - `js/selector.js` y `js/public/layout.js`: el acceso al portal ya lleva a `#/portal`;
  - `index.html` (estilos del portal), `manifest.json` y `js/config.js` (versión 0.3.0).

### 8.4 Pruebas

- **Portal:** 46/46 a 1920, 1366, 1024 y 768 px y en celulares de 390 y 360 px. Cubren:
  - guarda e ingreso de Juan y María, cada uno con sus datos;
  - inicio, viajes e historial, reserva, pagos, documentación y novedades, sin desborde;
  - reserva de otro pasajero o inexistente;
  - edición de contacto con correo inválido y con el correo de otra persona;
  - aviso sin conexión, manifiesto, service worker activo, sin permiso de notificaciones ni suscripción Push;
  - salir, y Administración que no entra al portal.
- **Sin conexión (Chrome en tiempo real):** 46 archivos guardados; con el servidor apagado, el portal abre Pagos y el detalle de una reserva desde lo guardado, sin errores.
- **Regresión:** panel 55/55 y 57/57, sitio público 74/74 y 76/76 y desplegables 23/23.

## 9. Etapa 3 bis: traslados a eventos y menores (12 y 13/12/2026)

**Por qué:** la actividad principal de WithYou son los traslados grupales desde Mar del Plata a eventos (recitales, fiestas, festivales, deportes, eventos especiales) con su regreso. El turismo sigue, pero en segundo plano. Regla de Leandro: no se elimina, reemplaza ni pierde nada de lo ya hecho; se amplía.

### 9.1 Plan

1. **Dos modalidades** en un mismo modelo de salida (`viajes`): datos, servicios, formulario y ficha del panel, página pública, portal y cuotas. *Listo.*
2. Sitio y portal con los eventos primero: inicio versión 2 (se conserva la 1), catálogo y página de eventos, plantillas «Inicio con eventos» e «Inicio turístico» como datos. *Listo (13/12/2026), sección 9.6.*
3. Menores: edad a la fecha del viaje, representantes, documentación ampliada (8 estados), autorizaciones con alcance, reglas configurables y `responsableId` en las reservas. *Listo (13/12/2026), sección 9.7.*
4. Control de embarque, lista de menores y alertas en el tablero. *Listo (13/12/2026), sección 9.8.*

Recomendaciones aprobadas por Leandro: nombres de eventos genéricos y ficticios (sin logos ni fotos oficiales), agencia en Mar del Plata, los 5 estados de documentación actuales se conservan y se suman los nuevos (en pantalla «Verificada» pasa a «Aprobada»).

### 9.2 Modelo (bloque 1)

- `modalidad`: `evento` o `turismo` (si falta, turismo). No hay colecciones separadas: reservas, cuotas, pagos, documentación y promociones funcionan igual para las dos.
- Campos del evento: `evento {nombre, lugar, hora}`, `puntosEncuentro [{lugar, hora}]`, `regreso {salida, llegada, lugar}`, `entrada` (incluida, no incluida u opcional), `diasLimitePago` y `cronograma [{hora, titulo, descripcion}]`. El regreso puede ser el mismo día de la salida. Alojamiento e itinerario quedan vacíos.
- Al guardar, se descartan los campos de la otra modalidad (nada queda guardado sin verse).
- **Cuotas:** la última vence `diasLimitePago` días antes de la salida (30 si no se indica, como hasta ahora). Si ninguna fecha mensual entra, vence en la fecha límite, o a los 7 días de la reserva, pero nunca después del día anterior a la salida.
- Las categorías llevan `modalidad`; se suman Recitales, Festivales, Fiestas, Deportes y Eventos especiales.

### 9.3 Datos y actualización de instalaciones

- Datos versión 3: 8 salidas a eventos (`V-117` a `V-124`: festival, recital de rock, festival con entrada incluida, partido homenaje, recital pop en La Plata, musical, un clásico ya realizado y un borrador), 70 pasajeros de Mar del Plata y 186 reservas con sus cuotas, pagos y documentación. Juan va al festival de diciembre y María tiene una pre-reserva para el recital de enero.
- El generador arma los eventos al final y con una semilla propia: **los datos turísticos anteriores quedan idénticos** (comprobado registro por registro).
- `meta.agregados[3]` lista los registros nuevos. Una instalación anterior (LocalStorage con versión 2) se actualiza sola al abrir (`db.js`, `migrar`):
  - suma los registros nuevos sin tocar los existentes;
  - si un identificador ya lo usa un registro creado en la demostración, el nuevo recibe otro y se corrigen sus referencias;
  - no agrega lo que apunta a algo eliminado (por ejemplo, la reserva de un pasajero borrado);
  - completa la modalidad de viajes y categorías, y actualiza los datos de contacto de la agencia solo si no se cambiaron.
- `CONFIG.versionDatos` evita descargar los datos iniciales en cada inicio.
- Datos versión 4 (13/12/2026): foto propia del festival (`festival-escenario`, aportada por Leandro, con su crédito). `meta.cambios[4]` la aplica a instalaciones anteriores solo si el viaje conserva la foto vieja (si se cambió en la demostración, se respeta).
- Datos versión 5 (13/12/2026): la misma foto pasa a ser el fondo de la portada del inicio (pedido de Leandro: es el primer impacto de la agencia), con su texto alternativo. `meta.cambios[5]` cambia la sección `inicio-1` (publicada y borrador) solo si conserva la foto anterior.
- Datos versión 6 (13/12/2026): la foto aportada se veía pixelada en pantalla grande. La portada del inicio y la tarjeta «Sitio público» del selector pasan a usar `fiesta-escenario`, una foto aportada por Leandro (escenario de fiesta electrónica de noche: reflectores azules, humo y público con los brazos en alto; 2048 × 768 y 720 px; antes se probó una ilustración generada por código, descartada). El lema pasa a ser «Viajamos Juntos a vos» (portada, `agencia.lema` y título de la pestaña). `meta.cambios[6]` aplica la portada, la frase y el lema solo donde siguen como estaban; para eso, `migrar()` ahora también cambia contenidos que son objetos (la agencia). El viaje `V-117` conserva la foto del festival.
- Datos versión 7 (13/12/2026): el lema pasa a ser «¡Viajemos juntos!» (portada «¡Viajemos / juntos!», `agencia.lema` y título de la pestaña). `meta.cambios[7]` lo aplica también a instalaciones que ya tenían «Viajamos Juntos a vos», y corrige el texto alternativo de la foto; siempre solo donde no se cambió en la demostración.
- Datos versión 8 (13/12/2026): foto propia del «Festival Rock en el Río» (`V-119`, `festival-rock-rio`, aportada por Leandro, 1983 × 793 y 720 px, con su crédito): tarjetas, ficha, calendario, portal y panel la toman del viaje. `meta.cambios[8]` la aplica solo si el viaje conserva la foto anterior (`oeste-ruta`).
- Tarjetas de viajes y eventos (13/12/2026, pedido de Leandro): debajo de horarios o duración, una lista breve de lo que incluye, con la palabra clave destacada y hasta 5 líneas. Sale de «Qué incluye» del viaje (`destacadosViaje()` en `js/components/tarjetaViaje.js`), así que no hay datos nuevos. En los eventos muestra traslado ida y vuelta, coordinador permanente, entrada (incluida, opcional o no incluida), seguro y punto de reencuentro. En los viajes turísticos, transporte, noches y régimen, cantidad de excursiones, coordinador y asistencia al viajero. Los eventos con entrada incluida llevan además la cinta «Con entrada» sobre la foto. Estilos en `css/public.css` (`.tv-incluye`, `.tv-entrada`).

### 9.4 Archivos del bloque 1

- Servicios: `js/services/viajes.js` (modalidades, validación y guardado por modalidad, filtros), `js/services/reservas.js` (fecha límite de pago por salida), `js/services/portal.js`, `js/services/db.js` (actualización de instalaciones).
- Panel: `js/admin/viaje-form.js` (elección de modalidad y campos del evento), `js/admin/viaje.js`, `js/admin/viajes.js` («Viajes y traslados», filtro y dos botones de alta), `js/admin/reserva-form.js`, `js/admin/layout.js`, `css/admin.css`.
- Sitio: `js/public/viaje.js` (punto de encuentro, regreso y horarios), `js/public/calendario.js`, `js/components/tarjetaViaje.js`, `js/components/bloques.js` («Tipo de salida» agrupado: eventos primero), `css/public.css`.
- Portal: `js/portal/inicio.js` («Tu próximo evento»), `js/portal/reserva.js` («Dónde y cuándo subir» y cronograma), `css/portal.css`.
- Comunes: `js/components/format.js` (`esEvento`, `fechasViaje`, `duracionViaje`, `horaSalida`), `js/config.js`.
- Datos: `tools/generar-datos.mjs` y `data/initial-data.json`.

### 9.5 Pruebas del bloque 1

- Sitio público 75/75 (1366 px) y 77/77 (500 y 750 px); panel 61/61 y 63/63, con el alta de un traslado en el día y de un viaje turístico; portal 52/52, con la reserva de un evento; desplegables 23/23.
- Actualización de instalaciones (Node): 24/24 (instalación sin cambios, segunda carga, agencia propia, identificadores ocupados, pasajero eliminado, sin registros repetidos ni referencias rotas).
- Actualización de instalaciones con la versión 5: 35/35 (v2 → v5, v3 → v5 con las fotos viejas y con fotos elegidas en la demostración, también en la portada).
- Con la versión 6: 40/40 (v2, v3 y v5 → v6; portada, frase, lema y crédito; lema y título propios se respetan). Navegador: sitio 75/75 y 77/77, panel 61/61 y 63/63, portal 51/51 y 52/52, desplegables 23/23 (1366 y 500 px).
- Fotos de los eventos: resuelto en el bloque 2 (sección 9.6).

### 9.6 Bloque 2: eventos primero (13/12/2026)

Pedido de Leandro: «continuar con todo lo pendiente… resolvé fotos, textos y el resto libremente; lo que no me guste lo modificamos puntualmente».

- **Inicio versión 2 (publicada):** portada «Traslados a eventos desde Mar del Plata» con el buscador de eventos y destinos, cifras de eventos (eventos programados, puntos de encuentro, pasajeros, precio ida y vuelta desde) y el botón «Ver los próximos eventos»; agenda de los 5 próximos eventos; tipos de evento; «Cómo funciona» (4 pasos y los 3 puntos de encuentro); eventos destacados; menores de edad (texto informativo, el módulo es el bloque 3); viajes turísticos («¿Viajes más largos?»); promociones; testimonios (los de eventos primero); galería; beneficios y contacto.
- **Se conserva todo lo anterior:** la portada turística (versión 1) queda en `versiones` de la página, y las dos portadas quedan como plantillas (`plantillas`: «Inicio con eventos» e «Inicio turístico») para el constructor visual de la etapa 6. Los bloques `destinos` y la grilla general de viajes siguen disponibles.
- **Bloques nuevos:** `agenda` (fecha grande, salida, regreso, entrada, precio y disponibilidad) y `pasos` (pasos numerados y puntos de encuentro). Opciones nuevas: `hero.buscadorEventos`, `hero.cifras: 'eventos'`, `hero.botonEventos`, `viajes.modalidad`, `categorias.modalidad` (cada tipo enlaza a su catálogo) y `testimonios.primero`.
- **Página «Eventos»** (`#/sitio/eventos`, página `eventos` con su portada): el catálogo con la modalidad fija (sin región ni moneda, «eventos encontrados»). El catálogo general suma «Qué buscás» (Todo, Eventos, Turismo) y el parámetro `modalidad`.
- **Menú y pie:** «Eventos» después de Inicio; el pie separa los tipos de evento y de viaje y suma «Próximos eventos».
- **Portal:** «Próximos eventos» (hasta 3 a los que el pasajero no se anotó) y, sin viajes en curso, «Ver eventos» y «Viajes turísticos».
- **Selector:** «¡Viajemos juntos!» y la tarjeta del sitio menciona los eventos.
- **Fotos libres de Wikimedia Commons** (con crédito y licencia en `creditosImagenes`): `estadio-celulares` (V-118, CC BY-SA 4.0, COPhotog), `estadio-noche` (V-120, CC BY 4.0, Krzysztof Popławski), `recital-escenario` (V-121, CC BY 2.0, Shixart1985), `corrientes-obelisco` (V-122, CC BY-SA 4.0, ProtoplasmaKid) y `estadio-tribunas` (V-123, CC BY-SA 4.0, Alepizarro32). El borrador V-124 usa `fiesta-escenario`.
- **Testimonios de eventos** T-07 a T-10 (`modalidad: 'evento'`; «fue a» en lugar de «viajó a»).
- **Datos versión 9:** `meta.cambios[9]` con dos tipos nuevos en `migrar()`: `publicarSi` (publica una versión nueva de una página solo si sigue publicada la indicada; la anterior pasa al historial; suma las plantillas si faltan) y `agregarPagina` (solo si no existe una página con ese identificador). Fotos, créditos, testimonios y el texto de la portada de Viajes se aplican solo donde siguen como estaban.
- **Archivos:** `js/components/bloques.js`, `js/public/catalogo.js`, `js/public/layout.js`, `js/app.js`, `js/services/viajes.js`, `js/services/db.js`, `js/components/format.js`, `js/portal/inicio.js`, `js/selector.js`, `js/config.js`, `css/public.css`, `css/portal.css`, `tools/generar-datos.mjs`, `data/initial-data.json` y 5 fotos nuevas (con su versión de 720 px).
- **Pruebas:** actualización de instalaciones 57/57 (v8 → v9, repetida, portada editada que se respeta con plantillas, página «eventos» propia, fotos elegidas en la demostración); sitio 81/81 (1366 px) y 83/83 (500 px), con agenda, cómo funciona, tipos de evento, menú de 7 enlaces y testimonios; panel 61/61 y 63/63; portal 52/52 y 52/52; desplegables 24/24 y 24/24.

### 9.7 Bloque 3: menores de edad (13/12/2026)

- **Edad al viajar:** se calcula a la fecha de salida de cada viaje (`edadEn`), no a la de hoy. Menor = menos de la mayoría de edad configurada.
- **Representantes** (padre, madre, tutor u otro vínculo): hasta dos por pasajero (`representantes [{nombre, dni, telefono, email, vinculo, pasajeroId}]`), con enlace al pasajero si también está cargado. Un menor puede no tener teléfono ni correo propios si un representante tiene teléfono. La ficha del pasajero muestra «Representantes», «Autorizaciones de viaje» y, en el adulto, «Representa a».
- **Reserva de un menor:** «Viaja con» (`responsableId`: otro pasajero adulto con reserva activa en la misma salida; se propone el representante si viaja) y el panel «Menor de edad» con los requisitos: representante con teléfono, adulto en la salida (por debajo de la edad para viajar sin adulto: **crítico**, no puede viajar), autorización aprobada que cubra la salida (no hace falta si viaja con su representante, salvo que la regla lo pida) y documento aprobado. Botones «Asignar acompañante», «Pedir autorización» y «Representantes».
- **Documentación ampliada a 8 estados:** solicitada, pendiente, recibida, en revisión, observada, aprobada (antes «Verificada»; el valor guardado sigue siendo `verificada`), rechazada y vencida. Observada, rechazada y vencida piden el motivo. Vistas nuevas: «Para revisar» (recibida y en revisión), «Para corregir» y «Autorizaciones de menores». El portal explica cada estado.
- **Autorizaciones con alcance:** para un viaje o para un período (desde/hasta, una sola cubre varias salidas), con quién la firmó. Se pide sola al reservar o confirmar un menor que no viaja con su representante, con fecha límite N días antes de la salida.
- **Reglas configurables** (Configuración → «Reglas para menores», `agencia.reglasMenores`): mayoría de edad (18), viaja sin adulto desde (16), plazo de la autorización (5 días antes), pedir representante, pedir autorización, pedirla aunque viaje con su representante, aceptar autorizaciones por período y pedir el documento aprobado. Se aplican a todas las reservas, también a las existentes.
- **Datos ficticios:** 7 familias (P-0221 a P-0231, R-0423 a R-0434) que cubren todos los casos: con su madre o padre, autorización por período aprobada, sin adulto (crítico), autorización observada, en revisión o solicitada, tía que no es representante, menor pre-reservado sin representantes y menor con una pasajera existente.

### 9.8 Bloque 4: embarque, menores por salida y tablero (13/12/2026)

- **Punto de subida** (`reservas.puntoEncuentro`) en los traslados a eventos: se elige al reservar y se cambia desde la reserva; el menor sube donde sube su acompañante. El portal marca «Tu punto».
- **Control de embarque** (`#/admin/viajes/:id/embarque`, botón en la ficha del viaje y en la reserva): pasajeros por punto de subida (con la hora) o en una sola lista en los viajes turísticos; ida y vuelta por separado (`reservas.embarque {ida, vuelta}` con la hora); cifras (pasajeros, a bordo, faltan, menores); buscar sin acentos y «Solo los que faltan»; menores destacados con su edad, acompañante y requisitos (al marcar un menor con requisitos pendientes aparece un aviso); adultos «a cargo de»; reservas pre-reservadas y saldos. «Imprimir planilla» deja una hoja con casillas y una columna para firmar.
- **Ficha del viaje:** pestaña «Menores» con el estado de cada uno.
- **Tablero:** aviso de menores que no pueden viajar (alta) y de menores con requisitos pendientes (media), el panel «Menores con requisitos pendientes» (salidas de los próximos 180 días) y el indicador de Documentación con «para corregir».
- **Datos versión 10:** familias nuevas en `meta.agregados[10]`; `meta.cambios[10]` con las reglas (solo si faltan) y el punto de subida de las reservas de eventos existentes (solo si no tienen uno). Nuevo en `migrar()`: la condición `faltan` (campos que tienen que estar vacíos: un `si` con `undefined` no sobrevive al JSON) y el remapeo de `representantes[].pasajeroId` cuando un pasajero agregado cambia de identificador.
- **Archivos:** `js/services/menores.js` y `js/admin/embarque.js` (nuevos); `js/services/{documentos,pasajeros,reservas,tablero,portal,db}.js`, `js/components/format.js`, `js/admin/{pasajero-form,pasajero,reserva-form,reserva,acciones,documentacion,configuracion,viaje,tablero}.js`, `js/portal/{documentacion,reserva}.js`, `js/app.js`, `js/config.js` (0.4.0), `sw.js`, `css/admin.css`, `css/portal.css`, `assets/icons/sprite.svg` (6 íconos), `tools/generar-datos.mjs` y `data/initial-data.json`.
- **Pruebas:** actualización de instalaciones 73/73 (v9 → v10, reglas y punto propios que se respetan, choque de identificadores con remapeo del acompañante y del representante); reglas de menores 21/21; sitio 81/81 y 83/83; panel 97/97 (1366 px) y 99/99 (500 px), con 36 casos nuevos de menores, embarque y reglas; portal 53/53 y 53/53; desplegables 24/24 y 24/24.

## 10. Contexto v2: GitHub, salidas de menores y etapas siguientes (13/12/2026)

Documento rector nuevo: `docs/contexto-maestro-v2.md`. Amplía el del 12/12 (que sigue vigente).

### 10.1 Repositorio y publicación

- Repositorio independiente: `https://github.com/planificarmedios/WithYou` (público, rama `main`). Git se inicializó dentro de la carpeta del proyecto; no se tocó ningún archivo de TeAcompañamos (para el repositorio de TeAcompañamos, `WithYou/` sigue siendo una carpeta sin seguimiento).
- Publicación: `.github/workflows/pages.yml` (GitHub Actions) copia `index.html`, `manifest.json`, `sw.js`, `css`, `js`, `data` y `assets` a `_site` y la publica en GitHub Pages con cada push a `main`. URL: https://planificarmedios.github.io/WithYou/
- Excluidos por `.gitignore`: archivos del sistema y de editores, `node_modules`, `_site`, registros, `.env` y claves. Hoy no hay ninguno de esos archivos en la carpeta.
- `.gitattributes`: texto con fin de línea normalizado; imágenes y fuentes como binarios.

### 10.2 Compatibilidad con GitHub Pages

- **Sin cambios necesarios:** todas las rutas son relativas, la navegación usa `#/…`, el service worker y el manifiesto usan `./` (alcance `/WithYou/`).
- **Limitaciones (de la plataforma, no del código):** no hay PHP ni base de datos; cada navegador guarda sus datos (LocalStorage) y no se sincronizan entre dispositivos; las claves de demostración son visibles (es una demostración); no se pueden recibir archivos (la documentación registra solo estados); `planificarmedios.github.io` es el mismo origen para todos los sitios de la cuenta, por eso las claves de almacenamiento llevan el prefijo `withyou:`.

### 10.3 Qué ya está y qué falta (frente al contexto v2)

| Tema | Estado actual | Falta o se amplía |
|---|---|---|
| Sitio público con eventos primero (6.1) | Listo: inicio de eventos, página de eventos, catálogo, ficha, promociones, calendario, nosotros, contacto | Destinos como página propia (hoy, bloque `destinos` y catálogo turístico) |
| Panel (6.2) | Listo: tablero, viajes, pasajeros, reservas, pagos y cuotas, documentación, promociones, consultas, comunicaciones, contenido del sitio, configuración, embarque | — |
| Portal y PWA sin Push (6.3, 6.4) | Listo, con el acceso del responsable a los menores que representa (etapa B) | — |
| Menores dentro de cualquier salida | Listo (bloque 3): edad al viajar, representantes, autorizaciones con alcance, reglas globales, acompañante, embarque | Es la base de la modalidad nueva |
| **Modalidad «Menores»** (7) | Lista (etapa B, sección 11) | Cupos por salida: se usa el cupo general de la salida |
| Requisitos configurables por salida con fuente (7.2, 7.3) | Listo en las salidas para menores | — |
| Estados «No solicitado» y «No corresponde» (7.4) | 10 estados | — |
| Habilitación general y «habilitar» con revisión (7.4, 7.6) | Lista: reserva, inscripción y habilitación por separado | — |
| Personas autorizadas a retirar, contacto de emergencia, información médica restringida (7.1, 7.2) | Listo, por menor | — |
| Edad mínima y máxima, fecha límite y acompañamiento por salida (7.6) | Listo, por salida | — |
| Centro de comunicaciones y motor de reglas (8) | Listo (etapa C, sección 12) | En producción, el motor lo corre el servidor (tarea programada) |
| Constructor visual (9) | Listo (etapa D, sección 13) | Subir imágenes propias: etapa F |
| Estados de viaje (10) | Borrador, publicado, suspendido, finalizado, inscripciones abiertas o cerradas, completo (calculado) | «Cancelado» y «Cupos completos» explícitos; tipos configurables |
| Producción (12) | Arquitectura separada (servicios, datos, interfaz) | Etapa F |

### 10.4 Etapas

- **A. Migración y publicación.** *Lista (13/12/2026).*
- **B. Salidas de menores** *(lista, 13/12/2026; sección 11)***:** modalidad `menores` (tercera modalidad del mismo modelo de salidas); requisitos por salida (nombre, obligatorio, a quién se pide, fuente o fundamento, fecha límite) configurables desde la ficha; datos del menor (personas autorizadas a retirar, contacto de emergencia, información médica con acceso restringido); 10 estados de documento; habilitación (completa, incompleta, pendiente de revisión, no habilitado) con «Habilitar» solo si no hay obligatorios pendientes o rechazados; edad mínima y máxima, cupos, fecha límite y acompañamiento por salida; resumen por salida, alertas y filtros; mensajes al responsable con las variables pedidas; acceso del responsable en el portal. Datos de demostración: República de los Niños y Aquasol con menores y responsables ficticios en todos los escenarios.
- **C. Centro de comunicaciones** *(lista, 13/12/2026; sección 12)***:** motor de reglas separado de la interfaz, tareas con los 7 estados, plantillas con variables, apertura de WhatsApp y confirmación manual, historial por pasajero y por salida, recordatorios de mantenimiento para Natalia y simulación de eventos.
- **D. Contenido y constructor visual** *(lista, 13/12/2026; sección 13)***:** biblioteca de bloques, vista previa, propiedades, arrastrar y soltar, escritorio y móvil, borrador, publicar y restaurar; páginas Inicio, Nosotros, Eventos, Viajes, Promociones y Contacto; datos dinámicos desde sus módulos.
- **E. Salidas:** estados «Cancelado» y «Cupos completos», tipos configurables y paradas intermedias.
- **F. Producción:** PHP, MySQL, autenticación, roles, documentos privados, copias de seguridad, Cron Jobs, hosting y HTTPS.

### 10.5 Decisiones y riesgos

- **Nombres reales de eventos:** el contexto v2 cita Creamfields y la despedida de Messi como ejemplos. Se mantiene la decisión del 12/12/2026: nombres genéricos y ficticios en los datos de demostración (por ejemplo, «Festival electrónico Costa Sur»), sin marcas, logos ni personas reales, porque el sitio es público. Se cambia si Leandro lo decide.
- **Lugares reales en las salidas de menores:** República de los Niños y Aquasol se usan solo como destinos (lugares públicos), sin logos ni fotos oficiales.
- **Requisitos legales:** los requisitos de menores se muestran como configuración de la agencia, con su fuente; el sistema no los presenta como validación jurídica.
- **Cuenta de administración de la demostración:** `planificarmedios@gmail.com` con clave `admin123`, visible en el sitio público (decisión del 12/12). Es una cuenta de demostración, sin seguridad real.

## 11. Etapa B: salidas para menores (13/12/2026)

Tercera modalidad (`menores`) del mismo modelo de salidas. Versión de datos 11, aplicación 0.5.0.

### 11.1 Qué hace

- **Salida para menores:** se crea desde «Nueva salida para menores» (Viajes). Además de la logística de traslado (puntos de encuentro, regreso, cronograma), guarda en `viaje.menores` la edad mínima y máxima (años cumplidos el día de la salida), la fecha límite de la inscripción, cómo viajan los chicos (coordinación de la agencia, con un adulto de la familia inscripto o las dos opciones) y el texto de coordinación.
- **Requisitos por salida** (ficha de la salida → pestaña «Menores»): nombre, obligatorio u opcional, a quién se pide (responsable, agencia o institución), fundamento y fecha límite propia. Una salida nueva nace con cinco básicos (DNI, autorización firmada, ficha médica, obra social y alta en el seguro). Al agregar un requisito se crea su documento en cada inscripción; al quitarlo, sus documentos quedan como «No corresponde» (no se borra el historial). Los requisitos se presentan siempre como configuración de la agencia, con la aclaración de que no son una validación jurídica.
- **10 estados de documento:** no solicitado, solicitado, pendiente, recibido, en revisión, observado, aprobado, rechazado, vencido y no corresponde.
- **Reserva, inscripción y habilitación por separado.** La habilitación se calcula: «No habilitado» (fuera de la edad, o un obligatorio rechazado o vencido), «Incompleta» (faltan obligatorios o datos), «Pendiente de revisión» (hay recibidos sin revisar, o está todo aprobado y falta habilitar) y «Habilitación completa». «Habilitar» solo aparece cuando no queda nada pendiente; se guarda quién y cuándo. Si después algo cambia, la habilitación queda sin efecto y se avisa.
- **Datos de inscripción del menor:** responsable con teléfono, contacto de emergencia, hasta tres personas autorizadas a retirarlo (sin DNI: lo presentan al retirar) y la ficha de salud. La ficha de salud tiene acceso restringido: solo se abre a pedido desde la reserva y nunca aparece en listados, mensajes ni en el portal.
- **Resumen por salida:** cifras por estado de habilitación (que filtran), pendientes por requisito, búsqueda por chico o responsable y filtro por requisito pendiente o datos faltantes.
- **Mensajes al responsable:** cuatro plantillas (pedido de documentación, recordatorio, corrección, habilitado) con las variables `{nombre_menor}`, `{nombre_responsable}`, `{destino}`, `{fecha_salida}`, `{documentacion_pendiente}` y `{fecha_limite}`. Se revisan y editan antes de abrir WhatsApp; abrirlo deja el mensaje «preparado» y solo la confirmación manual lo pasa a «enviado» (colección `comunicaciones`, historial por reserva y por salida). Al confirmar, los requisitos pedidos pasan de «No solicitado» a «Solicitado». Las plantillas se editan en Configuración y se rechazan variables desconocidas.
- **Portal del responsable** (`#/portal/menores`, «Salidas de tus chicos»): el pasajero ve solo a los chicos que lo tienen como representante, con el estado de la habilitación, lo que falta de su parte, el estado de cada requisito (con el motivo si hay que corregir), el envío por WhatsApp a la agencia y un formulario para completar el contacto de emergencia y quiénes pueden retirarlo. Inicio muestra el acceso y un aviso si hay inscripciones incompletas.
- **Sitio público:** filtro «Para chicos» en el catálogo, tarjetas con las edades, ficha con edades, cómo viajan, los pasos (reserva, inscripción, habilitación) y los requisitos de la salida con el aviso legal.
- **Eventos y viajes turísticos:** siguen con el control de menores genérico del bloque 3 (sin cambios).

### 11.2 Datos de demostración

- **V-125 «República de los Niños: día de juegos»** (La Plata, 27/02/2027, 6 a 13 años, coordinación o familiar): 16 inscripciones con todos los estados (habilitada, autorización solicitada, DNI pendiente, ficha médica rechazada, sin datos, recibidos para revisar, con su padre y todo aprobado, fuera de la edad).
- **V-126 «Aquasol: día de parque acuático»** (Mar del Plata, 23/01/2027, 8 a 15 años, coordinación; requisitos extra: apto físico acuático y uso de imagen opcional): 11 inscripciones.
- María González (perfil `maria`) es responsable de Benjamín (V-125) y Sofía (V-126): sirve para ver el portal del responsable.
- Las instalaciones anteriores reciben todo esto al abrir (versión 11), sin tocar lo que ya tenían.

### 11.3 Archivos

- Nuevos: `js/services/inscripciones.js` (reglas), `js/admin/inscripciones.js` (pestaña de la salida, panel de la reserva, mensajes) y `js/portal/menores.js`.
- Modificados: `js/services/{db,viajes,documentos,reservas,menores,portal}.js`, `js/components/{format,tarjetaViaje,bloques}.js`, `js/admin/{viajes,viaje,viaje-form,reserva,reserva-form,embarque,configuracion}.js`, `js/public/{viaje,catalogo,calendario,layout}.js`, `js/portal/{inicio,reserva,layout}.js`, `js/app.js`, `css/{admin,portal,public}.css`, `assets/icons/sprite.svg`, `tools/generar-datos.mjs`, `data/initial-data.json`, `js/config.js` y `sw.js`.

### 11.4 Pruebas

- Servicio de inscripciones (Node): 41/41. Portal del responsable (Node): 16/16. Menores: 22/22. Migración: 94/94 (v2, v3 y v10 a v11, registros propios, remapeo de mensajes, segunda carga).
- Navegador, a 1366 y 500 px: salidas para menores 45/45 (panel, mensajes con confirmación manual, configuración, sitio y portal), más las suites del sitio, el panel, el portal y los desplegables.

## 12. Etapa C: centro de comunicaciones (13/12/2026)

Versión de datos 12, aplicación 0.6.0. Pantalla `#/admin/comunicaciones` («Comunicaciones» en el menú, con la cantidad de tareas abiertas).

### 12.1 Qué hace

- **Motor de reglas** (`js/services/reglas.js`, sin interfaz ni almacenamiento): recibe los datos y la fecha y devuelve las situaciones que corresponden. Diez reglas: cuota por vencer, cuota vencida, saldo pendiente, documentación pendiente, documentación observada, inscripción de menores incompleta, viaje próximo, reserva confirmada, pago recibido y mantenimiento de WithYou. Cada una se activa o desactiva y, si tiene parámetro, se ajustan sus días (pestaña «Reglas»).
- **Sin duplicados:** cada situación tiene una clave `regla|evento|destinatario`; si ya existe una tarea con esa clave (en cualquier estado), no se vuelve a crear. Las tareas abiertas cuya situación dejó de existir (por ejemplo, la cuota se pagó) se cancelan solas, salvo las que ya tienen WhatsApp abierto.
- **Cuándo corre:** al abrir el centro y con «Evaluar reglas». En producción lo hará el servidor una vez por día (tarea programada); la demostración lo aclara en pantalla.
- **Tareas con 7 estados:** generada, pendiente (sin teléfono válido o pospuesta), lista para contactar, WhatsApp abierto, envío confirmado manualmente, no enviada y cancelada. Abrir WhatsApp (wa.me con el número) deja la tarea en «WhatsApp abierto»; **solo la confirmación manual** («Sí, lo envié») la pasa a enviada. «No lo envié» la deja como no enviada y se puede volver a preparar. Cada cambio queda en el historial de la tarea.
- **Destinatario:** el pasajero mayor de edad con teléfono; si es menor, su responsable. El teléfono se corrige solo para ese mensaje desde la tarea.
- **Plantillas con variables** (pestaña «Plantillas»): una por regla y por tipo manual, con `{nombre}`, `{apellido}`, `{destino}`, `{fecha_viaje}`, `{importe}`, `{fecha_vencimiento}`, `{concepto}`, `{documentacion_pendiente}`, `{punto_encuentro}`, `{hora_salida}`, `{nombre_menor}`, `{fecha_limite}`, `{dias}` y `{nombre_agencia}`. Se rechazan variables desconocidas y no se puede abrir WhatsApp con variables sin completar. Los textos no llevan DNI ni datos de salud.
- **Comunicaciones manuales** («Nueva comunicación»): nuevo viaje, nueva salida para menores, promoción, últimos cupos, cambio de horario e información. Se eligen la salida y los destinatarios (con búsqueda y vista previa); se crea **una tarea por persona**, que se revisa y se envía de a una. Si alguien ya tiene una igual abierta, se omite.
- **Simulación:** elegir una fecha (o +3, +5, +7, +10, +15 o +30 días) y ver qué tareas se crearían y cuáles se cancelarían, sin guardar nada.
- **Historial** por pasajero (ficha), por reserva y por salida (pestaña «Comunicaciones», con acceso a una comunicación nueva para esa salida). La vista «Historial» del centro filtra por tipo, prioridad, estado y salida.
- **Mantenimiento de WithYou para Natalia** (pestaña «Mantenimiento de WithYou»): vencimientos de la plataforma (de demostración: $45.000 con vencimiento el 20/12/2026, mensual). El motor genera avisos internos 10 y 5 días antes, el día del vencimiento y si queda impago; «Registrar pago» marca el vencimiento como pagado, cancela sus avisos pendientes, deja el aviso de pago recibido y crea el vencimiento del mes siguiente. Los avisos aparecen arriba del centro y en el tablero. Se pueden cargar otros vencimientos.
- **Mensajes al responsable de la etapa B:** usan la misma colección y los mismos estados («preparado» se lee como «WhatsApp abierto» y «enviado» como «envío confirmado»). La regla de inscripción incompleta no repite un mensaje manual reciente.

### 12.2 Datos de demostración

- Nueve tareas de ejemplo en todos los estados (pago recibido confirmado, cuota vencida con WhatsApp abierto, cuota por vencer lista y pendiente, documentación observada confirmada, últimos cupos de una salida confirmados y no enviados, salida para menores cancelada y el aviso de mantenimiento) y los dos vencimientos de la plataforma (uno pagado y el de $45.000).
- Las instalaciones anteriores reciben todo esto al abrir (versión 12); si ya tenían vencimientos propios, se respetan. Las tareas que choquen con ids propios se agregan con otro id.

### 12.3 Archivos

- Nuevos: `js/services/reglas.js` (motor), `js/services/comunicaciones.js` (tareas, plantillas, vencimientos) y `js/admin/comunicaciones.js` (pantalla, tarea, simulación, comunicación manual, historial reutilizable).
- Modificados: `js/app.js`, `js/admin/{layout,pasajero,reserva,viaje,tablero,consultas}.js`, `js/services/{inscripciones,tablero,notificaciones}.js`, `css/admin.css`, `assets/icons/sprite.svg`, `tools/generar-datos.mjs`, `data/initial-data.json`, `js/config.js` y `sw.js`.

### 12.4 Pruebas

- Node: centro de comunicaciones 75/75 (reglas, claves sin duplicados, cancelación automática, estados, confirmación manual, plantillas, manuales individuales, simulación sin guardar, vencimientos y pago); migración 112/112 (v2, v3, v10 y v11 a v12, vencimientos propios, ids propios, segunda carga); inscripciones 41/41; portal del responsable 16/16; menores 22/22.
- Navegador, a 1366 y 500 px: centro 46/46 (menú, motor al abrir, flujo WhatsApp → confirmación manual, no enviada, simulación, comunicación manual, reglas, plantillas, pago del mantenimiento, historial en pasajero, reserva y salida, sin desborde ni errores); sitio 81/81 y 83/83, panel 97/97 y 99/99, portal 52/52 y 53/53, desplegables 24/24 y menores 45/45.

### 12.5 Límites de la demostración

- Nada se envía solo: no se usa la API de WhatsApp Business ni automatizaciones. En producción, el motor correrá en el servidor (tarea programada) y las tareas estarán en la base de datos compartida; hoy cada navegador tiene las suyas.
- Con los datos de demostración y la fecha real, el motor crea muchas tareas de entrada (hay muchas cuotas vencidas y documentos pendientes); se pueden ajustar o apagar reglas desde «Reglas».

## 13. Etapa D: constructor visual (13/12/2026)

Versión de datos 12 (sin migración), aplicación 0.7.0. Pantalla `#/admin/contenido` («Contenido del sitio» en el menú).

### 13.1 Qué hace

- **Editor de páginas:** Inicio, Nosotros, Promociones, Contacto, Eventos y Viajes. En Eventos y Viajes solo se edita la portada: el catálogo (buscador, filtros y tarjetas) se arma solo con las salidas publicadas.
- **Tres zonas:** estructura (lista de bloques con arrastrar para ordenar, subir y bajar, ocultar, duplicar y eliminar) y biblioteca («Agregar», con búsqueda y grupos); vista previa con el diseño real del sitio; propiedades del bloque elegido. Un clic en la vista previa elige el bloque. Los bloques de la biblioteca se agregan con un clic o arrastrándolos a la estructura o a la vista previa (se marca dónde caen).
- **Biblioteca (25 bloques en 6 grupos):** portadas; viajes y eventos (eventos destacados, próximas salidas, viajes destacados, agenda, destinos, promociones); contenido (texto con formato simple, columnas, video, cifras, pasos); confianza (testimonios, preguntas, galería); contacto (banda de contacto, WhatsApp, botones); diseño (separador y espacio).
- **Propiedades sin código:** textos, áreas, números, casillas y opciones; imágenes elegidas de la biblioteca de imágenes (con búsqueda); íconos de una lista; botones y enlaces solo hacia páginas del sitio, un viaje o evento, o las acciones «Consulta» y «WhatsApp»; listas de elementos (agregar, quitar y ordenar). El texto admite **negrita**, *cursiva*, listas y subtítulos; cualquier HTML se muestra como texto. Los videos aceptan solo YouTube (sin cookies) o Vimeo, y se cargan recién al tocarlos.
- **Datos dinámicos:** los bloques de viajes, eventos, agenda, destinos, promociones y cifras leen sus módulos; el bloque solo guarda cómo filtrarlos y cuántos mostrar. Nada se duplica.
- **Escritorio y móvil** (1280 y 390 px), modo amplio (oculta el menú) y vista previa en otra pestaña (`#/vista-previa/<página>`, también para versiones anteriores con `?version=N`).
- **Borrador, publicación y versiones:** cada cambio se guarda solo como borrador; el sitio muestra siempre lo publicado. «Publicar» muestra un resumen de los cambios y una nota opcional, crea la versión nueva y pasa la anterior al historial (hasta 15). «Versiones» permite ver o restaurar cualquiera como borrador; «Descartar» vuelve a lo publicado. Deshacer y rehacer (también con Ctrl+Z / Ctrl+Y) mientras se está en la pantalla.
- **Plantillas:** Inicio ofrece «Inicio con eventos» e «Inicio turístico» (sección 9); «Usar como borrador» las carga sin publicar.

### 13.2 Seguridad y límites técnicos

- Se guarda solo configuración (JSON) validada contra el esquema de cada bloque: no hay HTML, CSS ni JavaScript libres, no se reescribe `index.html` ni se genera código.
- Enlaces: solo rutas internas `#/sitio/…` o `#/portal/…`; cualquier otro valor se reemplaza por el inicio. Hasta 40 bloques por página; identificadores inválidos o repetidos se corrigen. Las claves desconocidas de bloques anteriores se conservan.
- La vista previa recibe los cambios por `postMessage` del mismo origen y de su ventana contenedora; en ella los enlaces y formularios no navegan ni envían.

### 13.3 Archivos

- Nuevos: `js/components/bloques-esquema.js` (esquemas, biblioteca y validación), `js/admin/contenido.js` (editor) y `js/public/vista-previa.js`.
- Modificados: `js/services/paginas.js` (borrador, publicar, restaurar, plantillas), `js/components/bloques.js` (bloques nuevos: texto, columnas, botones, video, separador, espacio y WhatsApp; modo editor), `js/app.js`, `js/admin/layout.js`, `assets/icons/sprite.svg`, `css/public.css`, `css/admin.css`, `js/config.js` y `sw.js`.

### 13.4 Pruebas

- Navegador, a 1366 y 504 px: editor 63/63 (estructura y vista previa, edición con guardado automático, ocultar, ordenar, deshacer y rehacer, duplicar y eliminar, biblioteca, video y enlaces rechazados, columnas, texto escapado, imágenes, clic y arrastre en la vista previa, vista móvil, validación del servicio, publicar, sitio publicado, versiones, plantillas, descartar, página con catálogo fijo, teclado, sin desborde ni errores); sitio 81/81 y 83/83, panel 97/97 y 99/99, portal 53/53, desplegables 24/24, menores 45/45 y comunicaciones 46/46.
- Node: comunicaciones 75/75, inscripciones 41/41, portal del responsable 16/16, menores 22/22 y migración 112/112.

### 13.5 Límites de la demostración

- Las imágenes se eligen de las que trae la demostración; subir imágenes propias llega con la etapa F (almacenamiento en el servidor).
- Las páginas, borradores y versiones se guardan en el navegador: cada navegador tiene los suyos. En producción estarán en la base de datos compartida.

### 13.6 Ajustes posteriores (14/12/2026)

- Pie de página compacto (mismos enlaces, unos 337 px de alto en escritorio) y botón «Preparar» de Comunicaciones en verde WhatsApp (aplicación 0.7.1 y 0.7.2).
- Portada del inicio con eventos: foto del festival al atardecer aportada por Leandro (`festival-atardecer`, 836 × 537 px). Versión de datos 13: las instalaciones anteriores la reciben solo si su portada conserva la foto anterior (también el borrador); una foto elegida en el editor se respeta. Aplicación 0.7.3.
- La portada pasa a la foto del público de un recital con las manos en alto (`recital-manos`, 678 × 452 px, aportada por Leandro); la del atardecer queda en la biblioteca de imágenes. Versión de datos 14, con la misma regla (solo si la portada conserva la foto anterior). Aplicación 0.7.4.

## 14. RoadMap de la presentación comercial (14/12/2026)

Aplicación 0.8.0, sin cambios en la versión de datos. Guía para presentar WithYou en unos 20 minutos con un único caso: Juan Pérez reserva el «Festival Rock en el Río» (V-119).

### 14.1 Cómo se usa

- Botón **RoadMap** junto a «Ver sitio», en la barra superior del panel. Abre una ventana con 10 etapas: número y título, quién actúa, qué pasa, qué mostrar, el valor para el negocio, la duración y los botones que llevan a las pantallas reales.
- Anterior y Siguiente, los números de etapa para saltar, barra de progreso y cerrar. Al ir a una pantalla la ventana se cierra; la píldora «RoadMap n/10» (abajo a la izquierda, en el sitio, el panel y el portal) la vuelve a abrir en la misma etapa.
- Etapas y minutos: 1 el visitante descubre WithYou (2); 2 Juan quiere reservar (1); 3 Natalia recibe la consulta (2); 4 la ficha del pasajero (1); 5 la reserva (2); 6 documentación (1,5); 7 pagos, cuotas y saldo (2); 8 comunicaciones (1,5); 9 Juan entra a su portal (4); 10 todo integrado (3).
- Para el portal se ingresa como Juan (el ingreso llega con su perfil de demostración elegido) y para volver, como Natalia. No se cambió la seguridad: son los mismos accesos de demostración de siempre.
- «Terminar la presentación» oculta la píldora; «Reiniciar escenario» vuelve el caso al punto de partida.

### 14.2 Escenario

- Se arma la primera vez que se abre el RoadMap, con los mismos servicios del panel: consulta de Juan por el Festival (ya respondida), reserva confirmada con punto de encuentro en Plaza Mitre, seña del 30 % pagada por Mercado Pago y dos cuotas, DNI recibido sin revisar, comprobante de la seña verificado, una tarea de Comunicaciones con el punto de encuentro y los horarios, y tres novedades en el portal.
- Cada registro lleva `escenario: 'presentacion'`: reiniciar borra solo esos (y lo que cuelga de su reserva) y los vuelve a crear; el resto de los datos no cambia. Si Juan ya tiene otra reserva en esa salida, o la salida ya pasó, el RoadMap lo explica y no arma nada.
- Pantallas que aceptan un destino directo (para los botones de la guía): Pagos `?registrar=1&reserva=R-x` (el pago llega con la reserva elegida), Comunicaciones `?tarea=M-x` (abre la tarea) e Ingreso `?usuario=` (elige el perfil de demostración).

### 14.3 Archivos

- Nuevos: `js/services/presentacion.js` (escenario) y `js/components/roadmap.js` (ventana y píldora).
- Modificados: `js/admin/layout.js` (botón), `js/admin/pagos.js`, `js/admin/comunicaciones.js`, `js/admin/ingreso.js`, `js/app.js`, `css/styles.css`, `css/admin.css`, `js/config.js` y `sw.js`.

### 14.4 Pruebas

- Navegador, a 1366 y 504 px: RoadMap 48/48 (botón, ventana, navegación entre etapas, escenario coherente, cada acceso a su pantalla, consulta, ficha, reserva, documentación, registrar pago, tarea, ingreso y portal de Juan, vuelta al panel, reiniciar sin duplicados, terminar, sin desborde ni errores); sitio 81/81 y 83/83, panel 97/97 y 99/99, portal 53/53, comunicaciones 46/46, contenido 63/63, menores 45/45 y desplegables 24/24. Capturas a 1366, 390 y 360 px.
- Node: inscripciones 41/41, portal del responsable 16/16, menores 22/22 y migración 119/119; comunicaciones 74/75 (el caso que falla depende de la fecha y falla igual en la versión anterior).

### 14.5 Límites

- Como toda la demostración, el escenario vive en el navegador: cada navegador tiene el suyo y se arma al abrir el RoadMap.
- Hay una sola sesión a la vez: entrar al portal de Juan cierra la de Natalia (se vuelve con un toque).
- El envío por WhatsApp sigue siendo manual (wa.me) y las consultas se responden fuera del sistema.

## 15. Pie del sitio rediseñado y «volver arriba» (15/12/2026)

Aplicación 0.8.1, sin cambios de datos. Solo el pie del sitio público (`js/public/layout.js` y `css/public.css`).

- **Escritorio (más de 1100 px):** cuatro columnas. Marca con una frase breve («¡Viajemos juntos! Traslados y experiencias para compartir.») y las redes configuradas; Explorá con los 9 destinos de siempre agrupados en 6 líneas (Por Argentina · Internacionales, Promociones · Calendario y Nosotros · Contacto, con su nombre completo para lectores de pantalla) y el Portal del pasajero destacado; Eventos y viajes con las categorías de eventos como etiquetas y las de viajes como enlaces simples; Hablemos con los mismos datos e íconos alineados (los horarios en dos líneas). Alto: 321 px (antes 337), con mucha menos información amontonada.
- **Tablet (761 a 1100 px):** el logo, la frase y las redes en una fila arriba, y las tres secciones en columnas.
- **Celular (hasta 760 px):** Explorá, Eventos y viajes y Hablemos son acordeones cerrados (`details`), alcanzables con el teclado. Alto: 424 px con todo cerrado (antes 799).
- **Franja inferior:** copyright y legajo a la izquierda; créditos de las imágenes y selector de la demostración a la derecha. Deja lugar para la barra de demostración, el botón de WhatsApp y, si está activa, la píldora del RoadMap.
- **Volver arriba:** botón redondo al costado del de WhatsApp; aparece al bajar más de una pantalla y lleva al comienzo de la página (suave, salvo que se pida menos movimiento).
- **Carga de la página:** mientras se arma la primera vista, el contenido ocupa la pantalla y el pie queda oculto; antes el pie aparecía arriba hasta que llegaba la portada.
- Pruebas: pie 29/29 (1366, 1024 y 1920 px) y 30/30 (504 px): contenido completo, columnas, acordeones, los 23 enlaces, créditos, WhatsApp, volver arriba, sin superposición con los elementos flotantes (también con la píldora del RoadMap), carga sin pie arriba, sin desborde ni errores. Regresiones sin cambios: RoadMap 48/48, sitio 81/81 y 83/83, panel 97/97 y 99/99, portal 53/53, comunicaciones 46/46, contenido 63/63, menores 45/45 y desplegables 24/24.
