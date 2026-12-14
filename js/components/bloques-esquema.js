// Esquemas del editor visual (etapa D): qué propiedades de cada bloque se pueden editar y con qué control.
// El editor genera sus formularios a partir de estos esquemas y valida todo lo que guarda con normalizarSecciones():
// solo textos, números, opciones de una lista, imágenes de la biblioteca, íconos y destinos internos.
// No hay HTML, CSS ni JavaScript libres; los datos dinámicos (precios, fechas, cupos) salen siempre de cada módulo.

// Imágenes disponibles (assets/images y su versión chica en assets/images/sm)
export const IMAGENES = ['alpes-nubes', 'bali-templo', 'bariloche-lagos', 'big-sur', 'capadocia', 'caribe-atardecer', 'caribe-lanchas', 'caribe-playa', 'cascada', 'cataratas-iguazu', 'corrientes-obelisco', 'dolomitas-bote', 'dolomitas-lago', 'estadio-celulares', 'estadio-noche', 'estadio-tribunas', 'festival-atardecer', 'festival-escenario', 'festival-rock-rio', 'fiesta-escenario', 'fitz-roy', 'glaciar-perito-moreno', 'grupo-amigos', 'halong', 'hero-ruta-van', 'machu-picchu-niebla', 'machu-picchu', 'maldivas', 'mar-del-plata-costanera', 'mar-del-plata', 'mendoza-andes', 'mendoza-vinedos', 'montanas-bosque', 'nahuel-huapi', 'oeste-ruta', 'paris-puente', 'paris-torre', 'planificacion', 'recital-escenario', 'recital-manos', 'resort-piscina', 'rio-de-janeiro', 'roma-coliseo-detalle', 'roma-coliseo', 'santorini-mar', 'santorini-oia', 'tailandia-bahia', 'venecia', 'viajera-callejon'];

// Íconos que se ofrecen en el editor (el sprite tiene además los de la interfaz)
export const ICONOS = ['sparkles', 'ticket', 'bus', 'plane', 'ship', 'route', 'map-pin', 'map', 'compass', 'calendar', 'calendar-days', 'calendar-check', 'clock', 'rotate-ccw', 'users', 'user-check', 'baby', 'shield-check', 'hand-heart', 'heart', 'star', 'award', 'smile', 'headset', 'message-circle', 'phone', 'mail', 'wallet', 'credit-card', 'badge-percent', 'luggage', 'hotel', 'bed-double', 'utensils', 'camera', 'sun', 'waves', 'mountain-snow', 'tree-palm', 'tent-tree', 'landmark', 'globe', 'check', 'circle-check', 'list-checks', 'clipboard-check', 'info'];

// Destinos internos para los botones: rutas del sitio y dos acciones. Nunca direcciones externas.
export const DESTINOS = [
  ['#/sitio', 'Inicio'], ['#/sitio/eventos', 'Eventos'], ['#/sitio/viajes', 'Todos los viajes'],
  ['#/sitio/viajes?modalidad=turismo', 'Viajes turísticos'], ['#/sitio/viajes?modalidad=menores', 'Salidas para chicos'],
  ['#/sitio/viajes?region=nacional', 'Viajes por Argentina'], ['#/sitio/viajes?region=internacional', 'Viajes internacionales'],
  ['#/sitio/promociones', 'Promociones'], ['#/sitio/calendario', 'Calendario de salidas'], ['#/sitio/nosotros', 'Nosotros'],
  ['#/sitio/contacto', 'Contacto'], ['#/portal', 'Portal del pasajero'],
  ['accion:consulta', 'Abrir el formulario de consulta'], ['accion:whatsapp', 'Abrir WhatsApp']
];
const RUTA_INTERNA = /^#\/(sitio|portal)(\/[a-z0-9-]+)*(\?[a-z]+=[a-z0-9-]+(&[a-z]+=[a-z0-9-]+)*)?$/i;
export const enlaceSeguro = (e) => (typeof e === 'string' && (RUTA_INTERNA.test(e) || e === 'accion:consulta' || e === 'accion:whatsapp') ? e : '#/sitio');

