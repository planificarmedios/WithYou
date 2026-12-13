# CONTEXTO MAESTRO DEL PROYECTO WITHYOU

> Documento rector entregado por Leandro el 12/12/2026. Es la referencia de alcance y criterios del proyecto.
> El análisis del estado del código frente a este documento está en `docs/plan.md`.

## 1. Visión general

**WithYou** es una plataforma de gestión y comunicación para una agencia de viajes pequeña, cuyo objetivo inicial es resolver las necesidades operativas y comerciales de Natalia, quien actualmente administra gran parte de su actividad de manera manual.

El proyecto debe convertirse en una herramienta profesional, moderna, visualmente atractiva y, fundamentalmente, autoadministrable.

No se busca desarrollar solamente un sistema administrativo ni una página web institucional. La propuesta es construir una solución integral que contemple:

1. Un sitio web público y comercial de la agencia.
2. Un panel administrativo privado para Natalia.
3. Un portal privado para pasajeros.
4. Una PWA instalable para pasajeros.
5. Un sistema de notificaciones y comunicaciones mediante WhatsApp.
6. Un administrador de contenidos.
7. Un constructor visual de páginas que permita modificar la presentación del sitio sin conocimientos técnicos.

La solución debe ser suficientemente modular para poder evolucionar y eventualmente adaptarse a otras agencias, pero **el primer objetivo es resolver el caso concreto de Natalia**. No desarrollar por ahora una plataforma SaaS multiempresa ni agregar complejidad innecesaria.

La experiencia debe transmitir profesionalismo, confianza, facilidad de uso y autonomía.

---

## 2. Independencia del proyecto

WithYou debe desarrollarse como un proyecto completamente independiente dentro de:

`teacompanamos/WithYou/`

Condiciones:

- Debe poder descargarse y utilizarse como proyecto independiente.
- No debe depender funcionalmente de TeAcompañamos.
- No debe modificar archivos, configuraciones ni componentes de TeAcompañamos.
- No debe compartir rutas, bases de datos ni configuraciones internas.
- Debe tener su propia estructura, identidad visual y arquitectura.
- Debe poder evolucionar hacia un repositorio y alojamiento propios.

La organización interna debe favorecer la separación entre sitio público, panel administrativo, portal de pasajeros, servicios y componentes compartidos.

---

## 3. Enfoque de desarrollo: demostración y producción

El desarrollo debe contemplar dos etapas diferenciadas.

### Etapa inicial: prototipo funcional y demostrativo

El primer objetivo es construir una demostración convincente que permita mostrarle a Natalia cómo funcionaría la plataforma y evaluar su interés comercial.

Características:

- Frontend funcional.
- Datos ficticios y coherentes.
- Persistencia inicial mediante JSON y LocalStorage.
- Importación y exportación de datos cuando corresponda.
- Navegación real entre las diferentes áreas.
- Formularios operativos.
- Simulación de eventos, vencimientos y notificaciones.
- Paneles con indicadores y datos dinámicos.
- Constructor visual funcional con persistencia de sus configuraciones.
- PWA instalable en la medida en que lo permita esta arquitectura.

No debe confundirse una simulación con una integración real. Por ejemplo, se puede preparar un enlace de WhatsApp con un mensaje, pero no afirmar que el mensaje fue enviado automáticamente.

### Evolución a producción

La arquitectura debe permitir una futura migración a:

- PHP.
- MySQL.
- Almacenamiento de imágenes y documentos en el servidor.
- Autenticación y control de acceso.
- Datos centralizados.
- Tareas programadas mediante Cron Jobs.
- Copias de seguridad.
- Publicación real de contenidos.
- Acceso simultáneo desde diferentes dispositivos.

Para producción, LocalStorage no debe ser el repositorio central de información: la persistencia debe quedar en una base de datos centralizada.

La elección de tecnologías debe priorizar sencillez de mantenimiento, costos razonables y compatibilidad con hosting compartido.

No implementar anticipadamente toda la infraestructura de producción si la etapa actual es una demostración. Sí mantener una estructura que facilite esa evolución.

---

## 4. Estructura funcional de WithYou

La plataforma debe organizarse en tres grandes experiencias de usuario.

### A. Sitio público de la agencia

Es la cara comercial de la agencia y el primer contacto con potenciales pasajeros.

Debe incluir:

