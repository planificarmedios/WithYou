# WITHYOU — CONTEXTO GENERAL, MIGRACIÓN A GITHUB Y DESARROLLO DEL PROYECTO (v2)

> Documento rector entregado por Leandro el 13/12/2026. Amplía `docs/contexto-maestro.md` (12/12/2026), que sigue vigente en lo que este no cambia.
> El análisis del código frente a este documento y las etapas están en `docs/plan.md`, sección 10.

## 1. Objetivo general

El proyecto estaba en `teacompanamos/WithYou/` y pasa a un repositorio independiente: `https://github.com/planificarmedios/WithYou.git`. GitHub es desde ahora el repositorio central y la fuente de referencia.

Objetivo: una plataforma profesional, funcional, visualmente atractiva y autoadministrable para Natalia, propietaria de una agencia de traslados y viajes.

**No se reconstruye ni se empieza de cero:** se conserva íntegramente el trabajo existente y se agregan las funcionalidades y mejoras descritas.

## 2. Identidad y actividad comercial

WithYou es principalmente una agencia de traslados para eventos, espectáculos, fiestas y experiencias especiales: viajes grupales, especialmente entre Mar del Plata y Buenos Aires, para recitales y festivales, eventos deportivos, despedidas y acontecimientos especiales, fiestas y eventos de interés general (el documento cita como ejemplos Creamfields y la despedida de Messi de la Selección).

También ofrece turismo tradicional, excursiones, escapadas y viajes a distintos destinos.

- **Prioridad comercial:** destacar los traslados a eventos y espectáculos, sin eliminar ni perjudicar nada de lo turístico ya desarrollado.
- Identidad de agencia moderna, dinámica y especializada en experiencias, eventos y traslados grupales. No convertirla en una agencia de turismo tradicional.

## 3. Migración a GitHub

- Estructura independiente: no comparte archivos, configuración ni componentes con TeAcompañamos. Rama principal `main`.
- **Antes de migrar:** inspeccionar la estructura; identificar tecnologías, dependencias y configuraciones; revisar repositorios Git previos; identificar credenciales y datos sensibles; preparar un `.gitignore`; no eliminar ni sobrescribir archivos del proyecto original.
- **Primera publicación:** inicializar Git, configurar el remoto, revisar los archivos, `git add`, commit inicial descriptivo, `git push origin main` y verificar.
- Nunca `force push` ni sobrescribir cambios remotos sin autorización.

## 4. GitHub Pages y publicación automática

- URL pública sin XAMPP, con GitHub Pages mediante GitHub Actions, actualizada automáticamente con cada cambio en `main`.
- Verificar rutas y navegación, imágenes y recursos, adaptación a la URL del repositorio, escritorio, tablet y celular, y la ejecución del proceso de publicación.
- Es el entorno de demostración para presentar el producto a Natalia: información ficticia y persistencia local.
- GitHub Pages no ejecuta PHP ni tiene MySQL: no simular que las operaciones locales equivalen a una base centralizada. Conservar la arquitectura preparada para PHP/MySQL.

## 5. Flujo permanente con Git

- **Antes de cada tarea:** `git status`, rama actual, modificaciones pendientes; no descartar cambios ajenos.
- **Al terminar cada funcionalidad:** `git status` y `git diff`; sin credenciales ni datos sensibles; pruebas; `git add`; commit descriptivo; `git push origin main`; verificar el resultado y la publicación automática.
- Commits coherentes (ejemplos: `feat: add minors trip management`, `feat: add WhatsApp notification center`, `fix: improve responsive navigation`).
- No dejar funcionalidades terminadas sin registrar. Si el push o la publicación fallan, informarlo expresamente.

## 6. Estructura funcional

Cuatro áreas con la misma lógica de negocio (en producción, sobre una base centralizada):

1. **Sitio público:** inicio, traslados a eventos, próximos eventos y salidas, viajes y excursiones, destinos, promociones, nosotros, contacto y acceso al portal. Los eventos con prioridad visual; se conserva lo turístico.
2. **Panel de Natalia:** pasajeros, viajes y salidas, eventos, destinos, reservas, pagos, cuotas, saldos, documentación, promociones, comunicaciones, notificaciones, contenido del sitio y configuración. Natalia opera sin depender del desarrollador.
3. **Portal de pasajeros:** próximas salidas, reservas, información del viaje, horarios y puntos de encuentro, pagos, documentación requerida y pendiente, comunicaciones y novedades. Responsive.
4. **PWA sin Push:** manifest, íconos, service worker, diseño responsive y caché de recursos. Sin Push API, VAPID, Firebase ni permisos de notificaciones. El canal principal es WhatsApp.