// Constructores de campos
const t = (clave, etiqueta, extra = {}) => ({ tipo: 'texto', clave, etiqueta, max: 120, ...extra });
const a = (clave, etiqueta, extra = {}) => ({ tipo: 'area', clave, etiqueta, max: 600, filas: 3, ...extra });
const n = (clave, etiqueta, min, max, extra = {}) => ({ tipo: 'numero', clave, etiqueta, min, max, ...extra });
const c = (clave, etiqueta, extra = {}) => ({ tipo: 'casilla', clave, etiqueta, ...extra });
const o = (clave, etiqueta, opciones, extra = {}) => ({ tipo: 'opcion', clave, etiqueta, opciones, ...extra });
const img = (clave, etiqueta, extra = {}) => ({ tipo: 'imagen', clave, etiqueta, ...extra });
const enl = (clave, etiqueta, extra = {}) => ({ tipo: 'enlace', clave, etiqueta, ...extra });
const icn = (clave, etiqueta, extra = {}) => ({ tipo: 'icono', clave, etiqueta, ...extra });
const lst = (clave, etiqueta, extra = {}) => ({ tipo: 'lista', clave, etiqueta, max: 8, maxTexto: 160, ...extra });
const its = (clave, etiqueta, campos, extra = {}) => ({ tipo: 'items', clave, etiqueta, campos, max: 8, ...extra });