- Página de inicio.
- Presentación de la agencia.
- Viajes disponibles.
- Promociones.
- Destinos destacados.
- Galerías de imágenes.
- Información de contacto.
- Acceso a WhatsApp.
- Acceso al portal de pasajeros.

El sitio debe tener una identidad visual profesional, moderna y atractiva.

Los viajes y promociones deben alimentarse desde sus respectivos módulos administrativos. No deben cargarse manualmente dos veces.

Por ejemplo, si Natalia modifica el precio de un viaje en el panel, ese cambio debe reflejarse en el sitio público sin necesidad de editar nuevamente la página.

### B. Panel administrativo de Natalia

Es el centro de operaciones de la agencia.

Debe permitir administrar de forma sencilla y autónoma toda la actividad cotidiana.

Natalia no debe necesitar conocimientos de programación, HTML, CSS, JavaScript ni bases de datos.

El panel debe contemplar, como mínimo, las siguientes áreas:

#### Dashboard

Vista general de la actividad de la agencia:

- Viajes publicados.
- Próximas salidas.
- Reservas.
- Pasajeros.
- Pagos pendientes.
- Cuotas próximas a vencer.
- Documentación pendiente.
- Comunicaciones por realizar.
- Promociones activas.
- Alertas y tareas importantes.

Los indicadores deben permitir identificar rápidamente qué requiere atención.

#### Gestión de viajes

Natalia debe poder:

- Crear nuevos viajes.
- Editar viajes existentes.
- Publicar y despublicar viajes.
- Suspender o cerrar inscripciones.
- Definir destino y descripción.
- Cargar imágenes.
- Establecer fechas de salida y regreso.
- Definir duración.
- Establecer precios.
- Definir cantidad de cupos.
- Consultar ocupación.
- Consultar pasajeros inscriptos.
- Administrar condiciones y observaciones.

Los viajes deben tener estados claramente identificables, por ejemplo: borrador, publicado, completo, suspendido y finalizado.

#### Gestión de pasajeros y clientes

Debe existir una base centralizada de pasajeros y clientes.

Datos posibles:

- Nombre y apellido.
- DNI.
- Teléfono.
- Correo electrónico.
- Fecha de nacimiento.
- Domicilio.
- Datos de contacto alternativo.
- Observaciones.
- Documentación asociada.
- Historial de viajes.
- Reservas.
- Pagos.
- Estado del pasajero.

La información debe poder consultarse y actualizarse desde el panel.

El sistema debe evitar duplicaciones innecesarias de personas.

#### Reservas e inscripciones

Permitir:

- Registrar reservas.
- Asociar pasajeros a viajes.
- Consultar disponibilidad.
- Controlar cupos.
- Registrar estados de reserva.
- Consultar importes.
- Consultar saldos pendientes.
- Identificar reservas confirmadas, pendientes o canceladas.

#### Pagos y cuotas

Permitir:

- Registrar pagos.
- Asociar pagos a reservas o pasajeros.
- Definir planes de cuotas.
- Establecer vencimientos.
- Consultar pagos realizados.
- Identificar cuotas próximas a vencer.
- Identificar cuotas vencidas.
- Consultar saldos pendientes.
- Registrar observaciones.

El sistema debe permitir distinguir claramente entre una obligación pendiente y un pago efectivamente recibido.

#### Documentación

Permitir administrar documentación requerida para cada viaje o pasajero.

Por ejemplo:

- Documentación solicitada.
- Documentación recibida.
- Documentación pendiente.
- Documentación observada.
- Fecha límite de presentación.

La plataforma debe poder generar avisos cuando se acerque una fecha límite o exista documentación vencida.

#### Promociones

Natalia debe poder crear y administrar promociones sin intervención técnica.

Cada promoción puede incluir:

- Título.
- Descripción.
- Imagen.
- Viaje relacionado, si corresponde.
- Descuento.
- Fecha de inicio.
- Fecha de finalización.
- Condiciones.
- Estado.
- Texto comercial.

Las promociones activas deben reflejarse en el sitio público y alimentar el sistema de comunicaciones.

#### Configuración general

Permitir administrar:

- Nombre de la agencia.
- Logo.
- Información de contacto.
- Teléfonos.
- WhatsApp.
- Redes sociales.
- Datos comerciales.
- Imágenes institucionales.
- Información que se muestra en el sitio público.

---

## 5. Portal privado de pasajeros

Cada pasajero debe poder acceder a un espacio privado para consultar información relacionada con sus viajes.

El portal debe estar pensado principalmente para dispositivos móviles.