## 7. Nueva categoría de salidas: MENORES

Excursiones, paseos y salidas grupales para niños y adolescentes. No es un viaje turístico ni un traslado a un espectáculo: es una modalidad con requisitos propios de inscripción, autorización y documentación.

**Ejemplos para la demostración:**
- **República de los Niños** (La Plata, Buenos Aires): excursión grupal, fecha y horario ficticios, sale y vuelve a Mar del Plata, cupos limitados, inscripción individual.
- **Aquasol** (Mar del Plata): paseo recreativo grupal, fecha y horario ficticios, cupos limitados, inscripción individual.
- Pasajeros ficticios de distintas edades y situaciones documentales.

### 7.1 Datos de cada menor
Nombre y apellido, fecha de nacimiento, edad calculada, DNI, domicilio, teléfono, madre/padre/tutor (nombre, DNI), teléfono de emergencia, vínculo y personas autorizadas para entregar o retirar al menor. Si viaja con madre o padre, con ambos, con tutor o representante legal, o en una salida grupal de WithYou sin acompañamiento familiar. Adaptable a cada salida.

### 7.2 Documentación y autorizaciones
Según la salida y las condiciones legales: DNI del menor, identidad de progenitores o tutores, autorización firmada (de ambos progenitores o del representante legal cuando corresponda), acreditación de tutela, autorización para actividades específicas, contacto de emergencia, autorización de atención médica de emergencia (cuando sea jurídicamente procedente) e información médica con acceso restringido.

No asumir requisitos iguales para todos los viajes: dependen de la edad, el destino, el transporte, el acompañamiento y la normativa. Los requisitos se configuran por salida con su fuente o fundamento. No presentar requisitos legales genéricos como validación jurídica: antes de producción, Natalia verifica los requisitos con autoridades y prestadores.

### 7.3 Checklist configurable por salida
Ejemplo República de los Niños: DNI del menor, datos de madre/padre/tutor, DNI del adulto responsable, autorización correspondiente, teléfono de emergencia, documentación adicional. Ejemplo Aquasol: DNI del menor, datos del adulto responsable, autorización de participación, contacto de emergencia, requisitos particulares de la actividad. Se configuran, agregan y modifican desde el panel; nada codificado rígidamente.

### 7.4 Estados
Por documento: no solicitado, pendiente, solicitado, recibido, en revisión, aprobado, rechazado, vencido, no corresponde. Habilitación general del pasajero: documentación completa, incompleta, pendiente de revisión, no habilitado para la salida. Cargar un archivo no habilita: la aprobación requiere revisión administrativa.

### 7.5 Alertas y controles
Alertas visibles y filtros: documentación incompleta, autorizaciones pendientes, recibida sin revisar, rechazada, habilitados y no habilitados. Resumen por salida: inscriptos, documentación completa, pendiente, autorizaciones faltantes y no habilitados. Indicadores visuales.

### 7.6 Restricciones y validaciones
Por salida: edad mínima o máxima, cupos, requisitos obligatorios, fecha límite de presentación, datos de responsables obligatorios y condiciones de acompañamiento. Advertir si no se cumplen; no permitir habilitar con documentación obligatoria pendiente o rechazada. Diferenciar reserva, inscripción y habilitación definitiva.

### 7.7 WhatsApp para menores
Mensajes al adulto responsable (nunca al menor): pedir DNI, pedir autorización, completar datos del responsable, documentación recibida en revisión, documento a corregir, vencimiento del plazo, documentación completa. Variables `{nombre_menor}`, `{nombre_responsable}`, `{destino}`, `{fecha_salida}`, `{documentacion_pendiente}`, `{fecha_limite}`. Queda en el historial del pasajero y de la salida. Sin DNI, documentos ni datos médicos en el enlace.

### 7.8 Portal de responsables
El adulto responsable consulta la salida, los requisitos, lo que falta, las fechas límite, el estado de revisión, la información del viaje y las comunicaciones, solo de los menores que representa. La carga de documentación desde el portal puede incorporarse con autenticación y controles de seguridad.

### 7.9 Protección de datos
Solo datos ficticios; no publicar documentos, DNI, autorizaciones ni información médica; acceso restringido; sin archivos privados en URLs públicas; permisos en producción; políticas de conservación y eliminación.

## 8. Comunicaciones por WhatsApp

Sin envíos automáticos ni WhatsApp Business API: enlaces `wa.me`.