const CABECERA = [t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título', { opcional: true }), a('texto', 'Bajada', { max: 300, opcional: true })];
const FONDO = o('fondo', 'Fondo de la sección', [['claro', 'Claro'], ['suave', 'Suave'], ['noche', 'Oscuro']]);
const MODALIDAD = [['', 'Todas'], ['evento', 'Traslados a eventos'], ['turismo', 'Viajes turísticos'], ['menores', 'Salidas para chicos']];
const ESTILOS = [['marca', 'Principal'], ['borde', 'Con borde'], ['acento', 'Destacado'], ['vidrio', 'Transparente (sobre fotos)']];
const BOTONES = its('botones', 'Botones', [t('texto', 'Texto del botón', { max: 40 }), enl('enlace', 'Al tocarlo'), o('estilo', 'Estilo', ESTILOS), icn('icono', 'Ícono', { opcional: true })], { max: 3, nuevo: { texto: 'Ver más', enlace: '#/sitio/viajes', estilo: 'marca' }, titulo: 'texto' });

// Grupos de la biblioteca (en este orden)
export const GRUPOS = ['Portadas', 'Viajes y eventos', 'Contenido', 'Confianza', 'Contacto', 'Diseño'];

// Esquema por tipo de bloque. dinamico: de qué módulo salen los datos que el bloque muestra.
export const ESQUEMAS = {
  hero: { nombre: 'Portada principal', icono: 'sparkles', campos: [img('imagen', 'Foto de fondo'), t('imagenTexto', 'Descripción de la foto (accesibilidad)', { max: 200 }), t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título', { max: 60 }), t('destacado', 'Título destacado (segunda línea)', { max: 40, opcional: true }), a('texto', 'Bajada', { max: 300, opcional: true }), c('buscador', 'Mostrar el buscador'), c('buscadorEventos', 'El buscador sugiere también eventos'), c('botonEventos', 'Botón «Ver los próximos eventos»'), c('botonViajes', 'Botón «Explorar todos los viajes»'), c('botonConsulta', 'Botón «Hacer una consulta»'), o('cifras', 'Cifras al pie', [['', 'Sin cifras'], ['eventos', 'Cifras de eventos'], ['viajes', 'Cifras de viajes']], { verdadero: 'viajes' })], dinamico: 'Las cifras y las sugerencias del buscador salen de Viajes y traslados.' },
  portada: { nombre: 'Portada de página', icono: 'image', campos: [img('imagen', 'Foto de fondo'), t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título', { max: 80, ayuda: 'En Eventos y Viajes podés usar {cantidad}: se reemplaza por la cantidad de salidas.' }), a('texto', 'Bajada', { max: 300, opcional: true })] },
  viajes: { nombre: 'Grilla de viajes', icono: 'plane', campos: [...CABECERA, o('fuente', 'Qué mostrar', [['destacados', 'Destacados'], ['proximos', 'Próximas salidas']]), o('modalidad', 'Tipo de salida', MODALIDAD), n('cantidad', 'Cantidad', 1, 12), c('botonTodos', 'Botón «Ver todos»'), FONDO], dinamico: 'Fotos, fechas, precios y cupos salen de Viajes y traslados.' },
  agenda: { nombre: 'Agenda de eventos', icono: 'calendar-days', campos: [...CABECERA, n('cantidad', 'Cantidad', 1, 10), c('botonTodos', 'Botón «Ver todos los eventos»'), FONDO], dinamico: 'Fechas, horarios, precios y cupos salen de Viajes y traslados.' },
  categorias: { nombre: 'Tipos de viaje', icono: 'compass', campos: [...CABECERA, o('modalidad', 'Tipos que se muestran', MODALIDAD), FONDO], dinamico: 'Las categorías y su cantidad de salidas salen de Viajes y traslados.' },
  destinos: { nombre: 'Destinos populares', icono: 'map', campos: [...CABECERA, n('cantidad', 'Cantidad', 1, 8), FONDO], dinamico: 'Los destinos y sus precios salen de Viajes y traslados.' },
  promociones: { nombre: 'Promociones vigentes', icono: 'badge-percent', campos: [...CABECERA, n('cantidad', 'Cantidad (0 = todas)', 0, 12, { ayuda: 'Con una cantidad, el bloque no se muestra si no hay promociones vigentes.' }), c('botonTodas', 'Botón «Ver todas las promociones»'), FONDO], dinamico: 'Las promociones, descuentos y vigencias salen de Promociones.' },
  pasos: { nombre: 'Pasos', icono: 'list-checks', campos: [...CABECERA, its('pasos', 'Pasos', [icn('icono', 'Ícono'), t('titulo', 'Título', { max: 60 }), a('texto', 'Texto', { max: 240 })], { max: 6, nuevo: { icono: 'check', titulo: 'Nuevo paso', texto: '' }, titulo: 'titulo' }), t('puntosTitulo', 'Título de los puntos de encuentro', { max: 60, opcional: true }), its('puntos', 'Puntos de encuentro', [t('lugar', 'Lugar', { max: 60 }), t('detalle', 'Detalle', { max: 120, opcional: true })], { max: 8, nuevo: { lugar: 'Nuevo punto', detalle: '' }, titulo: 'lugar' }), a('puntosNota', 'Nota de los puntos', { max: 240, opcional: true }), FONDO] },
  beneficios: { nombre: 'Beneficios', icono: 'shield-check', campos: [...CABECERA, FONDO], dinamico: 'Los beneficios son los del contenido de la agencia.' },
  imagen_texto: { nombre: 'Imagen y texto', icono: 'image', campos: [img('imagen', 'Foto'), t('imagenTexto', 'Descripción de la foto (accesibilidad)', { max: 200, opcional: true }), o('imagenLado', 'Foto a la', [['izquierda', 'Izquierda'], ['derecha', 'Derecha']]), o('variante', 'Presentación', [['', 'Destacada'], ['simple', 'Simple']]), t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título'), a('texto', 'Texto', { max: 600, opcional: true }), lst('lista', 'Lista con tildes'), BOTONES, FONDO] },
  testimonios: { nombre: 'Testimonios', icono: 'quote', campos: [...CABECERA, o('primero', 'Orden', [['', 'Orden original'], ['evento', 'Primero los de eventos'], ['turismo', 'Primero los de viajes']]), n('cantidad', 'Cantidad', 1, 9), FONDO], dinamico: 'Los testimonios son los del contenido de la agencia.' },
  galeria: { nombre: 'Galería de fotos', icono: 'camera', campos: [...CABECERA, FONDO], dinamico: 'Las fotos son las de la galería de la agencia.' },
  cifras: { nombre: 'Cifras destacadas', icono: 'chart-column', campos: [t('titulo', 'Título', { opcional: true }), its('items', 'Cifras', [t('valor', 'Cifra', { max: 20 }), t('texto', 'Texto', { max: 80 })], { max: 6, nuevo: { valor: '100', texto: 'Nueva cifra' }, titulo: 'valor' }), FONDO] },
  texto: { nombre: 'Texto', icono: 'type', campos: [...CABECERA, a('contenido', 'Contenido', { max: 3000, filas: 8, ayuda: 'Separá los párrafos con una línea en blanco. **negrita**, *cursiva*, «- » al comienzo para una lista y «## » para un subtítulo.' }), o('alineacion', 'Alineación', [['izquierda', 'A la izquierda'], ['centro', 'Centrado']]), o('ancho', 'Ancho', [['angosto', 'Angosto (cómodo para leer)'], ['normal', 'Ancho completo']]), FONDO] },
  columnas: { nombre: 'Columnas', icono: 'columns-3', campos: [...CABECERA, o('columnas', 'Columnas', [['auto', 'Automático'], ['2', '2 columnas'], ['3', '3 columnas'], ['4', '4 columnas']]), its('items', 'Columnas', [icn('icono', 'Ícono', { opcional: true }), t('titulo', 'Título', { max: 60 }), a('texto', 'Texto', { max: 400 }), enl('enlace', 'Enlace al tocar', { opcional: true })], { max: 8, nuevo: { icono: 'star', titulo: 'Nueva columna', texto: '' }, titulo: 'titulo' }), FONDO] },
  preguntas: { nombre: 'Preguntas frecuentes', icono: 'message-circle', campos: [...CABECERA, its('items', 'Preguntas', [t('pregunta', 'Pregunta', { max: 160 }), a('respuesta', 'Respuesta', { max: 800 })], { max: 15, nuevo: { pregunta: 'Nueva pregunta', respuesta: '' }, titulo: 'pregunta' }), FONDO] },
  contacto_banda: { nombre: 'Banda de contacto', icono: 'send', campos: [t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título', { max: 120 }), c('botonConsulta', 'Botón «Hacer una consulta»'), c('botonContacto', 'Botón «Ver datos de contacto»')], dinamico: 'El teléfono y el correo salen de Configuración.' },
  whatsapp: { nombre: 'Banda de WhatsApp', icono: 'message-circle', campos: [t('antetitulo', 'Antetítulo', { max: 60, opcional: true }), t('titulo', 'Título', { max: 120 }), a('texto', 'Texto', { max: 240, opcional: true }), t('boton', 'Texto del botón', { max: 40 })], dinamico: 'El número y el mensaje inicial de WhatsApp salen de Configuración; se abre solo si la persona lo confirma.' },
  contacto: { nombre: 'Formulario de contacto', icono: 'mail', campos: [t('titulo', 'Título del formulario', { max: 80 }), a('texto', 'Texto', { max: 300, opcional: true })], dinamico: 'Los datos de contacto salen de Configuración; las consultas llegan a Consultas.' },
  botones: { nombre: 'Botones', icono: 'arrow-right', campos: [o('alineacion', 'Alineación', [['centro', 'Centrados'], ['izquierda', 'A la izquierda']]), { ...BOTONES, max: 4 }, FONDO] },
  video: { nombre: 'Video', icono: 'play', campos: [...CABECERA, t('url', 'Enlace de YouTube o Vimeo', { max: 200, ayuda: 'Por ejemplo https://www.youtube.com/watch?v=… El video se carga recién cuando la persona lo toca.' }), img('imagen', 'Imagen de portada del video'), FONDO] },
  separador: { nombre: 'Separador', icono: 'minus', campos: [o('estilo', 'Estilo', [['linea', 'Línea'], ['puntos', 'Puntos'], ['ola', 'Ola']]), o('ancho', 'Largo', [['contenido', 'Ancho del contenido'], ['corto', 'Corto']]), FONDO] },
  espaciador: { nombre: 'Espacio', icono: 'move-vertical', campos: [o('alto', 'Alto', [['chico', 'Chico'], ['medio', 'Medio'], ['grande', 'Grande']]), FONDO] }
};

// Biblioteca: variantes listas para agregar. Varias usan el mismo bloque con otra configuración (sin duplicar código).
export const BIBLIOTECA = [
  { id: 'portada-principal', tipo: 'hero', grupo: 'Portadas', nombre: 'Portada principal', descripcion: 'Foto grande, título, buscador y botones.', props: { imagen: 'hero-ruta-van', imagenTexto: 'Camioneta de viaje en una ruta entre montañas', antetitulo: 'Viajes y traslados', titulo: 'Tu próximo viaje', destacado: 'empieza acá', texto: '', buscador: true, botonViajes: true, cifras: '' } },
  { id: 'portada-pagina', tipo: 'portada', grupo: 'Portadas', nombre: 'Portada de página', descripcion: 'Franja con foto y título.', props: { imagen: 'planificacion', antetitulo: '', titulo: 'Título de la página', texto: '' } },
  { id: 'eventos-destacados', tipo: 'viajes', grupo: 'Viajes y eventos', icono: 'ticket', nombre: 'Eventos destacados', descripcion: 'Tarjetas de los traslados a eventos destacados.', props: { antetitulo: 'Eventos', titulo: 'Eventos destacados', fuente: 'destacados', modalidad: 'evento', cantidad: 3, botonTodos: true, fondo: 'claro' } },
  { id: 'proximas-salidas', tipo: 'viajes', grupo: 'Viajes y eventos', icono: 'calendar', nombre: 'Próximas salidas', descripcion: 'Las salidas más cercanas, de cualquier tipo.', props: { antetitulo: 'Agenda', titulo: 'Próximas salidas', fuente: 'proximos', modalidad: '', cantidad: 6, botonTodos: true, fondo: 'claro' } },
  { id: 'traslados-eventos', tipo: 'agenda', grupo: 'Viajes y eventos', nombre: 'Traslados a eventos', descripcion: 'Agenda con fecha, horarios, precio y cupo.', props: { antetitulo: 'Desde Mar del Plata', titulo: 'Próximos traslados a eventos', cantidad: 5, botonTodos: true, fondo: 'claro' } },
  { id: 'viajes-destacados', tipo: 'viajes', grupo: 'Viajes y eventos', nombre: 'Viajes destacados', descripcion: 'Tarjetas de los viajes turísticos destacados.', props: { antetitulo: 'Viajes', titulo: 'Viajes destacados', fuente: 'destacados', modalidad: 'turismo', cantidad: 3, botonTodos: true, fondo: 'suave' } },
  { id: 'tipos-viaje', tipo: 'categorias', grupo: 'Viajes y eventos', nombre: 'Tipos de viaje', descripcion: 'Accesos a cada categoría.', props: { antetitulo: 'Elegí tu salida', titulo: '¿Qué tenés ganas de hacer?', modalidad: '', fondo: 'claro' } },
  { id: 'destinos', tipo: 'destinos', grupo: 'Viajes y eventos', nombre: 'Destinos', descripcion: 'Mosaico con los destinos más elegidos.', props: { antetitulo: 'Destinos', titulo: 'Los más elegidos', cantidad: 5, fondo: 'claro' } },
  { id: 'promociones', tipo: 'promociones', grupo: 'Viajes y eventos', nombre: 'Promociones', descripcion: 'Promociones vigentes con su descuento.', props: { antetitulo: 'Promociones', titulo: 'Oportunidades por tiempo limitado', cantidad: 2, botonTodas: true, fondo: 'suave' } },
  { id: 'texto', tipo: 'texto', grupo: 'Contenido', nombre: 'Texto', descripcion: 'Párrafos con negrita, listas y subtítulos.', props: { antetitulo: '', titulo: 'Un título', texto: '', contenido: 'Escribí acá el texto de la sección.\n\nPodés usar **negrita** y listas:\n- Primer punto\n- Segundo punto', alineacion: 'izquierda', ancho: 'angosto', fondo: 'claro' } },
  { id: 'imagen-texto', tipo: 'imagen_texto', grupo: 'Contenido', nombre: 'Imagen y texto', descripcion: 'Foto a un lado, texto y botones al otro.', props: { imagen: 'grupo-amigos', imagenTexto: '', imagenLado: 'izquierda', variante: 'simple', antetitulo: '', titulo: 'Un título para esta sección', texto: 'Contá algo de la agencia o de un servicio.', lista: [], botones: [{ texto: 'Ver los viajes', enlace: '#/sitio/viajes', estilo: 'marca' }], fondo: 'claro' } },
  { id: 'columnas', tipo: 'columnas', grupo: 'Contenido', nombre: 'Columnas', descripcion: 'Dos a cuatro columnas con ícono y texto.', props: { antetitulo: '', titulo: 'Por qué viajar con nosotros', texto: '', columnas: 'auto', items: [{ icono: 'users', titulo: 'Coordinación', texto: 'Un coordinador acompaña al grupo.' }, { icono: 'shield-check', titulo: 'Seguridad', texto: 'Unidades habilitadas y seguro de viaje.' }, { icono: 'wallet', titulo: 'Pagos en cuotas', texto: 'Reservás con una seña y pagás en cuotas.' }], fondo: 'claro' } },
  { id: 'preguntas', tipo: 'preguntas', grupo: 'Contenido', nombre: 'Preguntas frecuentes', descripcion: 'Preguntas que se despliegan.', props: { antetitulo: 'Ayuda', titulo: 'Preguntas frecuentes', items: [{ pregunta: '¿Cómo reservo?', respuesta: 'Elegí la salida y dejanos tu consulta.' }], fondo: 'claro' } },
  { id: 'cifras', tipo: 'cifras', grupo: 'Contenido', nombre: 'Cifras', descripcion: 'Números destacados.', props: { titulo: '', items: [{ valor: '10 años', texto: 'organizando viajes' }, { valor: '+5.000', texto: 'pasajeros' }], fondo: 'suave' } },
  { id: 'pasos', tipo: 'pasos', grupo: 'Contenido', nombre: 'Pasos', descripcion: 'Cómo funciona, en pasos numerados.', props: { antetitulo: 'Así de simple', titulo: 'Cómo funciona', pasos: [{ icono: 'ticket', titulo: 'Elegí', texto: 'Buscá la salida que te interesa.' }, { icono: 'wallet', titulo: 'Reservá', texto: 'Asegurá tu lugar con una seña.' }, { icono: 'bus', titulo: 'Viajá', texto: 'Te esperamos en el punto de encuentro.' }], puntos: [], fondo: 'claro' } },
  { id: 'video', tipo: 'video', grupo: 'Contenido', nombre: 'Video', descripcion: 'Video de YouTube o Vimeo que se carga al tocarlo.', props: { antetitulo: '', titulo: 'Mirá cómo es un viaje', texto: '', url: '', imagen: 'festival-escenario', fondo: 'claro' } },
  { id: 'galeria', tipo: 'galeria', grupo: 'Confianza', nombre: 'Galería', descripcion: 'Fotos de los viajes.', props: { antetitulo: 'Galería', titulo: 'Momentos de nuestros viajes', fondo: 'claro' } },
  { id: 'testimonios', tipo: 'testimonios', grupo: 'Confianza', nombre: 'Testimonios', descripcion: 'Opiniones de pasajeros.', props: { antetitulo: 'Testimonios', titulo: 'Lo que cuentan quienes viajaron', cantidad: 3, primero: '', fondo: 'suave' } },
  { id: 'beneficios', tipo: 'beneficios', grupo: 'Confianza', nombre: 'Beneficios', descripcion: 'Por qué elegir la agencia.', props: { antetitulo: 'Beneficios', titulo: 'Viajar con nosotros', fondo: 'claro' } },
  { id: 'contacto-banda', tipo: 'contacto_banda', grupo: 'Contacto', nombre: 'Banda de contacto', descripcion: 'Llamado a consultar con teléfono y correo.', props: { antetitulo: '¿Tenés dudas?', titulo: 'Escribinos y te ayudamos a elegir.', botonConsulta: true, botonContacto: true } },
  { id: 'whatsapp', tipo: 'whatsapp', grupo: 'Contacto', nombre: 'WhatsApp', descripcion: 'Botón para escribir por WhatsApp.', props: { antetitulo: 'WhatsApp', titulo: '¿Preferís escribirnos por WhatsApp?', texto: 'Te respondemos en el horario de atención.', boton: 'Escribir por WhatsApp' } },
  { id: 'contacto', tipo: 'contacto', grupo: 'Contacto', nombre: 'Formulario de contacto', descripcion: 'Formulario de consulta con los datos de la agencia.', props: { titulo: 'Envianos tu consulta', texto: '' } },
  { id: 'botones', tipo: 'botones', grupo: 'Diseño', nombre: 'Botones', descripcion: 'Uno a cuatro botones a páginas del sitio.', props: { alineacion: 'centro', botones: [{ texto: 'Ver los viajes', enlace: '#/sitio/viajes', estilo: 'marca' }], fondo: 'claro' } },
  { id: 'separador', tipo: 'separador', grupo: 'Diseño', nombre: 'Separador', descripcion: 'Línea, puntos u ola entre secciones.', props: { estilo: 'linea', ancho: 'contenido', fondo: 'claro' } },
  { id: 'espaciador', tipo: 'espaciador', grupo: 'Diseño', nombre: 'Espacio', descripcion: 'Aire entre dos secciones.', props: { alto: 'medio', fondo: 'claro' } }
];

export const MAX_SECCIONES = 40;
const copia = (v) => (v === undefined ? v : structuredClone(v));
const ID_VALIDO = /^[a-z0-9_-]{1,48}$/i;
export const nuevoIdSeccion = (tipo) => `${String(tipo).replace(/_/g, '-')}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function normalizarCampo(f, v) {
  switch (f.tipo) {
    case 'texto': case 'area': return v == null ? '' : String(v).slice(0, f.max);
    case 'numero': { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(f.max, Math.max(f.min, x)) : f.min; }
    case 'casilla': return Boolean(v);
    case 'opcion': {
      if (f.opciones.some(([valor]) => valor === v)) return v;
      if (v === true && f.verdadero) return f.verdadero;
      if (v === false || v == null) return f.opciones[0][0];
      return f.opciones.some(([valor]) => valor === String(v)) ? String(v) : f.opciones[0][0];
    }
    case 'imagen': return IMAGENES.includes(v) ? v : (f.defecto || IMAGENES[0]);
    case 'enlace': return f.opcional && !v ? '' : enlaceSeguro(v);
    case 'icono': return typeof v === 'string' && /^[a-z0-9-]{1,30}$/.test(v) ? v : (f.opcional ? '' : 'check');
    case 'lista': return (Array.isArray(v) ? v : []).filter((x) => typeof x === 'string').slice(0, f.max).map((x) => x.slice(0, f.maxTexto));
    case 'items': return (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object').slice(0, f.max).map((x) => normalizarObjeto(f.campos, x));
    default: return v;
  }
}
// Valida las claves conocidas y conserva el resto sin tocar (nada se pierde de las páginas existentes)
function normalizarObjeto(campos, obj) {
  const salida = { ...copia(obj) };
  for (const f of campos) if (f.clave in salida) salida[f.clave] = normalizarCampo(f, salida[f.clave]);
  return salida;
}
export const normalizarProps = (tipo, props) => (ESQUEMAS[tipo] ? normalizarObjeto(ESQUEMAS[tipo].campos, props || {}) : copia(props || {}));

export function normalizarSecciones(secciones) {
  if (!Array.isArray(secciones)) throw new Error('La página no tiene un formato válido.');
  if (secciones.length > MAX_SECCIONES) throw new Error(`Una página puede tener hasta ${MAX_SECCIONES} bloques.`);
  const usados = new Set();
  return secciones.filter((s) => s && typeof s === 'object' && typeof s.tipo === 'string').map((s) => {
    let id = ID_VALIDO.test(s.id || '') && !usados.has(s.id) ? s.id : nuevoIdSeccion(s.tipo);
    while (usados.has(id)) id = nuevoIdSeccion(s.tipo);
    usados.add(id);
    return { id, tipo: s.tipo, visible: s.visible !== false, props: normalizarProps(s.tipo, s.props) };
  });
}

// Texto corto que identifica una sección en la lista de estructura
export function resumenSeccion(s) {
  const p = s.props || {};
  const texto = [p.titulo && [p.titulo, p.destacado].filter(Boolean).join(' '), p.antetitulo, p.boton, p.url, p.botones?.[0]?.texto].find((x) => x && String(x).trim());
  if (texto) return String(texto).slice(0, 70);
  if (s.tipo === 'separador' || s.tipo === 'espaciador') return ESQUEMAS[s.tipo].campos[0].opciones.find(([v]) => v === (p.estilo || p.alto))?.[1] || '';
  return '';
}