Funcionalidades:

- Inicio de sesión.
- Datos personales.
- Próximos viajes.
- Historial de viajes.
- Detalle de reservas.
- Estado de inscripción.
- Información de pagos.
- Cuotas pendientes.
- Vencimientos.
- Saldo.
- Documentación requerida.
- Estado de documentación.
- Novedades y comunicaciones de la agencia.

La información visible debe corresponder al pasajero autenticado. Nunca debe permitirse que un pasajero consulte información privada de otro.

El portal debe ser sencillo, claro y accesible para personas con diferentes niveles de experiencia tecnológica.

### PWA instalable

El portal debe poder instalarse como aplicación web progresiva.

Contemplar:

- Manifest.
- Iconos.
- Diseño responsive.
- Service Worker.
- Caché de recursos estáticos.
- Experiencia de instalación desde el navegador.

**Decisión importante: no implementar notificaciones Push en esta etapa.**

No incorporar:

- Push API.
- VAPID.
- Firebase Cloud Messaging.
- Suscripciones Push.
- Solicitudes de permisos de notificaciones del navegador.
- Servicios externos de notificaciones Push.

El canal principal de comunicación entre la agencia y sus pasajeros será WhatsApp.

El portal podrá mostrar novedades y comunicaciones cuando el pasajero ingrese a su cuenta, sin depender de notificaciones Push.

---

## 6. Sistema de notificaciones y comunicaciones

Este módulo debe ser una parte central de WithYou.

Su objetivo es ayudar a Natalia a identificar cuándo debe comunicarse con un pasajero, preparar el mensaje correspondiente y facilitar el contacto.

No se trata solamente de mostrar alertas en pantalla. El sistema debe generar tareas de comunicación a partir de eventos y reglas.

### 6.1. Tipos de comunicaciones

Deben existir tres categorías.

#### A. Comunicaciones manuales

Son comunicaciones que Natalia decide generar.

Ejemplos:

- Nuevo viaje.
- Nueva promoción.
- Descuento especial.
- Últimos cupos.
- Cambio de horarios.
- Información general.
- Novedades de la agencia.
- Información sobre un destino.

Natalia debe poder seleccionar destinatarios, preparar el mensaje y contactar a los pasajeros.

#### B. Comunicaciones automáticas de la agencia

Son generadas por reglas del sistema ante determinados eventos.

Ejemplos:

- Documentación pendiente.
- Fecha límite de documentación próxima.
- Documentación vencida.
- Cuota próxima a vencer.
- Cuota vencida.
- Saldo pendiente.
- Próxima salida de un viaje.
- Cierre de inscripciones.
- Confirmación de reserva.
- Confirmación de pago.

El sistema debe detectar estas situaciones y generar tareas de comunicación para Natalia.

#### C. Comunicaciones administrativas de WithYou

Son comunicaciones dirigidas a Natalia como responsable de la agencia y usuaria de la plataforma.

Ejemplo principal: mantenimiento mensual del sistema WithYou.

El sistema debe permitir configurar:

- Importe mensual.
- Fecha de vencimiento.
- Días de anticipación para los avisos.
- Estado del pago.
- Fecha de pago.
- Observaciones.

Para la demostración se utilizará el siguiente escenario ficticio:

- Importe: $45.000.
- Vencimiento: 20/12/2026.
- Primer aviso: 10 días antes.
- Segundo aviso: 5 días antes.
- Aviso el día del vencimiento.
- Aviso de deuda vencida si no se registra el pago.

Cuando se registre el pago, deben cancelarse los avisos pendientes correspondientes a esa obligación.

Este mecanismo debe poder reutilizarse para otros vencimientos administrativos.

### 6.2. Centro de comunicaciones

El panel administrativo debe tener un área específica para gestionar las comunicaciones.

Debe mostrar:

- Tipo de comunicación.
- Destinatario.
- Teléfono.
- Motivo.
- Viaje relacionado, si corresponde.
- Fecha de generación.
- Fecha límite.
- Prioridad.
- Mensaje preparado.
- Estado.
- Acción para abrir WhatsApp.

Estados sugeridos:

1. Generada.
2. Pendiente.
3. Lista para contactar.
4. WhatsApp abierto.
5. Envío confirmado manualmente.
6. No enviada.
7. Cancelada.

Es importante distinguir entre abrir WhatsApp y enviar un mensaje.