- **Manuales:** nuevo viaje o evento, nueva salida de menores, promociones, descuentos, últimos cupos, cambios de horario, información general.
- **Automáticas de la agencia:** documentación pendiente, autorización de menores faltante, documentación rechazada, cuotas por vencer y vencidas, saldos, viaje próximo, cierre de inscripción, confirmación de reserva y de pago.
- **Administrativas del sistema** (mantenimiento de WithYou para Natalia): 10 y 5 días antes, día de vencimiento, vencimiento impago, pago recibido.
- **Funcionamiento:** se crea una tarea con texto personalizado, destinatario y motivo; Natalia abre WhatsApp con el mensaje, lo revisa y lo envía; el sistema registra el estado. Abrir WhatsApp no marca el mensaje como enviado.
- **Estados:** generada, pendiente, lista para contactar, WhatsApp abierto, envío confirmado manualmente, no enviada, cancelada.
- **Centro de comunicaciones:** tareas pendientes, filtros por tipo, pasajero, salida y prioridad, historial, preparar mensajes, abrir WhatsApp y confirmar el envío.
- **Motor de reglas** separado de la interfaz, sin duplicados por regla, evento y destinatario. En producción, Cron Jobs PHP; en el prototipo, simulación.

## 9. Panel autogestionable y constructor visual

Constructor simplificado, específico para WithYou (inspirado en WordPress/Elementor), con bloques prediseñados y controles seguros.

- **Interfaz:** biblioteca de bloques a la izquierda, vista previa al centro, propiedades a la derecha. Arrastrar y soltar, reordenar, ocultar, eliminar, duplicar, editar textos, reemplazar imágenes, configurar botones, opciones visuales controladas, vista de escritorio y móvil, borrador, publicar y restaurar versiones.
- **Bloques:** portada, eventos destacados, próximas salidas, traslados a eventos, viajes, destinos, promociones, galerías, testimonios, contacto y WhatsApp, texto enriquecido, columnas, separadores, botones, videos y espaciadores.
- **Páginas:** inicio, nosotros, traslados a eventos, viajes y excursiones, promociones y contacto. Los datos dinámicos (precios, cupos) salen de sus módulos, sin duplicarse.
- **Restricciones:** sin HTML, CSS ni JavaScript libres; sin acceso a la estructura técnica.
- **Implementación:** configuración en JSON (producción: MySQL y archivos), renderizador de componentes, versiones e historial. No se reescribe `index.html` ni se genera código.

## 10. Gestión de viajes y salidas

Tipos: traslado a eventos, recitales y espectáculos, deportivos, fiestas y festivales, excursiones, turismo tradicional, escapadas, salidas para menores y otras configurables. Cada salida: nombre, tipo, destino, descripción, imagen, fecha, horario de salida y de regreso, punto de partida, paradas intermedias, cupos, precio, condiciones de reserva, estado de publicación, requisitos e información adicional. Estados: borrador, publicado, inscripción abierta, cupos completos, suspendido, cancelado, finalizado. Las salidas de menores usan los controles del punto 7.

## 11. Datos de demostración

Solo ficticios. Traslados a eventos (festival electrónico, recitales en Buenos Aires, deportivos, fiestas y festivales; ida y vuelta Mar del Plata – Buenos Aires), turismo existente y al menos dos salidas de menores (República de los Niños y Aquasol) con menores y responsables ficticios para probar documentación completa, autorización faltante, DNI pendiente, recibida sin revisar, rechazada y contacto de emergencia faltante. Sin DNI reales ni datos de personas existentes.

## 12. Arquitectura y producción

Demostración funcional preparada para producción, no descartable. Separación entre interfaz, lógica, datos, reglas, comunicaciones, componentes visuales y gestión documental. Producción: PHP, MySQL, autenticación, roles y permisos, almacenamiento privado de documentos, copias de seguridad, Cron Jobs, hosting, dominio y HTTPS. La persistencia local no es sincronización entre dispositivos.

## 13. Criterios generales

Diseño profesional y moderno; prioridad a la experiencia de Natalia y a la del pasajero en el celular; no eliminar funcionalidades; no duplicar datos; módulos conectados; componentes reutilizables; arquitectura modular; datos ficticios; no presentar como operativo lo que no lo es; usabilidad antes que cantidad; verificar antes de publicar.

## 14. Primera tarea

Revisar el proyecto, identificar lo implementado, compararlo con este documento, detectar lo que falta, armar un plan por etapas, detectar incompatibilidades con GitHub Pages e informar riesgos. Después, migrar, configurar la publicación y seguir con lo pendiente, empezando por la categoría de menores.

## 15. Informes

Migración inicial: estado del repositorio, archivos incorporados y excluidos, primer commit, push, GitHub Actions, GitHub Pages, URL pública y limitaciones. Tareas siguientes: qué se desarrolló, modificó y probó, commit, push y publicación.