El sistema **no debe marcar automáticamente una comunicación como enviada cuando se abre WhatsApp**.

Natalia debe confirmar manualmente si realizó el envío.

### 6.3. Integración con WhatsApp

WhatsApp será el canal principal de contacto.

El funcionamiento esperado es:

1. WithYou detecta un evento o Natalia genera una comunicación manual.
2. El sistema identifica al destinatario.
3. Recupera el número telefónico registrado.
4. Construye un mensaje personalizado.
5. Muestra la tarea en el centro de comunicaciones.
6. Natalia presiona el ícono de WhatsApp.
7. Se abre WhatsApp Web o la aplicación móvil, según el dispositivo.
8. El mensaje aparece preparado para ser revisado.
9. Natalia confirma y realiza el envío desde WhatsApp.
10. Regresa a WithYou y confirma manualmente el estado de la comunicación.

Utilizar enlaces del tipo:

`https://wa.me/NUMERO?text=TEXTO_CODIFICADO`

El número debe estar normalizado, con código de país y área, sin espacios, guiones ni signos.

Para Argentina debe contemplarse el formato internacional adecuado para WhatsApp, incluyendo el prefijo correspondiente cuando aplique.

**Limitaciones importantes:**

- Abrir WhatsApp no significa que el mensaje se haya enviado.
- WithYou no puede confirmar automáticamente la entrega ni la lectura.
- El envío debe ser realizado por Natalia.
- No implementar envíos masivos automáticos.
- No incorporar WhatsApp Business API en esta etapa.
- No utilizar automatizaciones no oficiales de WhatsApp.

Para comunicaciones dirigidas a varios pasajeros, el sistema debe preparar mensajes individualizados, uno por destinatario.

### 6.4. Plantillas de mensajes

El sistema debe permitir utilizar plantillas reutilizables con variables.

Ejemplos:

- `{nombre}`
- `{apellido}`
- `{destino}`
- `{fecha_viaje}`
- `{importe}`
- `{fecha_vencimiento}`
- `{nombre_agencia}`

Ejemplo:

"Hola {nombre}, te recordamos que tenés pendiente la cuota de {importe} correspondiente a tu viaje a {destino}, con vencimiento el {fecha_vencimiento}. Cualquier consulta estamos a disposición."

Los mensajes deben poder personalizarse antes de abrir WhatsApp.

### 6.5. Motor de eventos y reglas

Separar la lógica de detección de eventos de la interfaz visual.

El motor debe evaluar reglas y generar tareas de comunicación.

Ejemplos:

- Si una cuota vence dentro de cinco días, generar una comunicación.
- Si una documentación está próxima a vencer, generar un aviso.
- Si un viaje sale dentro de tres días, generar un recordatorio.
- Si una promoción está activa, permitir generar una comunicación comercial.
- Si el mantenimiento de WithYou está próximo a vencer, generar un aviso para Natalia.

Debe evitarse generar comunicaciones duplicadas por el mismo evento, regla y destinatario.

Las reglas deben poder activarse, desactivarse y configurarse.

En producción, las reglas que dependan del paso del tiempo deben ejecutarse mediante tareas programadas del servidor, por ejemplo Cron Jobs de PHP. No deben depender de que Natalia tenga abierta la aplicación.

En la demo, se puede simular la ejecución del motor para mostrar el comportamiento.

### 6.6. Datos de demostración

Utilizar escenarios ficticios para demostrar el funcionamiento:

1. Nuevo viaje a Cataratas del Iguazú: salida 15/03/2027, duración 5 días, precio $450.000, 12 cupos.
2. María González: documentación pendiente para Cataratas, límite 20/02/2027.
3. Juan Pérez: cuota de $85.000 para Bariloche, vencimiento 20/12/2026.
4. Mantenimiento de WithYou para Natalia: $45.000, vence 20/12/2026.
5. Viaje a Mar del Plata: salida 18/12/2026, recordatorio tres días antes.
6. Promoción Mendoza: 15% de descuento hasta 31/01/2027.

Todos los datos deben ser ficticios. No utilizar documentos, teléfonos ni información personal real.

---

## 7. Administración autónoma del sitio público

Este requisito es fundamental para la viabilidad comercial del proyecto.

Natalia no puede depender del desarrollador para realizar las actualizaciones habituales de su página.

Tampoco se debe plantear como requisito que contrate un servicio mensual de administración de contenidos para poder mantener actualizado el sitio.

La plataforma debe permitir que Natalia gestione desde su panel:

- Viajes publicados.
- Promociones.
- Imágenes.
- Textos.
- Destinos destacados.
- Galerías.
- Información institucional.
- Datos de contacto.
- Novedades.
- Contenidos de las diferentes páginas.

Los cambios realizados desde el panel deben reflejarse en el sitio público.

Debe existir una separación clara entre:

**Administración de contenidos:** responsabilidad de Natalia.

**Mantenimiento técnico:** actualizaciones, correcciones, mejoras y tareas de infraestructura que podrá realizar el desarrollador cuando sea necesario.

El modelo comercial debe contemplar un desarrollo e implementación inicial, con posibles trabajos técnicos extraordinarios o mejoras futuras por separado. Los costos recurrentes de hosting, dominio y otros servicios deben quedar claramente identificados.

La autonomía cotidiana de Natalia no debe depender de contratar al desarrollador.

---

## 8. Constructor visual de páginas

### 8.1. Objetivo

WithYou debe incorporar un constructor visual de páginas inspirado en WordPress y Elementor, pero simplificado y adaptado a las necesidades de una agencia de viajes.

Natalia debe poder modificar la composición visual y los contenidos del sitio sin conocimientos técnicos.

No se pretende desarrollar un constructor universal comparable con Elementor completo.

Se busca un constructor específico, limitado y controlado, que ofrezca libertad suficiente para personalizar la presentación del sitio sin permitir que se rompa su estructura o diseño.

**El constructor visual es un módulo central de WithYou, no un agregado secundario.**

### 8.2. Interfaz del constructor

La interfaz debe tener tres áreas principales:

#### Panel izquierdo: biblioteca de bloques

Contiene los componentes disponibles para incorporar a una página.

#### Área central: vista previa

Muestra la página y permite visualizar los cambios en tiempo real.

Debe permitir seleccionar bloques y arrastrarlos para modificar su orden.

#### Panel derecho: propiedades

Muestra las opciones del bloque seleccionado.

Por ejemplo:

- Título.
- Subtítulo.
- Texto.
- Imagen.
- Botón.
- Enlace.
- Alineación.
- Fondo.
- Espaciado.
- Opciones visuales predefinidas.

### 8.3. Funcionalidades

Natalia debe poder:

- Agregar bloques.
- Eliminar bloques.
- Ocultar bloques.
- Reordenar bloques mediante arrastrar y soltar.
- Editar textos.
- Reemplazar imágenes.
- Cargar imágenes desde computadora o celular.
- Modificar botones y enlaces.
- Cambiar fondos entre opciones predefinidas.
- Seleccionar variantes de diseño.
- Visualizar la página en escritorio.
- Visualizar la página en celular.
- Guardar cambios como borrador.
- Previsualizar antes de publicar.
- Publicar los cambios.

Es conveniente contemplar un historial de versiones y la posibilidad de restaurar una publicación anterior.

### 8.4. Biblioteca de bloques

Incluir inicialmente componentes como:

- Hero o portada principal.
- Título y subtítulo.
- Texto enriquecido.
- Imagen destacada.
- Galería de imágenes.
- Destinos destacados.
- Viajes disponibles.
- Promociones activas.
- Testimonios.
- Botones de contacto.
- Acceso a WhatsApp.
- Columnas.
- Separadores.
- Fondos.
- Videos.
- Espaciadores.

Cada bloque debe tener propiedades y variantes visuales controladas.

### 8.5. Páginas administrables

Inicialmente deben contemplarse:

- Inicio.
- Nosotros.
- Viajes.
- Promociones.
- Contacto.

Las páginas de viajes y promociones deben poder utilizar componentes dinámicos alimentados desde los módulos correspondientes.

Por ejemplo, el bloque "Próximos viajes" debe mostrar automáticamente los viajes publicados y disponibles.

Natalia no debe tener que volver a editar la página para incorporar un nuevo viaje.

### 8.6. Límites del constructor

No permitir edición libre de:

- HTML.
- CSS.
- JavaScript.
- Código fuente.
- Estructura técnica.
- Tipografías arbitrarias.
- Configuraciones internas.

La libertad de edición debe estar limitada a las opciones que el sistema ofrece.

El objetivo es que Natalia pueda personalizar sin posibilidad de romper el diseño, la navegación o la funcionalidad.

### 8.7. Arquitectura del constructor

No modificar físicamente archivos HTML ni permitir que Natalia edite código.

La configuración de cada página debe almacenarse como estructura de datos.

Ejemplo conceptual:

```json
{
  "page": "home",
  "sections": [
    {
      "type": "hero",
      "title": "Viajá, descubrí, disfrutá",
      "subtitle": "Experiencias para recordar",
      "image": "uploads/portada.jpg"
    },
    {
      "type": "featured_trips",
      "title": "Próximos viajes",
      "source": "published_trips"
    },
    {
      "type": "promotions",
      "source": "active_promotions"
    }
  ]
}
```

El renderizador debe interpretar esta configuración y construir la página utilizando componentes y plantillas controladas.

En la demo se puede guardar la configuración mediante LocalStorage o JSON.

En producción, debe almacenarse en MySQL y las imágenes en el almacenamiento de archivos del servidor.

Debe contemplarse la separación entre borradores y contenido publicado.

---

## 9. Relación entre los módulos

Es importante que los módulos no funcionen como secciones aisladas.

Deben compartir información de manera coherente.

Ejemplos:

- Un viaje creado por Natalia aparece en el sitio público cuando se publica.
- Un pasajero que reserva un viaje queda asociado a ese viaje.
- Una reserva puede generar obligaciones de pago.
- Una cuota próxima a vencer puede generar una tarea de comunicación.
- Una documentación pendiente puede generar un aviso.
- Una promoción publicada puede aparecer en la página de inicio.
- Una comunicación puede abrir WhatsApp con el mensaje personalizado.
- El pasajero puede consultar sus reservas y pagos desde su portal.
- Una modificación de contenido en el constructor visual se refleja en el sitio público.
- Un cambio de precio en el módulo de viajes no requiere modificar manualmente el constructor.

La plataforma debe trabajar con una única fuente de información para cada entidad.

Evitar duplicar datos y lógica en distintos módulos.

---

## 10. Diseño y experiencia de usuario

La identidad visual debe ser moderna, profesional y comercial.

El sitio público debe transmitir confianza y despertar interés por los destinos y experiencias.

El panel administrativo debe priorizar claridad, facilidad de uso y rapidez para las tareas habituales.

El portal del pasajero debe ser especialmente cómodo en celulares.

Criterios generales:

- Diseño responsive.
- Jerarquía visual clara.
- Navegación intuitiva.
- Formularios simples.
- Indicadores comprensibles.
- Estados visuales bien diferenciados.
- Iconografía coherente.
- Buen uso de imágenes.
- Espaciado consistente.
- Componentes reutilizables.
- Accesibilidad razonable.
- Evitar interfaces recargadas.

No utilizar un diseño genérico de dashboard que parezca una plantilla administrativa sin identidad.

El sitio público debe tener una presentación comercial atractiva, mientras que el panel debe ser práctico y funcional.

---

## 11. Seguridad y privacidad

Aunque la primera etapa utilice datos ficticios, la arquitectura debe considerar desde el comienzo que se administrará información personal.

Para producción será necesario:

- Autenticación.
- Contraseñas almacenadas de forma segura.
- Roles y permisos.
- Separación entre administración y pasajeros.
- Validación de datos.
- Protección de formularios.
- Control de acceso a documentos.
- Protección de sesiones.
- Consultas parametrizadas.
- Copias de seguridad.
- Registro de operaciones importantes.

Natalia tendrá permisos administrativos.

Los pasajeros solo podrán consultar su propia información.

No exponer información privada en el sitio público.

---

## 12. Criterios técnicos y de implementación

- Mantener los módulos desacoplados.
- Evitar lógica de negocio dentro de componentes visuales.
- Separar datos, servicios, reglas y presentación.
- Reutilizar componentes cuando tenga sentido.
- Mantener una nomenclatura consistente.
- Evitar dependencias innecesarias.
- No incorporar servicios pagos sin necesidad justificada.
- Priorizar soluciones simples y mantenibles.
- Documentar las decisiones arquitectónicas relevantes.
- No reemplazar funcionalidades existentes sin evaluar su impacto.
- No realizar refactorizaciones generales que no sean necesarias para el objetivo de la etapa.

En particular:

- El constructor visual debe separar configuración de página y renderizado.
- El motor de notificaciones debe estar separado de la interfaz.
- Los módulos de viajes, pasajeros, reservas y pagos deben compartir entidades coherentes.
- El portal debe respetar permisos y datos del pasajero autenticado.
- La PWA no debe incorporar Push.
- WhatsApp debe funcionar mediante enlaces y confirmación manual.

---

## 13. Etapas sugeridas de desarrollo

La implementación debe realizarse progresivamente.

No intentar desarrollar todo simultáneamente.

### Etapa 1. Identidad y sitio público

- Diseño general.
- Navegación.
- Inicio.
- Presentación de la agencia.
- Viajes.
- Promociones.
- Contacto.
- Diseño responsive.

### Etapa 2. Panel administrativo

- Dashboard.
- Gestión de pasajeros.
- Gestión de viajes.
- Gestión de reservas.
- Gestión de pagos.
- Gestión de documentación.
- Gestión de promociones.

### Etapa 3. Portal de pasajeros

- Acceso.
- Datos personales.
- Viajes.
- Reservas.
- Pagos.
- Documentación.
- Novedades.
- PWA instalable.

### Etapa 4. Comunicaciones y WhatsApp

- Centro de comunicaciones.
- Mensajes manuales.
- Plantillas.
- Variables.
- Motor de reglas.
- Tareas automáticas.
- Enlaces a WhatsApp.
- Confirmación manual.
- Escenarios de demostración.

### Etapa 5. Administración de contenidos

- Gestión de imágenes.
- Contenidos institucionales.
- Información de contacto.
- Administración de elementos del sitio público.

### Etapa 6. Constructor visual

- Biblioteca de bloques.
- Editor de página de inicio.
- Edición de textos e imágenes.
- Ordenamiento de bloques.
- Vista previa.
- Vista escritorio y móvil.
- Guardar borrador.
- Publicar.
- Extensión a otras páginas.
- Historial de versiones.

Se recomienda comenzar con un constructor visual funcional para la página de inicio y luego extenderlo al resto del sitio.

### Etapa 7. Preparación para producción

- Backend PHP.
- Base de datos MySQL.
- Autenticación.
- Persistencia centralizada.
- Gestión de archivos.
- Cron Jobs.
- Seguridad.
- Copias de seguridad.
- Despliegue en hosting.

Estas etapas son una orientación de trabajo, no una obligación de implementar cada módulo antes de poder mostrar una demo. Se debe priorizar una experiencia demostrativa coherente y funcional.

---

## 14. Criterios para trabajar con Claude

Antes de modificar o crear funcionalidades:

1. Revisar la estructura actual del proyecto.
2. Identificar qué está implementado.
3. Comprender cómo se relacionan los módulos.
4. Evitar duplicar funcionalidades existentes.
5. Respetar la independencia de WithYou.
6. No modificar TeAcompañamos.
7. Informar qué archivos se van a crear o modificar.
8. Implementar cambios de manera incremental.
9. Verificar que las funcionalidades existentes continúen operativas.
10. Explicar cualquier decisión técnica que afecte la arquitectura.

No asumir que todas las funcionalidades deben implementarse de inmediato.

Si una decisión puede afectar significativamente la arquitectura, detenerse y explicar las alternativas antes de avanzar.

No introducir tecnologías o servicios externos simplemente porque sean habituales en otros proyectos.

Priorizar la solución más sencilla que permita cumplir el objetivo.

---

## 15. Objetivo final del producto

WithYou debe permitir que Natalia administre su agencia de manera autónoma desde una única plataforma.

Debe poder:

- Administrar sus pasajeros.
- Crear y publicar viajes.
- Gestionar reservas.
- Controlar pagos y cuotas.
- Administrar documentación.
- Crear promociones.
- Comunicarse con pasajeros mediante WhatsApp.
- Consultar tareas y alertas.
- Actualizar los contenidos de su sitio.
- Cambiar imágenes y textos.
- Modificar la composición de las páginas mediante un constructor visual.
- Revisar cómo se verá el sitio antes de publicar.
- Mantener actualizado el portal de pasajeros.

El pasajero, por su parte, debe poder ingresar a su espacio privado, consultar sus viajes, reservas, pagos, documentación y novedades.

El sitio público debe mantenerse actualizado a partir de la información administrada desde el panel.

La idea central es que WithYou sea una **plataforma integral, autogestionable y práctica para una agencia de viajes**, que reduzca el trabajo manual de Natalia, mejore la comunicación con sus pasajeros y le permita mantener una presencia digital profesional sin depender permanentemente de un desarrollador.

La solución debe ser atractiva para mostrar y suficientemente sólida para evolucionar hacia un producto real.
