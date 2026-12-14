// Generador de los datos iniciales de demostración de WithYou.
// Uso (desde la carpeta WithYou):  node tools/generar-datos.mjs
// Escribe data/initial-data.json. Es determinista: siempre produce los mismos datos.
// Todos los nombres, documentos, teléfonos y correos son ficticios.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SALIDA = join(AQUI, '..', 'data', 'initial-data.json');
const HOY = '2026-12-12'; // fecha de referencia de la demostración
const hastaHoy = (iso) => (iso > HOY ? HOY : iso); // nada se actualiza en el futuro

// ---------- utilidades ----------
let semilla = 20261211;
const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const entre = (a, b) => a + Math.floor(azar() * (b - a + 1));
const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
const pad = (n, l = 3) => String(n).padStart(l, '0');
const fecha = (d) => d.toISOString().slice(0, 10);
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return fecha(d); };
const sumarMeses = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return fecha(d); };
const redondear = (n, m = 10) => Math.round(n / m) * m;
const sinAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- agencia y contenido público ----------
const agencia = {
  nombre: 'WithYou',
  razonSocial: 'WithYou Viajes y Turismo',
  lema: '¡Viajemos juntos!',
  telefono: '+54 223 455-0199',
  whatsapp: '+54 9 223 555-0199',
  email: 'hola@withyouviajes.com.ar',
  direccion: 'Av. Colón 2450, local 3, Mar del Plata, Buenos Aires',
  horarios: 'Lunes a viernes de 9 a 19 h · Sábados de 10 a 13 h',
  legajo: 'Legajo EVT N.º 00000 (dato de demostración)',
  whatsappMensaje: 'Hola WithYou, quiero hacer una consulta.',
  // reglas para menores de edad (configurables en el panel; versión 10)
  reglasMenores: { edadMayoria: 18, edadSinAdulto: 16, exigirRepresentante: true, exigirAutorizacion: true, autorizacionConRepresentante: false, aceptarPeriodo: true, exigirDocumento: true, diasLimiteAutorizacion: 5 },
  redes: [
    { red: 'instagram', usuario: '@withyou.viajes', url: '#' },
    { red: 'facebook', usuario: 'WithYou Viajes', url: '#' },
    { red: 'youtube', usuario: 'WithYou Viajes', url: '#' }
  ]
};

const categorias = [
  { id: 'aventura', nombre: 'Aventura', icono: 'compass', modalidad: 'turismo' },
  { id: 'naturaleza', nombre: 'Naturaleza', icono: 'mountain-snow', modalidad: 'turismo' },
  { id: 'playas', nombre: 'Playas', icono: 'tree-palm', modalidad: 'turismo' },
  { id: 'cultura', nombre: 'Cultura', icono: 'landmark', modalidad: 'turismo' },
  { id: 'escapadas', nombre: 'Escapadas', icono: 'luggage', modalidad: 'turismo' },
  { id: 'lunas-de-miel', nombre: 'Lunas de miel', icono: 'heart', modalidad: 'turismo' },
  { id: 'familias', nombre: 'En familia', icono: 'users', modalidad: 'turismo' },
  // categorías de los traslados a eventos (la actividad principal de WithYou)
  { id: 'recitales', nombre: 'Recitales', icono: 'star', modalidad: 'evento' },
  { id: 'festivales', nombre: 'Festivales', icono: 'sparkles', modalidad: 'evento' },
  { id: 'fiestas', nombre: 'Fiestas', icono: 'smile', modalidad: 'evento' },
  { id: 'deportes', nombre: 'Deportes', icono: 'award', modalidad: 'evento' },
  { id: 'especiales', nombre: 'Eventos especiales', icono: 'heart', modalidad: 'evento' },
  // categorías de las salidas para menores (versión 11)
  { id: 'parques', nombre: 'Parques y diversión', icono: 'smile', modalidad: 'menores' },
  { id: 'educativas', nombre: 'Salidas educativas', icono: 'landmark', modalidad: 'menores' }
];

const beneficios = [
  { icono: 'headset', titulo: 'Acompañamiento 24/7', texto: 'Un coordinador de WithYou te acompaña antes, durante y después del viaje.' },
  { icono: 'wallet', titulo: 'Pagás en cuotas', texto: 'Reservás con una seña y completás el resto en cuotas, sin sorpresas.' },
  { icono: 'shield-check', titulo: 'Viajes seguros', texto: 'Asistencia al viajero incluida y proveedores habilitados en cada destino.' },
  { icono: 'users', titulo: 'Grupos con onda', texto: 'Salidas grupales para compartir experiencias con gente que viaja como vos.' }
];

// testimonios de traslados a eventos (versión 9): van primero en la portada de eventos
const TESTIMONIOS_EVENTOS = [
  { id: 'T-07', modalidad: 'evento', nombre: 'Camila R.', ciudad: 'Mar del Plata', viaje: 'Festival Rock en el Río', puntuacion: 5, texto: 'Fuimos cuatro amigas y no tuvimos que pensar en nada: subimos en la Rotonda del Faro, el coordinador nos esperó a la salida y volvimos dormidas en el micro.' },
  { id: 'T-08', modalidad: 'evento', nombre: 'Tomás y Julieta', ciudad: 'Mar del Plata', viaje: 'Noche de rock en el estadio', puntuacion: 5, texto: 'Ir a un recital en Buenos Aires sin manejar ni buscar dónde estacionar es otra cosa. Puntuales a la ida y a la vuelta.' },
  { id: 'T-09', modalidad: 'evento', nombre: 'Silvia M.', ciudad: 'Batán', viaje: 'Musical en la calle Corrientes', puntuacion: 5, texto: 'Mi hija viajó sin nosotros por primera vez y estuvimos tranquilos: el coordinador nos avisó cuando llegaron y cuando salieron de regreso.' },
  { id: 'T-10', modalidad: 'evento', nombre: 'Nicolás P.', ciudad: 'Mar del Plata', viaje: 'Festival electrónico Costa Sur', puntuacion: 4, texto: 'Muy buena organización, y el punto de reencuentro fue clave para no perdernos. La próxima voy con más amigos.' }
];
const testimonios = [
  { id: 'T-01', nombre: 'Carolina M.', ciudad: 'Rosario', viaje: 'Glaciares del Sur', puntuacion: 5, texto: 'Ver el Perito Moreno caer al lago fue inolvidable. Todo organizado al detalle y un grupo hermoso.' },
  { id: 'T-02', nombre: 'Martín y Sofía', ciudad: 'La Plata', viaje: 'Caribe mexicano', puntuacion: 5, texto: 'Nuestra luna de miel salió perfecta. Pagamos en cuotas y siempre supimos cuánto nos faltaba.' },
  { id: 'T-03', nombre: 'Graciela R.', ciudad: 'Córdoba', viaje: 'Italia clásica', puntuacion: 5, texto: 'Viajé sola y nunca me sentí sola. El coordinador estuvo en cada detalle.' },
  { id: 'T-04', nombre: 'Familia Ortiz', ciudad: 'Mar del Plata', viaje: 'Bariloche y los Siete Lagos', puntuacion: 4, texto: 'Los chicos todavía hablan del Cerro Catedral. Excelente hotel y las excursiones, geniales.' },
  { id: 'T-05', nombre: 'Lucas P.', ciudad: 'Mendoza', viaje: 'Machu Picchu y Valle Sagrado', puntuacion: 5, texto: 'El amanecer en Machu Picchu valió cada paso. Muy buena atención desde la primera consulta.' },
  { id: 'T-06', nombre: 'Valeria y Andrea', ciudad: 'Neuquén', viaje: 'Cataratas del Iguazú', puntuacion: 5, texto: 'Una escapada corta pero intensa. La Garganta del Diablo te deja sin palabras.' },
  ...TESTIMONIOS_EVENTOS
];

const galeria = [
  { imagen: 'montanas-bosque', titulo: 'Montañas y bosques' },
  { imagen: 'grupo-amigos', titulo: 'Viajes grupales' },
  { imagen: 'alpes-nubes', titulo: 'Sobre las nubes' },
  { imagen: 'cascada', titulo: 'Naturaleza viva' },
  { imagen: 'viajera-callejon', titulo: 'Ciudades con historia' },
  { imagen: 'halong', titulo: 'Paisajes de otro mundo' },
  { imagen: 'big-sur', titulo: 'Rutas escénicas' },
  { imagen: 'caribe-lanchas', titulo: 'Aguas turquesas' }
];

const CREDITOS_EVENTOS = [
  { imagen: 'estadio-celulares', autor: 'COPhotog', licencia: 'CC BY-SA 4.0', fuente: 'Wikimedia Commons' },
  { imagen: 'recital-escenario', autor: 'Shixart1985', licencia: 'CC BY 2.0', fuente: 'Wikimedia Commons' },
  { imagen: 'estadio-noche', autor: 'Krzysztof Popławski', licencia: 'CC BY 4.0', fuente: 'Wikimedia Commons' },
  { imagen: 'estadio-tribunas', autor: 'Alepizarro32', licencia: 'CC BY-SA 4.0', fuente: 'Wikimedia Commons' },
  { imagen: 'corrientes-obelisco', autor: 'ProtoplasmaKid', licencia: 'CC BY-SA 4.0', fuente: 'Wikimedia Commons' }
];
const creditosImagenes = [
  { imagen: 'glaciar-perito-moreno', autor: 'Luca Galuzzi', licencia: 'CC BY-SA 2.5', fuente: 'Wikimedia Commons' },
  { imagen: 'cataratas-iguazu', autor: 'Enaldo Valadares', licencia: 'CC BY-SA 3.0', fuente: 'Wikimedia Commons' },
  { imagen: 'bariloche-lagos', autor: 'Chipppy', licencia: 'CC BY-SA 4.0', fuente: 'Wikimedia Commons' },
  { imagen: 'fitz-roy', autor: 'Mauricio V. Genta', licencia: 'CC0', fuente: 'Wikimedia Commons' },
  { imagen: 'nahuel-huapi', autor: 'Matiasmehdi', licencia: 'Dominio público', fuente: 'Wikimedia Commons' },
  { imagen: 'mar-del-plata', autor: 'Erik Stattin', licencia: 'CC BY-SA 2.0', fuente: 'Wikimedia Commons' },
  { imagen: 'mar-del-plata-costanera', autor: 'Marianogemin', licencia: 'CC BY-SA 4.0', fuente: 'Wikimedia Commons' },
  { imagen: 'mendoza-vinedos', autor: 'David (Flickr)', licencia: 'CC BY 2.0', fuente: 'Wikimedia Commons' },
  { imagen: 'mendoza-andes', autor: 'Beatrice Murch', licencia: 'CC BY-SA 2.0', fuente: 'Wikimedia Commons' },
  { imagen: '(resto)', autor: 'Fotógrafos de Unsplash', licencia: 'Licencia Unsplash', fuente: 'unsplash.com' },
  { imagen: 'festival-escenario', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' },
  { imagen: 'fiesta-escenario', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' },
  { imagen: 'festival-rock-rio', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' },
  { imagen: 'festival-atardecer', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' },
  { imagen: 'recital-manos', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' },
  ...CREDITOS_EVENTOS
];

// ---------- viajes ----------
const T = (dias) => dias.map(([titulo, descripcion], i) => ({ dia: i + 1, titulo, descripcion }));
const aereoNac = 'Aéreo Buenos Aires ida y vuelta + traslados';
const asistencia = 'Asistencia al viajero';
const viajesBase = [
  {
    id: 'V-095', nombre: 'Cataratas del Iguazú', destino: 'Puerto Iguazú', pais: 'Argentina', provincia: 'Misiones', region: 'nacional',
    categorias: ['naturaleza', 'escapadas'], salida: '2026-09-10', regreso: '2026-09-13', precio: 420000, cupos: 24,
    imagen: 'cataratas-iguazu', galeria: ['cataratas-iguazu', 'cascada'], estado: 'finalizado', destacado: false
  },
  {
    id: 'V-097', nombre: 'Glaciares del Sur', destino: 'El Calafate y El Chaltén', pais: 'Argentina', provincia: 'Santa Cruz', region: 'nacional',
    categorias: ['aventura', 'naturaleza'], salida: '2026-11-07', regreso: '2026-11-13', precio: 1090000, cupos: 24,
    imagen: 'glaciar-perito-moreno', galeria: ['glaciar-perito-moreno', 'fitz-roy'], estado: 'finalizado', destacado: false
  },
  {
    id: 'V-099', nombre: 'Año Nuevo en Río', destino: 'Río de Janeiro', pais: 'Brasil', region: 'internacional',
    categorias: ['playas', 'escapadas'], salida: '2026-12-28', regreso: '2027-01-03', precio: 1390, cupos: 20,
    imagen: 'rio-de-janeiro', galeria: ['rio-de-janeiro', 'caribe-atardecer'], estado: 'en_venta', destacado: true,
    resumen: 'Recibí el 2027 en las playas de Copacabana, con fuegos artificiales sobre el mar.',
    transporte: 'Aéreo directo Buenos Aires – Río de Janeiro', alojamiento: 'Hotel 4★ frente a la playa de Copacabana, con desayuno',
    incluye: ['Pasaje aéreo con equipaje de bodega', 'Traslados aeropuerto – hotel – aeropuerto', '6 noches de alojamiento con desayuno', 'Cena de Año Nuevo con vista al mar', 'Excursión al Cristo Redentor y Pan de Azúcar', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Almuerzos y cenas no mencionados', 'Excursiones opcionales', 'Propinas y gastos personales'],
    itinerario: T([['Llegada a Río', 'Vuelo directo, traslado al hotel y tarde libre en Copacabana.'], ['Cristo Redentor', 'Subida al Corcovado en tren y vista panorámica de la ciudad.'], ['Pan de Azúcar', 'Teleférico al atardecer y paseo por Urca.'], ['Día de playa', 'Día libre para disfrutar de Ipanema y Leblon.'], ['Réveillon', 'Cena especial y fuegos artificiales sobre el mar.'], ['Día libre', 'Descanso y compras en el centro.'], ['Regreso', 'Traslado al aeropuerto y vuelo a Buenos Aires.']])
  },
  {
    id: 'V-101', nombre: 'Glaciares del Sur', destino: 'El Calafate y El Chaltén', pais: 'Argentina', provincia: 'Santa Cruz', region: 'nacional',
    categorias: ['aventura', 'naturaleza'], salida: '2027-02-13', regreso: '2027-02-19', precio: 1190000, cupos: 24,
    imagen: 'glaciar-perito-moreno', galeria: ['glaciar-perito-moreno', 'fitz-roy', 'montanas-bosque'], estado: 'en_venta', destacado: true,
    resumen: 'El Perito Moreno, navegación entre témpanos y senderos frente al Fitz Roy.',
    transporte: aereoNac, alojamiento: 'Hotel 3★ superior en El Calafate y hostería en El Chaltén, con desayuno',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados y excursiones en bus privado', '6 noches de alojamiento con desayuno', 'Excursión al Glaciar Perito Moreno con pasarelas', 'Navegación Ríos de Hielo', 'Trekking guiado a Laguna Capri', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Entradas a parques nacionales', 'Almuerzos y cenas', 'Minitrekking sobre el glaciar (opcional)'],
    itinerario: T([['Llegada a El Calafate', 'Vuelo, traslado al hotel y paseo por la costanera del Lago Argentino.'], ['Glaciar Perito Moreno', 'Día completo en las pasarelas frente al glaciar.'], ['Ríos de Hielo', 'Navegación entre témpanos hacia los glaciares Upsala y Spegazzini.'], ['Rumbo a El Chaltén', 'Viaje por la Ruta 40 hasta la capital nacional del trekking.'], ['Laguna Capri', 'Trekking guiado con vista al cerro Fitz Roy.'], ['Regreso a El Calafate', 'Mañana libre y regreso por la tarde.'], ['Vuelta a casa', 'Traslado al aeropuerto y vuelo a Buenos Aires.']])
  },
  {
    id: 'V-102', nombre: 'Cataratas del Iguazú', destino: 'Puerto Iguazú', pais: 'Argentina', provincia: 'Misiones', region: 'nacional',
    categorias: ['naturaleza', 'escapadas', 'familias'], salida: '2027-03-15', regreso: '2027-03-19', precio: 450000, cupos: 12,
    imagen: 'cataratas-iguazu', galeria: ['cataratas-iguazu', 'cascada'], estado: 'en_venta', destacado: true,
    resumen: 'Una escapada para sentir de cerca la Garganta del Diablo, del lado argentino y del brasileño.',
    transporte: aereoNac, alojamiento: 'Hotel 4★ en la selva con piscina, con desayuno',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '4 noches de alojamiento con desayuno', 'Excursión a Cataratas lado argentino', 'Excursión a Cataratas lado brasileño', asistencia],
    noIncluye: ['Entradas a los parques', 'Gran Aventura en lancha (opcional)', 'Comidas no mencionadas'],
    itinerario: T([['Llegada', 'Vuelo a Puerto Iguazú y tarde en el Hito Tres Fronteras.'], ['Lado argentino', 'Circuitos superior e inferior y la Garganta del Diablo.'], ['Lado brasileño', 'Vista panorámica de los saltos y Parque das Aves.'], ['Selva misionera', 'Minas de Wanda y la Aripuca, con almuerzo regional.'], ['Regreso', 'Mañana libre y vuelo a Buenos Aires.']])
  },
  {
    id: 'V-104', nombre: 'Río de Janeiro', destino: 'Río de Janeiro', pais: 'Brasil', region: 'internacional',
    categorias: ['playas', 'familias'], salida: '2027-01-23', regreso: '2027-01-30', precio: 1150, cupos: 30,
    imagen: 'rio-de-janeiro', galeria: ['rio-de-janeiro', 'caribe-atardecer'], estado: 'en_venta', destacado: false,
    resumen: 'Playas, samba y la vista más famosa de Sudamérica, en pleno verano carioca.',
    transporte: 'Aéreo directo Buenos Aires – Río de Janeiro', alojamiento: 'Hotel 4★ en Copacabana, con desayuno',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '7 noches de alojamiento con desayuno', 'City tour con Cristo Redentor', asistencia],
    noIncluye: ['Comidas no mencionadas', 'Excursiones opcionales'],
    itinerario: T([['Llegada', 'Vuelo y traslado al hotel en Copacabana.'], ['City tour', 'Cristo Redentor, Selarón y el centro histórico.'], ['Pan de Azúcar', 'Teleférico y tarde en Urca.'], ['Playas', 'Ipanema y Leblon a tu ritmo.'], ['Búzios (opcional)', 'Excursión de día completo a la península.'], ['Día libre', 'Compras y descanso.'], ['Jardín Botánico', 'Paseo por Lagoa y el Jardín Botánico.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-105', nombre: 'Machu Picchu y Valle Sagrado', destino: 'Cusco y Machu Picchu', pais: 'Perú', region: 'internacional',
    categorias: ['aventura', 'cultura'], salida: '2027-04-08', regreso: '2027-04-15', precio: 1890, cupos: 20,
    imagen: 'machu-picchu', galeria: ['machu-picchu', 'machu-picchu-niebla', 'montanas-bosque'], estado: 'ultimos_lugares', destacado: true,
    resumen: 'La ciudadela inca al amanecer, el Valle Sagrado y la magia de Cusco.',
    transporte: 'Aéreo Buenos Aires – Lima – Cusco + tren a Aguas Calientes', alojamiento: 'Hoteles 3★ y 4★ con desayuno',
    incluye: ['Pasajes aéreos con equipaje', 'Tren Vistadome ida y vuelta', '7 noches de alojamiento con desayuno', 'Entrada y visita guiada a Machu Picchu', 'Excursión al Valle Sagrado con almuerzo', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Tasas de aeropuerto locales', 'Comidas no mencionadas', 'Subida a Huayna Picchu'],
    itinerario: T([['Llegada a Cusco', 'Vuelo y tarde de aclimatación.'], ['Cusco histórico', 'Plaza de Armas, Qorikancha y Sacsayhuamán.'], ['Valle Sagrado', 'Pisac, almuerzo andino y Ollantaytambo.'], ['Tren a Aguas Calientes', 'Viaje panorámico en tren Vistadome.'], ['Machu Picchu', 'Visita guiada a la ciudadela al amanecer.'], ['Regreso a Cusco', 'Tren de regreso y tarde libre.'], ['Montaña de Colores (opcional)', 'Excursión de día completo.'], ['Vuelta a casa', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-106', nombre: 'Caribe mexicano todo incluido', destino: 'Riviera Maya', pais: 'México', region: 'internacional',
    categorias: ['playas', 'lunas-de-miel', 'familias'], salida: '2027-05-15', regreso: '2027-05-23', precio: 2150, cupos: 30,
    imagen: 'caribe-playa', galeria: ['caribe-playa', 'caribe-lanchas', 'caribe-atardecer', 'resort-piscina'], estado: 'en_venta', destacado: true,
    resumen: 'Ocho noches de mar turquesa en un resort todo incluido frente a la playa.',
    transporte: 'Aéreo Buenos Aires – Cancún con equipaje', alojamiento: 'Resort 5★ todo incluido en Playa del Carmen',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '8 noches con régimen todo incluido', 'Excursión a Tulum y cenote', asistencia],
    noIncluye: ['Excursiones opcionales', 'Impuesto de saneamiento ambiental', 'Propinas'],
    itinerario: T([['Llegada', 'Vuelo a Cancún y traslado al resort.'], ['Playa', 'Día libre en el resort.'], ['Tulum', 'Ruinas mayas frente al mar y baño en cenote.'], ['Isla Mujeres (opcional)', 'Navegación en catamarán.'], ['Día libre', 'Spa, piscinas y playa.'], ['Xcaret (opcional)', 'Parque ecoarqueológico.'], ['Playa del Carmen', 'Paseo por la Quinta Avenida.'], ['Día libre', 'Último día de playa.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-107', nombre: 'Italia clásica', destino: 'Roma, Florencia y Venecia', pais: 'Italia', region: 'internacional',
    categorias: ['cultura'], salida: '2027-06-05', regreso: '2027-06-19', precio: 4290, cupos: 24,
    imagen: 'roma-coliseo', galeria: ['roma-coliseo', 'roma-coliseo-detalle', 'venecia', 'viajera-callejon'], estado: 'en_venta', destacado: true,
    resumen: 'Catorce días entre el Coliseo, el Renacimiento florentino y los canales de Venecia.',
    transporte: 'Aéreo Buenos Aires – Roma / Venecia – Buenos Aires + trenes de alta velocidad', alojamiento: 'Hoteles 4★ céntricos con desayuno',
    incluye: ['Pasajes aéreos con equipaje', 'Trenes Roma – Florencia – Venecia', '13 noches con desayuno', 'Visitas guiadas en las tres ciudades', 'Entrada al Coliseo y a los Museos Vaticanos', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Tasas turísticas municipales', 'Comidas no mencionadas', 'Paseo en góndola'],
    itinerario: T([['Salida', 'Vuelo nocturno a Roma.'], ['Roma', 'Llegada y paseo por Trastevere.'], ['Roma antigua', 'Coliseo, Foro Romano y Palatino.'], ['Vaticano', 'Museos Vaticanos, Capilla Sixtina y San Pedro.'], ['Roma barroca', 'Fontana di Trevi, Panteón y Plaza Navona.'], ['Rumbo a Florencia', 'Tren de alta velocidad.'], ['Florencia', 'Duomo, Ponte Vecchio y Galería Uffizi.'], ['Toscana', 'Siena y San Gimignano.'], ['Día libre', 'Florencia a tu ritmo.'], ['Rumbo a Venecia', 'Tren y paseo por el Gran Canal.'], ['Venecia', 'San Marcos y el Palacio Ducal.'], ['Islas', 'Murano y Burano.'], ['Día libre', 'Últimas compras.'], ['Regreso', 'Vuelo a Buenos Aires.'], ['Llegada', 'Arribo a Buenos Aires.']])
  },
  {
    id: 'V-108', nombre: 'París esencial', destino: 'París', pais: 'Francia', region: 'internacional',
    categorias: ['cultura', 'lunas-de-miel'], salida: '2027-09-11', regreso: '2027-09-18', precio: 3150, cupos: 20,
    imagen: 'paris-torre', galeria: ['paris-torre', 'paris-puente'], estado: 'en_venta', destacado: false,
    resumen: 'Una semana en la Ciudad Luz: museos, barrios con encanto y el Sena al atardecer.',
    transporte: 'Aéreo Buenos Aires – París con equipaje', alojamiento: 'Hotel 4★ en Saint-Germain, con desayuno',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '7 noches con desayuno', 'Crucero por el Sena', 'Entrada al Louvre con guía', asistencia],
    noIncluye: ['Subida a la Torre Eiffel', 'Excursión a Versalles (opcional)', 'Comidas no mencionadas'],
    itinerario: T([['Llegada', 'Traslado y paseo por Saint-Germain.'], ['Clásicos', 'Torre Eiffel, Trocadero y Campos Elíseos.'], ['Louvre', 'Visita guiada y Jardín de las Tullerías.'], ['Montmartre', 'Sacré-Cœur y el barrio de los artistas.'], ['Versalles (opcional)', 'Palacio y jardines.'], ['Le Marais', 'Barrio histórico y crucero por el Sena.'], ['Día libre', 'Compras y museos.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-109', nombre: 'Islas griegas: Atenas y Santorini', destino: 'Atenas y Santorini', pais: 'Grecia', region: 'internacional',
    categorias: ['playas', 'cultura', 'lunas-de-miel'], salida: '2027-09-25', regreso: '2027-10-05', precio: 3890, cupos: 20,
    imagen: 'santorini-oia', galeria: ['santorini-oia', 'santorini-mar'], estado: 'en_venta', destacado: true,
    resumen: 'La Acrópolis, casas blancas sobre el Egeo y los atardeceres de Oia.',
    transporte: 'Aéreo Buenos Aires – Atenas + ferry a Santorini', alojamiento: 'Hotel 4★ en Atenas y hotel boutique en Santorini',
    incluye: ['Pasajes aéreos con equipaje', 'Ferry Atenas – Santorini', '10 noches con desayuno', 'Visita guiada a la Acrópolis', 'Navegación por la caldera con cena', asistencia],
    noIncluye: ['Tasas turísticas', 'Comidas no mencionadas'],
    itinerario: T([['Salida', 'Vuelo a Atenas.'], ['Atenas', 'Llegada y barrio de Plaka.'], ['Acrópolis', 'Visita guiada y Museo de la Acrópolis.'], ['Cabo Sunión', 'Templo de Poseidón al atardecer.'], ['Rumbo a Santorini', 'Ferry por el Egeo.'], ['Fira', 'Paseo por la capital de la isla.'], ['Caldera', 'Navegación con cena a bordo.'], ['Playas', 'Playa Roja y Kamari.'], ['Oia', 'Atardecer más famoso del mundo.'], ['Día libre', 'Descanso en la isla.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-110', nombre: 'Turquía y Capadocia', destino: 'Estambul y Capadocia', pais: 'Turquía', region: 'internacional',
    categorias: ['cultura', 'aventura'], salida: '2027-10-16', regreso: '2027-10-27', precio: 3490, cupos: 24,
    imagen: 'capadocia', galeria: ['capadocia', 'viajera-callejon'], estado: 'en_venta', destacado: false,
    resumen: 'Bazares de Estambul y un amanecer en globo sobre las chimeneas de hadas.',
    transporte: 'Aéreo Buenos Aires – Estambul + vuelo interno a Capadocia', alojamiento: 'Hotel 4★ en Estambul y hotel cueva en Capadocia',
    incluye: ['Pasajes aéreos con equipaje', '11 noches con desayuno', 'Visitas guiadas en Estambul', 'Crucero por el Bósforo', 'Excursiones en Capadocia', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Vuelo en globo (opcional)', 'Comidas no mencionadas'],
    itinerario: T([['Salida', 'Vuelo a Estambul.'], ['Estambul', 'Llegada y paseo por Sultanahmet.'], ['Mezquitas', 'Santa Sofía y Mezquita Azul.'], ['Bazares', 'Gran Bazar y Bazar de las Especias.'], ['Bósforo', 'Crucero entre Europa y Asia.'], ['Rumbo a Capadocia', 'Vuelo interno.'], ['Globos (opcional)', 'Vuelo al amanecer.'], ['Ciudades subterráneas', 'Derinkuyu y valle de Göreme.'], ['Valles', 'Trekking por los valles Rosa y Rojo.'], ['Regreso a Estambul', 'Tarde libre.'], ['Día libre', 'Últimas compras.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-111', nombre: 'Bali y Tailandia', destino: 'Bali, Bangkok y Phuket', pais: 'Indonesia y Tailandia', region: 'internacional',
    categorias: ['playas', 'aventura', 'lunas-de-miel'], salida: '2027-11-06', regreso: '2027-11-21', precio: 4590, cupos: 18,
    imagen: 'bali-templo', galeria: ['bali-templo', 'tailandia-bahia', 'resort-piscina'], estado: 'en_venta', destacado: false,
    resumen: 'Templos, arrozales y playas de postal en el sudeste asiático.',
    transporte: 'Aéreos internacionales e internos con equipaje', alojamiento: 'Hoteles 4★ y resort en Phuket',
    incluye: ['Pasajes aéreos con equipaje', '15 noches con desayuno', 'Excursión a las islas Phi Phi', 'Templos de Bali con guía', asistencia],
    noIncluye: ['Visados', 'Comidas no mencionadas'],
    itinerario: T([['Salida', 'Vuelo a Bangkok.'], ['Bangkok', 'Llegada.'], ['Templos', 'Gran Palacio y Wat Pho.'], ['Mercados', 'Mercado flotante.'], ['Rumbo a Phuket', 'Vuelo interno.'], ['Phi Phi', 'Navegación por las islas.'], ['Playas', 'Día libre.'], ['Rumbo a Bali', 'Vuelo a Denpasar.'], ['Ubud', 'Arrozales y bosque de monos.'], ['Templos', 'Tanah Lot al atardecer.'], ['Playas de Bali', 'Uluwatu.'], ['Día libre', 'Descanso.'], ['Día libre', 'Spa balinés.'], ['Regreso', 'Vuelo de regreso.'], ['Escala', 'Conexión.'], ['Llegada', 'Arribo a Buenos Aires.']])
  },
  {
    id: 'V-112', nombre: 'Maldivas, luna de miel', destino: 'Maldivas', pais: 'Maldivas', region: 'internacional',
    categorias: ['playas', 'lunas-de-miel'], salida: '2027-08-21', regreso: '2027-08-29', precio: 5290, cupos: 12,
    imagen: 'maldivas', galeria: ['maldivas', 'resort-piscina'], estado: 'en_venta', destacado: false,
    resumen: 'Villas sobre el agua, arrecifes de coral y la tranquilidad del océano Índico.',
    transporte: 'Aéreo Buenos Aires – Malé + hidroavión', alojamiento: 'Resort 5★ en villa sobre el agua, pensión completa',
    incluye: ['Pasajes aéreos con equipaje', 'Traslado en hidroavión', '8 noches en villa sobre el agua', 'Pensión completa', 'Cena romántica en la playa', asistencia],
    noIncluye: ['Buceo y excursiones opcionales', 'Bebidas premium'],
    itinerario: T([['Salida', 'Vuelo a Malé.'], ['Llegada', 'Hidroavión al resort.'], ['Arrecife', 'Snorkel guiado.'], ['Día libre', 'Descanso en la villa.'], ['Delfines', 'Navegación al atardecer.'], ['Spa', 'Día de relax.'], ['Isla desierta', 'Picnic privado.'], ['Día libre', 'Último día.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-113', nombre: 'Dolomitas y lagos del norte de Italia', destino: 'Dolomitas y Lago di Braies', pais: 'Italia', region: 'internacional',
    categorias: ['aventura', 'naturaleza'], salida: '2027-07-03', regreso: '2027-07-12', precio: 3690, cupos: 16,
    imagen: 'dolomitas-lago', galeria: ['dolomitas-lago', 'dolomitas-bote', 'grupo-amigos', 'alpes-nubes'], estado: 'en_venta', destacado: false,
    resumen: 'Senderos de altura, lagos turquesa y pueblos alpinos en pleno verano europeo.',
    transporte: 'Aéreo Buenos Aires – Venecia + minibús privado', alojamiento: 'Hoteles de montaña 4★ con media pensión',
    incluye: ['Pasajes aéreos con equipaje', 'Minibús privado', '9 noches con media pensión', 'Trekkings guiados', 'Paseo en bote por el Lago di Braies', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Teleféricos', 'Almuerzos'],
    itinerario: T([['Salida', 'Vuelo a Venecia.'], ['Llegada', 'Traslado a Cortina d’Ampezzo.'], ['Tre Cime', 'Trekking a las Tres Cimas.'], ['Lago di Braies', 'Paseo en bote y sendero perimetral.'], ['Val Gardena', 'Pueblos alpinos.'], ['Seceda', 'Teleférico y crestas.'], ['Día libre', 'Descanso.'], ['Lago de Garda', 'Pueblos lacustres.'], ['Verona', 'Ciudad de Romeo y Julieta.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-114', nombre: 'Ruta del Oeste de Estados Unidos', destino: 'California, Nevada y Arizona', pais: 'Estados Unidos', region: 'internacional',
    categorias: ['aventura', 'naturaleza'], salida: '2027-10-02', regreso: '2027-10-14', precio: 4190, cupos: 16,
    imagen: 'oeste-ruta', galeria: ['oeste-ruta', 'big-sur', 'hero-ruta-van'], estado: 'en_venta', destacado: true,
    resumen: 'Un road trip en motorhome por parques nacionales, desiertos y la costa del Pacífico.',
    transporte: 'Aéreo Buenos Aires – Los Ángeles + motorhome con conductor', alojamiento: 'Motorhome y hoteles 3★ en ciudades',
    incluye: ['Pasajes aéreos con equipaje', 'Motorhome con conductor y combustible', '12 noches', 'Entradas a parques nacionales', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Comidas', 'Excursiones en helicóptero'],
    itinerario: T([['Salida', 'Vuelo a Los Ángeles.'], ['Los Ángeles', 'Hollywood y Santa Mónica.'], ['Big Sur', 'Ruta 1 por la costa.'], ['San Francisco', 'Golden Gate.'], ['Yosemite', 'Parque nacional.'], ['Death Valley', 'Desierto.'], ['Las Vegas', 'Noche en el Strip.'], ['Zion', 'Cañones.'], ['Monument Valley', 'Paisaje del western.'], ['Gran Cañón', 'Atardecer en el borde sur.'], ['Ruta 66', 'Pueblos históricos.'], ['Los Ángeles', 'Día libre.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-103', nombre: 'Bariloche y los Siete Lagos', destino: 'San Carlos de Bariloche', pais: 'Argentina', provincia: 'Río Negro', region: 'nacional',
    categorias: ['naturaleza', 'familias'], salida: '2027-07-24', regreso: '2027-07-31', precio: 935000, cupos: 40,
    imagen: 'nahuel-huapi', galeria: ['nahuel-huapi', 'bariloche-lagos', 'alpes-nubes'], estado: 'en_venta', destacado: true,
    resumen: 'Vacaciones de invierno entre lagos, chocolate y nieve en el Cerro Catedral.',
    transporte: aereoNac, alojamiento: 'Hotel 4★ con vista al lago Nahuel Huapi, media pensión',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '7 noches con media pensión', 'Circuito Chico', 'Ruta de los Siete Lagos hasta San Martín de los Andes', 'Excursión al Cerro Catedral', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Pases de esquí y alquiler de equipos', 'Almuerzos'],
    itinerario: T([['Llegada', 'Vuelo y paseo por el Centro Cívico.'], ['Circuito Chico', 'Llao Llao y Punto Panorámico.'], ['Cerro Catedral', 'Día en la nieve.'], ['Siete Lagos', 'Hasta San Martín de los Andes.'], ['Isla Victoria', 'Navegación y Bosque de Arrayanes.'], ['Cerro Otto', 'Teleférico y confitería giratoria.'], ['Día libre', 'Chocolaterías y compras.'], ['Regreso', 'Vuelo a Buenos Aires.']])
  },
  {
    id: 'V-115', nombre: 'Mar del Plata: escapada de verano', destino: 'Mar del Plata', pais: 'Argentina', provincia: 'Buenos Aires', region: 'nacional',
    categorias: ['playas', 'escapadas', 'familias'], salida: '2026-12-18', regreso: '2026-12-21', precio: 320000, cupos: 40,
    imagen: 'mar-del-plata', galeria: ['mar-del-plata', 'mar-del-plata-costanera'], estado: 'en_venta', destacado: true,
    resumen: 'Tres noches frente al mar para arrancar el verano: playa, puerto, alfajores y atardeceres en la costanera.',
    transporte: 'Bus semicama desde Buenos Aires ida y vuelta', alojamiento: 'Hotel 3★ a dos cuadras de Playa Bristol, con desayuno',
    incluye: ['Bus semicama ida y vuelta', '3 noches de alojamiento con desayuno', 'City tour por la ciudad y el puerto', 'Cena de bienvenida', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Almuerzos y cenas no mencionados', 'Carpa o sombrilla en el balneario', 'Excursiones opcionales'],
    itinerario: T([['Salida', 'Encuentro en la terminal y viaje nocturno a Mar del Plata.'], ['Playa Bristol', 'Mañana de playa y paseo por la Rambla y el Casino.'], ['Puerto y lobos marinos', 'City tour, Banquina de Pescadores y cena de bienvenida.'], ['Regreso', 'Mañana libre y viaje de vuelta a Buenos Aires.']])
  },
  {
    id: 'V-116', nombre: 'Mendoza: vinos y montaña', destino: 'Mendoza', pais: 'Argentina', provincia: 'Mendoza', region: 'nacional',
    categorias: ['escapadas', 'naturaleza'], salida: '2027-03-04', regreso: '2027-03-08', precio: 690000, cupos: 25,
    imagen: 'mendoza-vinedos', galeria: ['mendoza-vinedos', 'mendoza-andes'], estado: 'en_venta', destacado: true,
    resumen: 'La Fiesta de la Vendimia, bodegas de Luján de Cuyo y un día de alta montaña frente al Aconcagua.',
    transporte: aereoNac, alojamiento: 'Hotel 4★ en el centro de Mendoza, con desayuno',
    incluye: ['Pasaje aéreo con equipaje', 'Traslados', '4 noches de alojamiento con desayuno', 'Visita a dos bodegas con degustación', 'Excursión de alta montaña hasta Puente del Inca', 'Ubicación para el Acto Central de la Vendimia', asistencia, 'Coordinador de WithYou'],
    noIncluye: ['Almuerzos y cenas no mencionados', 'Cabalgata opcional', 'Propinas'],
    itinerario: T([['Llegada', 'Vuelo a Mendoza, traslado y paseo por la Plaza Independencia.'], ['Ruta del vino', 'Bodegas de Luján de Cuyo con degustación y almuerzo opcional.'], ['Alta montaña', 'Potrerillos, Uspallata, Puente del Inca y mirador del Aconcagua.'], ['Vendimia', 'Día libre y por la noche el Acto Central en el teatro griego.'], ['Regreso', 'Mañana libre y vuelo a Buenos Aires.']])
  }
];

// Estados del viaje: borrador, publicado, suspendido o finalizado. «Completo» y «últimos lugares» se calculan con los cupos.
const INSCRIPCIONES_CERRADAS = ['V-099'];
const SUSPENDIDOS = ['V-112'];
const estadoViaje = (v) => (SUSPENDIDOS.includes(v.id) ? 'suspendido' : ['en_venta', 'ultimos_lugares', 'agotado'].includes(v.estado) ? 'publicado' : v.estado);
const monedaDe = (v) => (v.region === 'nacional' ? 'ARS' : 'USD');

const nochesEntre = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const viajes = viajesBase.map((v) => {
  const base = viajesBase.find((x) => x.nombre === v.nombre && x.itinerario) || {};
  const full = { ...base, ...v };
  return {
    id: v.id,
    slug: sinAcentos(v.nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + v.salida.slice(0, 7),
    nombre: v.nombre, destino: v.destino, pais: v.pais, provincia: v.provincia || '', region: v.region,
    categorias: v.categorias, fechaSalida: v.salida, fechaRegreso: v.regreso, noches: nochesEntre(v.salida, v.regreso),
    precio: v.precio, moneda: monedaDe(v), cupos: v.cupos, inscripcionesAbiertas: !INSCRIPCIONES_CERRADAS.includes(v.id),
    transporte: full.transporte || aereoNac, alojamiento: full.alojamiento || '',
    incluye: full.incluye || [], noIncluye: full.noIncluye || [], itinerario: full.itinerario || [],
    resumen: full.resumen || '', descripcion: full.resumen ? full.resumen + ' Salida grupal con coordinación de WithYou desde Buenos Aires.' : '',
    imagen: v.imagen, galeria: v.galeria, estado: estadoViaje(v), destacado: v.destacado, observaciones: '',
    modalidad: 'turismo', evento: null, puntosEncuentro: [], regreso: null, entrada: null, diasLimitePago: null, cronograma: [],
    condiciones: 'Precio por persona en base doble, expresado en ' + (monedaDe(v) === 'ARS' ? 'pesos argentinos' : 'dólares estadounidenses') + '. Reservá con una seña del 30 %; el saldo se abona en cuotas mensuales hasta 30 días antes de la salida. Tarifas sujetas a disponibilidad al momento de confirmar.'
  };
});

// ---------- pasajeros ----------
const nombresF = ['María', 'Lucía', 'Sofía', 'Valentina', 'Camila', 'Florencia', 'Julieta', 'Agustina', 'Carolina', 'Paula', 'Mariana', 'Laura', 'Silvia', 'Graciela', 'Natalia', 'Romina', 'Daniela', 'Verónica', 'Gabriela', 'Lorena'];
const nombresM = ['Juan', 'Martín', 'Lucas', 'Matías', 'Santiago', 'Nicolás', 'Diego', 'Pablo', 'Federico', 'Andrés', 'Gustavo', 'Hernán', 'Sebastián', 'Facundo', 'Ignacio', 'Tomás', 'Leandro', 'Ricardo', 'Marcelo', 'Gonzalo'];
const apellidos = ['González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'Gómez', 'Sánchez', 'Romero', 'Díaz', 'Álvarez', 'Torres', 'Ruiz', 'Ramírez', 'Flores', 'Acosta', 'Benítez', 'Medina', 'Herrera', 'Suárez', 'Aguirre', 'Giménez', 'Molina', 'Castro', 'Ortiz', 'Silva', 'Ríos', 'Navarro', 'Vega', 'Paz'];
const localidades = [['CABA', 'Buenos Aires'], ['La Plata', 'Buenos Aires'], ['Quilmes', 'Buenos Aires'], ['Vicente López', 'Buenos Aires'], ['Morón', 'Buenos Aires'], ['Rosario', 'Santa Fe'], ['Córdoba', 'Córdoba'], ['Mar del Plata', 'Buenos Aires'], ['San Isidro', 'Buenos Aires'], ['Lanús', 'Buenos Aires']];
const calles = ['Av. Rivadavia', 'Av. Corrientes', 'Calle 7', 'San Martín', 'Belgrano', 'Mitre', 'Av. Cabildo', 'Sarmiento', 'Moreno', 'Av. Libertador'];
const vinculos = ['Madre', 'Padre', 'Pareja', 'Hermano/a', 'Hijo/a', 'Amigo/a'];

const pasajeros = [];
const nuevoPasajero = (nombre, apellido, extra = {}) => {
  const n = pasajeros.length + 1;
  const [loc, prov] = elegir(localidades);
  const anio = entre(1955, 2002);
  const p = {
    id: 'P-' + pad(n, 4), nombre, apellido,
    dni: String(entre(14, 44)) + '.' + pad(entre(0, 999)) + '.' + pad(entre(0, 999)),
    fechaNacimiento: `${anio}-${pad(entre(1, 12), 2)}-${pad(entre(1, 28), 2)}`,
    telefono: `11 ${entre(4, 6)}${pad(entre(0, 999))}-${pad(entre(0, 9999), 4)}`,
    email: `${sinAcentos(nombre).toLowerCase()}.${sinAcentos(apellido).toLowerCase().replace(/\s/g, '')}${n}@ejemplo.com`,
    domicilio: `${elegir(calles)} ${entre(100, 4999)}`, localidad: loc, provincia: prov,
    contactoEmergencia: { nombre: `${elegir(azar() < 0.5 ? nombresF : nombresM)} ${apellido}`, telefono: `11 ${entre(4, 6)}${pad(entre(0, 999))}-${pad(entre(0, 9999), 4)}`, vinculo: elegir(vinculos) },
    observaciones: '', fechaAlta: sumarDias('2026-03-01', entre(0, 260)), estado: 'interesado'
  };
  Object.assign(p, extra);
  pasajeros.push(p);
  return p;
};

// pasajeros de las cuentas de demostración
const juan = nuevoPasajero('Juan', 'Pérez', { dni: '30.456.789', fechaNacimiento: '1983-05-14', telefono: '11 5123-4567', email: 'juan.perez@ejemplo.com', domicilio: 'Av. Cabildo 2150, 4.º B', localidad: 'CABA', provincia: 'Buenos Aires', contactoEmergencia: { nombre: 'Laura Pérez', telefono: '11 5987-6543', vinculo: 'Pareja' }, observaciones: 'Prefiere asiento de pasillo.', fechaAlta: '2026-04-02' });
const maria = nuevoPasajero('María', 'González', { dni: '34.112.908', fechaNacimiento: '1989-10-03', telefono: '11 6234-1188', email: 'maria.gonzalez@ejemplo.com', domicilio: 'Calle 7 1234', localidad: 'La Plata', provincia: 'Buenos Aires', contactoEmergencia: { nombre: 'Ana González', telefono: '221 455-2210', vinculo: 'Madre' }, observaciones: 'Vegetariana.', fechaAlta: '2026-05-19' });

for (let i = 0; i < 148; i++) {
  const mujer = azar() < 0.55;
  nuevoPasajero(elegir(mujer ? nombresF : nombresM), elegir(apellidos));
}

// ---------- reservas, cuotas, pagos ----------
const reservas = [], cuotas = [], pagos = [], documentos = [];
const medios = ['Transferencia', 'Transferencia', 'Tarjeta de crédito', 'Efectivo', 'Mercado Pago'];
let nR = 0, nC = 0, nPg = 0, nD = 0;

function planDeCuotas(reserva, viaje, nCuotas) {
  const m = viaje.moneda === 'ARS' ? 1000 : 10;
  const senia = redondear(reserva.importe * 0.3, m);
  const lista = [{ numero: 0, concepto: 'Seña', vencimiento: reserva.fecha, importe: senia }];
  const resto = reserva.importe - senia;
  const limite = sumarDias(viaje.fechaSalida, -(Number.isInteger(viaje.diasLimitePago) ? viaje.diasLimitePago : 30));
  let n = Math.max(1, nCuotas);
  // las cuotas mensuales empiezan un mes después de la reserva y terminan antes del límite
  const fechas = [];
  for (let i = 1; i <= n; i++) { const f = sumarMeses(reserva.fecha, i); if (f <= limite) fechas.push(f); }
  if (!fechas.length) { const tope = sumarDias(viaje.fechaSalida, -1); let f = limite > reserva.fecha ? limite : sumarDias(reserva.fecha, 7); if (f > tope) f = tope; if (f < reserva.fecha) f = reserva.fecha; fechas.push(f); }
  const cada = redondear(resto / fechas.length, m);
  fechas.forEach((f, i) => lista.push({ numero: i + 1, concepto: `Cuota ${i + 1} de ${fechas.length}`, vencimiento: f, importe: i === fechas.length - 1 ? resto - cada * (fechas.length - 1) : cada }));
  return lista.map((c) => ({ id: 'Q-' + pad(++nC, 4), reservaId: reserva.id, ...c }));
}

// Plan fijo (escenarios de la demostración): seña + N cuotas iguales desde una fecha
function planFijo(reserva, { senia, cuota, n, primera }) {
  const lista = [{ numero: 0, concepto: 'Seña', vencimiento: reserva.fecha, importe: senia }];
  for (let i = 0; i < n; i++) lista.push({ numero: i + 1, concepto: `Cuota ${i + 1} de ${n}`, vencimiento: sumarMeses(primera, i), importe: cuota });
  return lista.map((c) => ({ id: 'Q-' + pad(++nC, 4), reservaId: reserva.id, ...c }));
}

function crearReserva(pasajero, viaje, opciones = {}) {
  const estado = opciones.estado || 'confirmado';
  const finalizado = viaje.estado === 'finalizado';
  const fechaRes = opciones.fecha || sumarDias(finalizado ? sumarDias(viaje.fechaSalida, -150) : HOY, finalizado ? entre(0, 60) : -entre(5, 150));
  const importe = viaje.precio * (opciones.personas || 1);
  const r = { id: 'R-' + pad(++nR, 4), pasajeroId: pasajero.id, viajeId: viaje.id, fecha: fechaRes, importe, moneda: viaje.moneda, estado, plan: { senia: 30, cuotas: 0 }, observaciones: opciones.observaciones || '' };
  reservas.push(r);
  if (['pre_reservado', 'confirmado'].includes(estado)) {
    const meses = Math.max(1, Math.min(6, Math.floor(nochesEntre(fechaRes, viaje.fechaSalida) / 30) - 1));
    const qs = opciones.planFijo ? planFijo(r, opciones.planFijo) : planDeCuotas(r, viaje, meses); r.plan.cuotas = qs.length - 1; cuotas.push(...qs);
    // perfil de pago: al día, atrasado o completo
    const perfil = opciones.perfil || (finalizado ? 'completo' : elegir(['al_dia', 'al_dia', 'al_dia', 'atrasado', 'adelantado']));
    for (const q of qs) {
      let paga = false;
      if (perfil === 'completo') paga = true;
      else if (perfil === 'solo_senia') paga = q.numero === 0;
      else if (q.vencimiento <= HOY) paga = perfil !== 'atrasado' || q.numero === 0 || azar() < 0.4;
      else if (perfil === 'adelantado') paga = azar() < 0.5 && q.numero <= 2;
      if (estado === 'pre_reservado' && q.numero > 0) paga = false;
      if (paga) {
        const f = q.vencimiento > HOY ? sumarDias(HOY, -entre(1, 10)) : sumarDias(q.vencimiento, -entre(0, 4));
        pagos.push({ id: 'PG-' + pad(++nPg, 4), reservaId: r.id, cuotaId: q.id, fecha: f < fechaRes ? fechaRes : f, importe: q.importe, medio: elegir(medios), comprobante: 'CMP-' + entre(100000, 999999), observaciones: q.numero === 0 ? 'Seña' : q.concepto });
      }
    }
    // documentación (las salidas para menores tienen sus propios requisitos: se cargan aparte)
    if (opciones.docs !== false) {
    const internacional = viaje.region === 'internacional';
    const tipoId = internacional ? 'Pasaporte' : 'DNI';
    const estadosDoc = finalizado ? ['verificada'] : ['pendiente', 'solicitada', 'recibida', 'observada', 'verificada', 'verificada'];
    const limite = opciones.docLimite || sumarDias(viaje.fechaSalida, -(Number.isInteger(viaje.diasLimitePago) ? viaje.diasLimitePago : 30));
    const estadoId = opciones.docEstado || elegir(estadosDoc);
    documentos.push({ id: 'D-' + pad(++nD, 4), pasajeroId: pasajero.id, reservaId: r.id, tipo: tipoId, estado: estadoId, fechaLimite: limite, vencimiento: internacional ? sumarMeses(viaje.fechaRegreso, entre(-4, 60)) : null, actualizado: hastaHoy(sumarDias(fechaRes, entre(1, 20))), observaciones: estadoId === 'observada' ? 'La imagen enviada es ilegible: hay que volver a enviarla.' : '' });
    documentos.push({ id: 'D-' + pad(++nD, 4), pasajeroId: pasajero.id, reservaId: r.id, tipo: 'Comprobante de seña', estado: 'verificada', fechaLimite: null, vencimiento: null, actualizado: fechaRes, observaciones: '' });
    if (internacional && azar() < 0.3) documentos.push({ id: 'D-' + pad(++nD, 4), pasajeroId: pasajero.id, reservaId: r.id, tipo: 'Documentación adicional', estado: elegir(['pendiente', 'solicitada', 'recibida']), fechaLimite: limite, vencimiento: null, actualizado: hastaHoy(sumarDias(fechaRes, 3)), observaciones: 'Certificado de vacunación (si corresponde)' });
    }
  }
  pasajero.estado = ['confirmado', 'pre_reservado'].includes(estado) ? 'confirmado' : (pasajero.estado === 'confirmado' ? 'confirmado' : 'interesado');
  return r;
}

const V = Object.fromEntries(viajes.map((v) => [v.id, v]));
// cuentas de demostración
crearReserva(juan, V['V-095'], { fecha: '2026-05-03' });
crearReserva(juan, V['V-099'], { fecha: '2026-08-20', perfil: 'al_dia', docEstado: 'verificada', observaciones: 'Viaja con su pareja (reserva aparte).' });
crearReserva(juan, V['V-107'], { fecha: '2026-11-25', estado: 'pre_reservado', perfil: 'solo_senia', docEstado: 'solicitada' });
crearReserva(maria, V['V-097'], { fecha: '2026-06-10' });
crearReserva(maria, V['V-105'], { fecha: '2026-09-02', perfil: 'atrasado', docEstado: 'pendiente', observaciones: 'Menú vegetariano solicitado.' });
crearReserva(maria, V['V-109'], { fecha: '2026-12-05', estado: 'consulta', observaciones: 'Consulta por habitación doble con su hermana.' });
// Escenario 3: cuota de $85.000 de Bariloche con vencimiento el 20/12/2026
crearReserva(juan, V['V-103'], { fecha: '2026-10-20', perfil: 'al_dia', docEstado: 'verificada', planFijo: { senia: 255000, cuota: 85000, n: 8, primera: '2026-11-20' }, observaciones: 'Vacaciones de invierno con la familia (reserva del titular).' });
// Escenario 2: documentación pendiente para Cataratas con fecha límite 20/02/2027
crearReserva(maria, V['V-102'], { fecha: '2026-12-01', perfil: 'al_dia', docEstado: 'pendiente', docLimite: '2027-02-20' });

// ocupación objetivo por viaje (reservas que ocupan lugar)
const objetivo = { 'V-115': 31, 'V-116': 8, 'V-095': 20, 'V-097': 22, 'V-099': 17, 'V-101': 15, 'V-102': 5, 'V-104': 9, 'V-105': 17, 'V-106': 11, 'V-107': 10, 'V-108': 4, 'V-109': 5, 'V-110': 3, 'V-111': 2, 'V-112': 3, 'V-113': 6, 'V-114': 5, 'V-103': 9 };
const otros = pasajeros.slice(2);
let idx = 0;
for (const v of viajes) {
  const ya = reservas.filter((r) => r.viajeId === v.id && ['pre_reservado', 'confirmado'].includes(r.estado)).length;
  for (let i = ya; i < objetivo[v.id]; i++) {
    const p = otros[idx++ % otros.length];
    if (reservas.some((r) => r.pasajeroId === p.id && r.viajeId === v.id)) continue;
    crearReserva(p, v, { estado: v.estado === 'finalizado' ? 'confirmado' : (azar() < 0.15 ? 'pre_reservado' : 'confirmado') });
  }
  // algunas reservas pendientes, en consulta o canceladas
  if (v.estado !== 'finalizado' && v.estado !== 'borrador') {
    for (let k = 0, total = entre(1, 3); k < total; k++) {
      const p = otros[idx++ % otros.length];
      if (reservas.some((r) => r.pasajeroId === p.id && r.viajeId === v.id)) continue;
      crearReserva(p, v, { estado: elegir(['consulta', 'pendiente', 'pendiente', 'cancelado']) });
    }
  }
}
// algunos pasajeros quedan inactivos (sin reservas recientes)
pasajeros.filter((p) => !reservas.some((r) => r.pasajeroId === p.id)).forEach((p, i) => { p.estado = i % 3 === 0 ? 'inactivo' : 'interesado'; });
pasajeros.filter((p) => reservas.filter((r) => r.pasajeroId === p.id).every((r) => V[r.viajeId].estado === 'finalizado')).forEach((p) => { if (reservas.some((r) => r.pasajeroId === p.id)) p.estado = 'inactivo'; });
juan.estado = 'confirmado'; maria.estado = 'confirmado';

// ---------- consultas (interesados del sitio público) ----------
const consultas = [
  { id: 'C-0001', fecha: '2026-12-10T18:42:00', nombre: 'Rocío Benítez', email: 'rocio.benitez@ejemplo.com', telefono: '11 5544-2210', viajeId: 'V-106', mensaje: '¿El precio del Caribe incluye las bebidas? Viajaríamos dos adultos y un menor.', origen: 'ficha', estado: 'nueva' },
  { id: 'C-0002', fecha: '2026-12-09T11:05:00', nombre: 'Esteban Molina', email: 'esteban.molina@ejemplo.com', telefono: '11 6677-9012', viajeId: 'V-101', mensaje: 'Quisiera saber si quedan lugares para Glaciares en febrero y si se puede pagar en 4 cuotas.', origen: 'ficha', estado: 'nueva' },
  { id: 'C-0003', fecha: '2026-12-07T20:15:00', nombre: 'Patricia Vega', email: 'patricia.vega@ejemplo.com', telefono: '341 455-7788', viajeId: null, mensaje: 'Somos un grupo de 8 amigas y buscamos un viaje para mayo. ¿Arman salidas a medida?', origen: 'contacto', estado: 'respondida' },
  { id: 'C-0004', fecha: '2026-12-02T09:30:00', nombre: 'Gonzalo Ríos', email: 'gonzalo.rios@ejemplo.com', telefono: '11 4433-1100', viajeId: 'V-112', mensaje: 'Consulta por la luna de miel en Maldivas para agosto.', origen: 'calendario', estado: 'convertida' }
];

// ---------- notificaciones ----------
const vencidas = cuotas.filter((q) => q.vencimiento < HOY && !pagos.some((p) => p.cuotaId === q.id));
const notificaciones = [
  { id: 'N-0001', para: 'admin', tipo: 'consulta', titulo: 'Nueva consulta recibida', mensaje: 'Rocío Benítez consultó por «Caribe mexicano todo incluido».', fecha: '2026-12-10T18:42:00', leida: false, enlace: 'consultas' },
  { id: 'N-0002', para: 'admin', tipo: 'viaje', titulo: 'Viaje próximo a salir', mensaje: '«Año Nuevo en Río» sale el 28/12. Revisá la documentación del grupo.', fecha: '2026-12-10T09:00:00', leida: false, enlace: 'viajes' },
  { id: 'N-0003', para: 'admin', tipo: 'pago', titulo: 'Cuotas vencidas', mensaje: `Hay ${vencidas.length} cuotas vencidas sin pagar.`, fecha: '2026-12-11T08:00:00', leida: false, enlace: 'pagos' },
  { id: 'N-0004', para: 'admin', tipo: 'documentacion', titulo: 'Documentación incompleta', mensaje: 'Pasajeros de «Machu Picchu y Valle Sagrado» con pasaporte pendiente.', fecha: '2026-12-08T10:30:00', leida: true, enlace: 'documentacion' },
  { id: 'N-0101', para: juan.id, tipo: 'viaje', titulo: '¡Falta poco para Río!', mensaje: 'Tu viaje «Año Nuevo en Río» sale el 28 de diciembre. Te enviamos los vouchers la semana próxima.', fecha: '2026-12-10T09:00:00', leida: false },
  { id: 'N-0102', para: juan.id, tipo: 'pago', titulo: 'Seña acreditada', mensaje: 'Recibimos la seña de «Italia clásica». Tu lugar quedó pre-reservado.', fecha: '2026-11-25T16:20:00', leida: true },
  { id: 'N-0103', para: juan.id, tipo: 'documentacion', titulo: 'Pasaporte para Italia', mensaje: 'Para confirmar «Italia clásica» necesitamos una copia de tu pasaporte vigente.', fecha: '2026-11-26T10:00:00', leida: false },
  { id: 'N-0201', para: maria.id, tipo: 'pago', titulo: 'Tenés una cuota vencida', mensaje: 'La cuota de «Machu Picchu y Valle Sagrado» venció. Podés abonarla por transferencia.', fecha: '2026-12-05T09:00:00', leida: false },
  { id: 'N-0202', para: maria.id, tipo: 'documentacion', titulo: 'Falta tu pasaporte', mensaje: 'Recordá enviarnos la copia de tu pasaporte para Perú.', fecha: '2026-12-01T11:00:00', leida: false },
  { id: 'N-0203', para: maria.id, tipo: 'novedad', titulo: 'Grecia te espera', mensaje: 'Recibimos tu consulta por «Islas griegas». Te contactamos en las próximas 24 h.', fecha: '2026-12-05T12:00:00', leida: true }
];

// ---------- eventos administrativos ----------
const eventos = [
  { id: 'E-0001', fecha: '2026-12-14', tipo: 'seguimiento', titulo: 'Llamar a Rocío Benítez', descripcion: 'Seguimiento de la consulta por el Caribe.', relacion: { consultaId: 'C-0001' } },
  { id: 'E-0002', fecha: '2026-12-16', tipo: 'recordatorio', titulo: 'Enviar vouchers de Río', descripcion: 'Vouchers y horarios de vuelo al grupo de Año Nuevo.', relacion: { viajeId: 'V-099' } },
  { id: 'E-0003', fecha: '2026-12-22', tipo: 'recordatorio', titulo: 'Reunión informativa Glaciares', descripcion: 'Charla virtual con los pasajeros de febrero.', relacion: { viajeId: 'V-101' } },
  { id: 'E-0004', fecha: '2027-01-05', tipo: 'seguimiento', titulo: 'Confirmar hoteles de Italia', descripcion: 'Cerrar rooming list con el operador.', relacion: { viajeId: 'V-107' } }
];

// ---------- usuarios de demostración ----------
const usuarios = [
  { usuario: 'admin', email: 'planificarmedios@gmail.com', clave: 'admin123', rol: 'admin', nombre: 'Administración WithYou' },
  { usuario: 'juan', email: juan.email, clave: 'juan123', rol: 'pasajero', nombre: 'Juan Pérez', pasajeroId: juan.id },
  { usuario: 'maria', email: maria.email, clave: 'maria123', rol: 'pasajero', nombre: 'María González', pasajeroId: maria.id }
];

// ---------- promociones ----------
const promociones = [
  { id: 'PR-001', titulo: 'Mendoza en Vendimia con 15 % de descuento', descripcion: 'Viví la Fiesta de la Vendimia con bodegas, alta montaña y el Acto Central.', imagen: 'mendoza-andes', viajeId: 'V-116', descuento: 15, inicio: '2026-12-01', fin: '2027-01-31', condiciones: 'Válido para reservas con seña abonada hasta el 31/01/2027. Cupos limitados. No acumulable con otras promociones.', estado: 'activa', textoComercial: 'Brindá en la Vendimia: reservá antes del 31 de enero y ahorrá un 15 %.', destacada: true },
  { id: 'PR-002', titulo: 'Caribe: 10 % reservando en diciembre', descripcion: 'El todo incluido de la Riviera Maya con precio especial por reserva anticipada.', imagen: 'caribe-playa', viajeId: 'V-106', descuento: 10, inicio: '2026-12-01', fin: '2026-12-31', condiciones: 'Válido para reservas confirmadas con seña hasta el 31/12/2026. Sujeto a disponibilidad.', estado: 'activa', textoComercial: 'Arena blanca y mar turquesa con 10 % menos si reservás este mes.', destacada: false },
  { id: 'PR-003', titulo: 'Preventa Islas griegas', descripcion: 'Precio de preventa para las primeras reservas de Grecia.', imagen: 'santorini-oia', viajeId: 'V-109', descuento: 8, inicio: '2026-10-01', fin: '2026-11-30', condiciones: 'Válido hasta el 30/11/2026.', estado: 'activa', textoComercial: 'Santorini y Mykonos con precio de preventa.', destacada: false },
  { id: 'PR-004', titulo: 'Bariloche en familia', descripcion: 'Descuento para grupos familiares en las vacaciones de invierno.', imagen: 'nahuel-huapi', viajeId: 'V-103', descuento: 10, inicio: '2027-02-01', fin: '2027-04-30', condiciones: 'Grupos de 4 o más integrantes de la misma familia.', estado: 'borrador', textoComercial: 'Las vacaciones de invierno en familia, con 10 % de descuento.', destacada: false }
];

// ---------- páginas del sitio (configuración por bloques del constructor visual) ----------
const seccion = (pagina, n, tipo, props) => ({ id: `${pagina}-${n}`, tipo, visible: true, props });
const PREGUNTAS = [
  { pregunta: '¿Cómo reservo mi lugar?', respuesta: 'Con una seña del 30 % del valor del viaje. Te enviamos el plan de cuotas y la documentación que vas a necesitar.' },
  { pregunta: '¿Puedo pagar en cuotas?', respuesta: 'Sí. El saldo se divide en cuotas mensuales que terminan 30 días antes de la salida. Aceptamos transferencia, tarjeta, efectivo y Mercado Pago.' },
  { pregunta: '¿Qué documentación necesito?', respuesta: 'Para viajes por Argentina, tu DNI vigente. Para viajes al exterior, pasaporte vigente y, según el destino, visado o certificados. Te avisamos qué falta.' },
  { pregunta: '¿Viajo solo o en grupo?', respuesta: 'Nuestras salidas son grupales y con coordinador. Si preferís un viaje a medida, también lo armamos.' }
];
const paginaDe = (id, titulo, ruta, secciones) => ({ id, titulo, ruta, publicada: { version: 1, fecha: HOY + 'T09:00:00', secciones }, borrador: null, versiones: [] });
const INICIO_TURISTICO = [
    seccion('inicio', 1, 'hero', { antetitulo: 'Agencia de viajes y turismo', titulo: '¡Viajemos', destacado: 'juntos!', texto: 'Salidas grupales por Argentina y el mundo, con un coordinador que te acompaña en cada paso. Reservá con una seña y pagá en cuotas.', imagen: 'fiesta-escenario', imagenTexto: 'Escenario de una fiesta electrónica de noche, con reflectores azules, humo y el público con los brazos en alto', buscador: true, cifras: true, botonViajes: true, botonConsulta: true }),
    seccion('inicio', 2, 'viajes', { antetitulo: 'Próximas salidas', titulo: 'Viajes que salen pronto', texto: 'Lugares confirmados, coordinador incluido y cupos limitados.', fuente: 'destacados', cantidad: 6, botonTodos: true, fondo: 'claro' }),
    seccion('inicio', 3, 'categorias', { antetitulo: 'Tu forma de viajar', titulo: '¿Qué viaje estás buscando?', fondo: 'suave' }),
    seccion('inicio', 4, 'destinos', { antetitulo: 'Destinos populares', titulo: 'Los lugares que más eligen nuestros viajeros', cantidad: 5, fondo: 'claro' }),
    seccion('inicio', 5, 'promociones', { antetitulo: 'Promociones', titulo: 'Oportunidades por tiempo limitado', texto: 'Descuentos vigentes sobre salidas confirmadas.', cantidad: 3, botonTodas: true, fondo: 'suave' }),
    seccion('inicio', 6, 'beneficios', { antetitulo: 'Por qué WithYou', titulo: 'Viajar con nosotros es viajar tranquilo', fondo: 'noche' }),
    seccion('inicio', 7, 'imagen_texto', { variante: 'tarjeta', imagenLado: 'izquierda', antetitulo: 'Reservá hoy', titulo: 'Tu lugar con una seña del 30 %, el resto en cuotas', texto: 'Elegí tu salida, reservá tu lugar y completá el pago mes a mes. Siempre vas a saber cuánto pagaste y cuánto te falta.', imagen: 'grupo-amigos', lista: ['Seña del 30 % para asegurar tu lugar', 'Cuotas mensuales hasta 30 días antes de salir', 'Transferencia, tarjeta o efectivo'], botones: [{ texto: 'Ver calendario de salidas', enlace: '#/sitio/calendario', estilo: 'marca', icono: 'calendar-days' }, { texto: 'Hablar con un asesor', enlace: '#/sitio/contacto', estilo: 'borde', icono: '' }], fondo: 'claro' }),
    seccion('inicio', 8, 'testimonios', { antetitulo: 'Testimonios', titulo: 'Lo que cuentan nuestros viajeros', cantidad: 6, fondo: 'suave' }),
    seccion('inicio', 9, 'galeria', { antetitulo: 'Galería', titulo: 'Momentos que se viven viajando', texto: 'Tocá una foto para verla en grande.', fondo: 'claro' }),
    seccion('inicio', 10, 'contacto_banda', { antetitulo: 'Estamos para ayudarte', titulo: '¿Tenés dudas? Escribinos y armamos tu viaje juntos.', botonConsulta: true, botonContacto: true })
];
// Portada con los eventos primero (versión 2 del inicio, desde los datos v9). La turística queda en el historial y como plantilla.
const PASOS_TRASLADO = [
  { icono: 'ticket', titulo: 'Elegí el evento', texto: 'Mirá la agenda, el horario de salida, el regreso y si la entrada está incluida.' },
  { icono: 'wallet', titulo: 'Reservá con una seña', texto: 'Asegurás tu lugar con el 30 % y el saldo lo pagás hasta 3 días antes.' },
  { icono: 'map-pin', titulo: 'Subí en tu punto', texto: 'Tres puntos de encuentro en Mar del Plata. El coordinador te espera con la lista.' },
  { icono: 'rotate-ccw', titulo: 'Volvemos juntos', texto: 'Punto de reencuentro a la salida y regreso con el mismo grupo, sin manejar.' }
];
const INICIO_EVENTOS = [
  seccion('inicio', 'e1', 'hero', { antetitulo: 'Traslados a eventos desde Mar del Plata', titulo: '¡Viajemos', destacado: 'juntos!', texto: 'Te llevamos a recitales, festivales, fiestas y partidos: salís de Mar del Plata, viajás con coordinador y volvés con el grupo. Elegí el evento y reservá tu lugar con una seña.', imagen: 'recital-manos', imagenTexto: 'Público de un recital con las manos en alto frente al escenario iluminado', buscador: true, buscadorEventos: true, cifras: 'eventos', botonEventos: true, botonConsulta: true }),
  seccion('inicio', 'e2', 'agenda', { antetitulo: 'Agenda', titulo: 'Próximos eventos con traslado', texto: 'Fecha, hora de salida, regreso y disponibilidad de cada salida desde Mar del Plata.', cantidad: 5, botonTodos: true, fondo: 'claro' }),
  seccion('inicio', 'e3', 'categorias', { antetitulo: 'Elegí tu plan', titulo: '¿A qué evento querés ir?', modalidad: 'evento', fondo: 'suave' }),
  seccion('inicio', 'e4', 'pasos', { antetitulo: 'Cómo funciona', titulo: 'Ir a un evento sin preocuparte por nada', texto: 'Del micro al escenario y de vuelta a casa, con un coordinador de WithYou todo el tiempo.', pasos: PASOS_TRASLADO, puntosTitulo: 'Puntos de encuentro en Mar del Plata', puntos: [{ lugar: 'Rotonda del Faro', detalle: 'Av. Martínez de Hoz · primera parada' }, { lugar: 'Plaza Mitre', detalle: 'Frente a la iglesia · 20 minutos después' }, { lugar: 'Terminal de Ómnibus', detalle: 'Sector charters · 40 minutos después' }], puntosNota: 'El horario exacto de cada punto figura en la página del evento y en tu cuenta.', fondo: 'noche' }),
  seccion('inicio', 'e5', 'viajes', { antetitulo: 'Destacados', titulo: 'Los eventos que se están llenando', texto: 'Cupos limitados en cada micro.', fuente: 'destacados', modalidad: 'evento', cantidad: 3, botonTodos: true, fondo: 'claro' }),
  seccion('inicio', 'e6', 'imagen_texto', { variante: 'tarjeta', imagenLado: 'derecha', antetitulo: 'Viajan tranquilos', titulo: 'Menores de edad, con sus autorizaciones y bajo la mirada del coordinador', texto: 'Si viaja un menor, te pedimos los datos del adulto responsable y la autorización que corresponda. El coordinador controla la lista al subir y al volver, y las familias reciben novedades del viaje.', imagen: 'grupo-amigos', lista: ['Adulto responsable registrado en la reserva', 'Autorización firmada antes de la salida', 'Control de presentes a la ida y a la vuelta'], botones: [{ texto: 'Hacer una consulta', enlace: '#/sitio/contacto', estilo: 'marca', icono: 'message-circle' }], fondo: 'suave' }),
  seccion('inicio', 'e7', 'viajes', { antetitulo: '¿Viajes más largos?', titulo: 'También armamos escapadas y viajes turísticos', texto: 'Salidas grupales por Argentina y el mundo, con coordinador y pago en cuotas.', fuente: 'destacados', modalidad: 'turismo', cantidad: 3, botonTodos: true, fondo: 'claro' }),
  seccion('inicio', 'e8', 'promociones', { antetitulo: 'Promociones', titulo: 'Oportunidades por tiempo limitado', texto: 'Descuentos vigentes sobre salidas confirmadas.', cantidad: 3, botonTodas: true, fondo: 'suave' }),
  seccion('inicio', 'e9', 'testimonios', { antetitulo: 'Testimonios', titulo: 'Lo que cuentan los que ya viajaron', cantidad: 6, primero: 'evento', fondo: 'claro' }),
  seccion('inicio', 'e12', 'galeria', { antetitulo: 'Galería', titulo: 'Momentos que se viven viajando', texto: 'Tocá una foto para verla en grande.', fondo: 'suave' }),
  seccion('inicio', 'e10', 'beneficios', { antetitulo: 'Por qué WithYou', titulo: 'Viajar con nosotros es viajar tranquilo', fondo: 'noche' }),
  seccion('inicio', 'e11', 'contacto_banda', { antetitulo: 'Estamos para ayudarte', titulo: '¿Querés ir a un evento que no está en la agenda? Escribinos.', botonConsulta: true, botonContacto: true })
];
const PLANTILLAS_INICIO = [
  { id: 'inicio-eventos', nombre: 'Inicio con eventos', descripcion: 'Agenda de eventos, cómo funciona el traslado y, después, los viajes turísticos.', secciones: INICIO_EVENTOS },
  { id: 'inicio-turistico', nombre: 'Inicio turístico', descripcion: 'La portada original: viajes destacados, destinos y promociones.', secciones: INICIO_TURISTICO }
];
const PAGINA_EVENTOS = paginaDe('eventos', 'Eventos', '#/sitio/eventos', [
  seccion('eventos', 1, 'portada', { antetitulo: 'Traslados a eventos', titulo: 'Próximos eventos desde Mar del Plata', texto: '{cantidad} eventos con traslado ida y vuelta y coordinador.', imagen: 'estadio-celulares' })
]);
const paginas = [
  { ...paginaDe('inicio', 'Inicio', '#/sitio', INICIO_EVENTOS), publicada: { version: 2, fecha: HOY + 'T10:00:00', secciones: INICIO_EVENTOS }, versiones: [{ version: 1, fecha: HOY + 'T09:00:00', nota: 'Portada turística original', secciones: INICIO_TURISTICO }], plantillas: PLANTILLAS_INICIO },
  PAGINA_EVENTOS,
  paginaDe('nosotros', 'Nosotros', '#/sitio/nosotros', [
    seccion('nosotros', 1, 'portada', { antetitulo: 'Nosotros', titulo: 'Somos WithYou', texto: 'Una agencia chica, con trato cercano y viajes pensados para disfrutar acompañado.', imagen: 'grupo-amigos' }),
    seccion('nosotros', 2, 'imagen_texto', { variante: 'simple', imagenLado: 'derecha', antetitulo: 'Nuestra historia', titulo: 'Viajar acompañado cambia todo', texto: 'WithYou nació de años coordinando grupos de viaje: personas que querían conocer el mundo sin preocuparse por la organización ni viajar solas. Hoy armamos salidas grupales por Argentina y el exterior, con un coordinador en cada viaje y un plan de pagos claro desde el primer día.', imagen: 'planificacion', lista: ['Grupos reducidos y coordinación permanente', 'Precios claros, sin costos ocultos', 'Atención personalizada antes, durante y después del viaje'], botones: [{ texto: 'Ver los viajes', enlace: '#/sitio/viajes', estilo: 'marca', icono: 'compass' }], fondo: 'claro' }),
    seccion('nosotros', 3, 'cifras', { titulo: 'WithYou en números', items: [{ valor: '+10', texto: 'años organizando viajes' }, { valor: '+3.000', texto: 'pasajeros acompañados' }, { valor: '40', texto: 'destinos recorridos' }, { valor: '4,9', texto: 'calificación de nuestros viajeros' }], fondo: 'suave' }),
    seccion('nosotros', 4, 'beneficios', { antetitulo: 'Cómo trabajamos', titulo: 'Lo que nos distingue', fondo: 'noche' }),
    seccion('nosotros', 5, 'imagen_texto', { variante: 'simple', imagenLado: 'izquierda', antetitulo: 'Quién te acompaña', titulo: 'Natalia, fundadora y coordinadora', texto: 'Natalia organiza cada salida como si fuera la propia: elige los hoteles, arma los itinerarios y acompaña a los grupos. Su objetivo es que cada pasajero viaje tranquilo y vuelva con ganas de repetir.', imagen: 'viajera-callejon', lista: [], botones: [{ texto: 'Escribirle a Natalia', enlace: '#/sitio/contacto', estilo: 'borde', icono: 'message-circle' }], fondo: 'claro' }),
    seccion('nosotros', 6, 'testimonios', { antetitulo: 'Testimonios', titulo: 'Lo que cuentan nuestros viajeros', cantidad: 3, fondo: 'suave' }),
    seccion('nosotros', 7, 'contacto_banda', { antetitulo: 'Estamos para ayudarte', titulo: '¿Querés viajar con nosotros? Contanos qué estás buscando.', botonConsulta: true, botonContacto: true })
  ]),
  paginaDe('viajes', 'Viajes', '#/sitio/viajes', [
    seccion('viajes', 1, 'portada', { antetitulo: 'Viajes y destinos', titulo: 'Encontrá tu próximo viaje', texto: '{cantidad} salidas programadas: eventos desde Mar del Plata y viajes por Argentina y el mundo.', imagen: 'dolomitas-bote' })
  ]),
  paginaDe('promociones', 'Promociones', '#/sitio/promociones', [
    seccion('promociones', 1, 'portada', { antetitulo: 'Promociones', titulo: 'Ofertas para viajar más', texto: 'Descuentos vigentes por tiempo limitado sobre salidas confirmadas.', imagen: 'caribe-atardecer' }),
    seccion('promociones', 2, 'promociones', { antetitulo: '', titulo: 'Promociones vigentes', texto: 'El precio con descuento se calcula sobre el valor actual de cada viaje.', cantidad: 0, botonTodas: false, fondo: 'claro' }),
    seccion('promociones', 3, 'viajes', { antetitulo: 'Más viajes', titulo: 'También te pueden interesar', texto: '', fuente: 'proximos', cantidad: 3, botonTodos: true, fondo: 'suave' }),
    seccion('promociones', 4, 'contacto_banda', { antetitulo: 'Estamos para ayudarte', titulo: '¿Querés aprovechar una promoción? Escribinos.', botonConsulta: true, botonContacto: true })
  ]),
  paginaDe('contacto', 'Contacto', '#/sitio/contacto', [
    seccion('contacto', 1, 'portada', { antetitulo: 'Contacto', titulo: 'Hablemos de tu próximo viaje', texto: 'Escribinos y un asesor te responde en menos de 24 horas hábiles.', imagen: 'planificacion' }),
    seccion('contacto', 2, 'contacto', { titulo: 'Envianos tu consulta', texto: 'Completá tus datos y contanos qué viaje te interesa.' }),
    seccion('contacto', 3, 'preguntas', { antetitulo: 'Preguntas frecuentes', titulo: 'Antes de escribirnos', items: PREGUNTAS, fondo: 'suave' })
  ])
];

// ---------- traslados a eventos (actividad principal de WithYou) ----------
// Se generan al final y con una semilla propia: así los datos turísticos anteriores no cambian.
const semillaTurismo = semilla;
const largosV2 = { viajes: viajes.length, pasajeros: pasajeros.length, reservas: reservas.length, cuotas: cuotas.length, pagos: pagos.length, documentos: documentos.length };
semilla = 20261212;
const PUNTOS_MDP = (inicio) => {
  const [h, m] = inicio.split(':').map(Number);
  const hora = (min) => { const t = h * 60 + m + min; return `${pad(Math.floor(t / 60) % 24, 2)}:${pad(t % 60, 2)}`; };
  return [
    { lugar: 'Rotonda del Faro (Av. Martínez de Hoz)', hora: hora(0) },
    { lugar: 'Plaza Mitre (frente a la iglesia)', hora: hora(20) },
    { lugar: 'Terminal de Ómnibus (sector charters)', hora: hora(40) }
  ];
};
const condicionesEvento = (entrada) => 'Precio por pasajero, ida y vuelta desde Mar del Plata, expresado en pesos argentinos. Se reserva con una seña del 30 % y el saldo se abona hasta 3 días antes de la salida. '
  + (entrada === 'incluida' ? 'La entrada al evento está incluida. ' : entrada === 'opcional' ? 'La entrada se puede sumar a la reserva o comprar por cuenta propia. ' : 'La entrada al evento no está incluida: cada pasajero la compra por su cuenta. ')
  + 'Si el evento se suspende o se reprograma, WithYou informa las opciones disponibles. Los menores de 18 años viajan con la documentación y las autorizaciones que correspondan.';
const eventosBase = [
  {
    id: 'V-117', nombre: 'Festival electrónico Costa Sur', destino: 'Ciudad de Buenos Aires', categorias: ['festivales', 'fiestas'],
    salida: '2026-12-19', regreso: '2026-12-20', precio: 65000, cupos: 45, imagen: 'festival-escenario', galeria: ['festival-escenario', 'grupo-amigos'], estado: 'publicado', destacado: true,
    evento: { nombre: 'Festival electrónico Costa Sur 2026', lugar: 'Predio Costanera Sur', hora: '18:00' }, inicio: '10:00',
    regreso2: { salida: '03:00', llegada: '08:00', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'no_incluida',
    resumen: 'Ida y vuelta en el día al festival electrónico del verano: salís de Mar del Plata a la mañana y volvés al amanecer.',
    cronograma: [['10:00', 'Salida desde Mar del Plata', 'Tres puntos de encuentro: Faro, Plaza Mitre y Terminal.'], ['12:30', 'Parada técnica', 'Estación de servicio sobre la Ruta 2.'], ['15:30', 'Llegada al predio', 'El coordinador indica dónde queda estacionado el micro.'], ['18:00', 'Comienza el festival', ''], ['03:00', 'Encuentro en el micro', 'Punto de reencuentro informado por el coordinador.'], ['08:00', 'Llegada a Mar del Plata', 'Paradas en Plaza Mitre y en la Terminal.']]
  },
  {
    id: 'V-118', nombre: 'Noche de rock en el estadio', destino: 'Ciudad de Buenos Aires', categorias: ['recitales'],
    salida: '2027-01-16', regreso: '2027-01-17', precio: 58000, cupos: 45, imagen: 'estadio-celulares', galeria: ['estadio-celulares', 'grupo-amigos'], estado: 'publicado', destacado: true,
    evento: { nombre: 'Noche de rock nacional', lugar: 'Estadio de la zona norte', hora: '21:00' }, inicio: '13:00',
    regreso2: { salida: '00:30', llegada: '05:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'opcional',
    resumen: 'Traslado al recital de rock más esperado del verano, con regreso apenas termina el show.',
    cronograma: [['13:00', 'Salida desde Mar del Plata', ''], ['15:30', 'Parada técnica', 'Estación de servicio sobre la Ruta 2.'], ['18:30', 'Llegada al estadio', 'Tiempo para ingresar con calma.'], ['21:00', 'Comienza el recital', ''], ['00:30', 'Regreso', 'El micro espera en el mismo lugar de la llegada.'], ['05:30', 'Llegada a Mar del Plata', '']]
  },
  {
    id: 'V-119', nombre: 'Festival Rock en el Río', destino: 'San Pedro', categorias: ['festivales', 'recitales'],
    salida: '2027-02-20', regreso: '2027-02-21', precio: 145000, cupos: 45, imagen: 'festival-rock-rio', galeria: ['festival-rock-rio', 'grupo-amigos'], estado: 'publicado', destacado: true,
    evento: { nombre: 'Festival Rock en el Río', lugar: 'Predio ribereño del festival', hora: '15:00' }, inicio: '07:00',
    regreso2: { salida: '02:00', llegada: '09:00', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'incluida',
    resumen: 'El festival de rock a orillas del río con la entrada incluida: un día completo de bandas y regreso al amanecer.',
    cronograma: [['07:00', 'Salida desde Mar del Plata', ''], ['10:30', 'Desayuno en ruta', 'Parada en parador de la Ruta 2.'], ['14:00', 'Llegada al predio', 'Entrega de las entradas en el micro.'], ['15:00', 'Abren las puertas', ''], ['02:00', 'Regreso', ''], ['09:00', 'Llegada a Mar del Plata', '']]
  },
  {
    id: 'V-120', nombre: 'Partido homenaje en el estadio', destino: 'Ciudad de Buenos Aires', categorias: ['deportes'],
    salida: '2027-03-27', regreso: '2027-03-27', precio: 42000, cupos: 45, imagen: 'estadio-noche', galeria: ['estadio-noche', 'grupo-amigos'], estado: 'publicado', destacado: false,
    evento: { nombre: 'Partido homenaje a las leyendas', lugar: 'Estadio de la Ciudad', hora: '15:00' }, inicio: '08:00',
    regreso2: { salida: '18:30', llegada: '23:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'no_incluida',
    resumen: 'Ida y vuelta en el día para ver el partido homenaje: salís a la mañana y estás de vuelta antes de la medianoche.',
    cronograma: [['08:00', 'Salida desde Mar del Plata', ''], ['10:30', 'Parada técnica', ''], ['13:00', 'Llegada al estadio', ''], ['15:00', 'Comienza el partido', ''], ['18:30', 'Regreso', ''], ['23:30', 'Llegada a Mar del Plata', '']]
  },
  {
    id: 'V-121', nombre: 'Recital pop en La Plata', destino: 'La Plata', categorias: ['recitales'],
    salida: '2027-04-10', regreso: '2027-04-11', precio: 52000, cupos: 45, imagen: 'recital-escenario', galeria: ['recital-escenario', 'grupo-amigos'], estado: 'publicado', destacado: true,
    evento: { nombre: 'Gira pop de otoño', lugar: 'Estadio de La Plata', hora: '21:00' }, inicio: '14:00',
    regreso2: { salida: '00:30', llegada: '04:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'no_incluida',
    resumen: 'Traslado al recital pop del otoño en La Plata, con regreso a Mar del Plata esa misma noche.',
    cronograma: [['14:00', 'Salida desde Mar del Plata', ''], ['16:30', 'Parada técnica', ''], ['18:30', 'Llegada al estadio', ''], ['21:00', 'Comienza el recital', ''], ['00:30', 'Regreso', ''], ['04:30', 'Llegada a Mar del Plata', '']]
  },
  {
    id: 'V-122', nombre: 'Musical en la calle Corrientes', destino: 'Ciudad de Buenos Aires', categorias: ['especiales'],
    salida: '2027-05-08', regreso: '2027-05-08', precio: 98000, cupos: 30, imagen: 'corrientes-obelisco', galeria: ['corrientes-obelisco', 'viajera-callejon'], estado: 'publicado', destacado: false,
    evento: { nombre: 'Función de un gran musical', lugar: 'Teatro de la avenida Corrientes', hora: '16:00' }, inicio: '08:30',
    regreso2: { salida: '19:00', llegada: '23:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'incluida',
    resumen: 'Una salida especial al teatro: función de la tarde con platea incluida y regreso esa misma noche.',
    cronograma: [['08:30', 'Salida desde Mar del Plata', ''], ['11:00', 'Parada técnica', ''], ['13:30', 'Llegada y almuerzo libre', 'Tiempo libre en el centro.'], ['16:00', 'Función', 'Platea incluida.'], ['19:00', 'Regreso', ''], ['23:30', 'Llegada a Mar del Plata', '']]
  },
  {
    id: 'V-123', nombre: 'Clásico de fútbol en Buenos Aires', destino: 'Ciudad de Buenos Aires', categorias: ['deportes'],
    salida: '2026-10-18', regreso: '2026-10-18', precio: 38000, cupos: 45, imagen: 'estadio-tribunas', galeria: ['estadio-tribunas'], estado: 'finalizado', destacado: false,
    evento: { nombre: 'Clásico del fútbol argentino', lugar: 'Estadio de la zona sur', hora: '16:00' }, inicio: '08:30',
    regreso2: { salida: '19:30', llegada: '00:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'no_incluida',
    resumen: 'Ida y vuelta en el día para alentar en el clásico.',
    cronograma: [['08:30', 'Salida desde Mar del Plata', ''], ['13:30', 'Llegada al estadio', ''], ['16:00', 'Comienza el partido', ''], ['19:30', 'Regreso', '']]
  },
  {
    id: 'V-124', nombre: 'Fiesta electrónica de otoño', destino: 'Ciudad de Buenos Aires', categorias: ['fiestas'],
    salida: '2027-06-12', regreso: '2027-06-13', precio: 60000, cupos: 45, imagen: 'fiesta-escenario', galeria: ['fiesta-escenario', 'grupo-amigos'], estado: 'borrador', destacado: false,
    evento: { nombre: 'Fiesta electrónica de otoño', lugar: 'Predio a confirmar', hora: '23:00' }, inicio: '16:00',
    regreso2: { salida: '05:00', llegada: '10:00', lugar: 'Plaza Mitre y Terminal de Ómnibus' }, entrada: 'no_incluida',
    resumen: 'Salida en preparación: falta confirmar el predio y los horarios.',
    cronograma: []
  }
];
const transporteEvento = 'Micro semicama ida y vuelta desde Mar del Plata';
for (const e of eventosBase) {
  const incluye = ['Micro semicama ida y vuelta desde Mar del Plata', 'Coordinador de WithYou durante todo el traslado', 'Seguro de pasajeros', 'Punto de reencuentro para la vuelta'];
  if (e.entrada === 'incluida') incluye.splice(1, 0, e.categorias.includes('especiales') ? 'Entrada de platea para la función' : 'Entrada general al evento');
  const noIncluye = [...(e.entrada === 'incluida' ? [] : [e.entrada === 'opcional' ? 'Entrada al evento (se puede sumar a la reserva)' : 'Entrada al evento']), 'Comidas y bebidas', 'Gastos personales'];
  const v = {
    id: e.id,
    slug: sinAcentos(e.nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + e.salida.slice(0, 7),
    nombre: e.nombre, destino: e.destino, pais: 'Argentina', provincia: 'Buenos Aires', region: 'nacional',
    categorias: e.categorias, fechaSalida: e.salida, fechaRegreso: e.regreso, noches: nochesEntre(e.salida, e.regreso),
    precio: e.precio, moneda: 'ARS', cupos: e.cupos, inscripcionesAbiertas: true,
    transporte: transporteEvento, alojamiento: '', incluye, noIncluye, itinerario: [],
    resumen: e.resumen, descripcion: e.resumen + ' Salida desde Mar del Plata con coordinación de WithYou.',
    imagen: e.imagen, galeria: e.galeria, estado: e.estado, destacado: e.destacado, observaciones: '',
    modalidad: 'evento', evento: e.evento, puntosEncuentro: PUNTOS_MDP(e.inicio), regreso: e.regreso2, entrada: e.entrada, diasLimitePago: 3,
    cronograma: e.cronograma.map(([hora, titulo, descripcion]) => ({ hora, titulo, descripcion })),
    condiciones: condicionesEvento(e.entrada)
  };
  viajes.push(v);
  V[v.id] = v;
}
// Público de los eventos: jóvenes y adultos de Mar del Plata (todos ficticios)
const barriosMdp = ['La Perla', 'Centro', 'Playa Grande', 'Los Troncos', 'San José', 'Don Bosco', 'Constitución', 'Punta Mogotes', 'Chauvín', 'Bosque Peralta Ramos'];
const callesMdp = ['Av. Colón', 'Av. Independencia', 'Av. Luro', 'Güemes', 'Alem', 'San Luis', 'Córdoba', 'Rivadavia', 'Av. Constitución', 'Jujuy'];
const publicoEventos = [];
for (let i = 0; i < 70; i++) {
  const mujer = azar() < 0.5;
  const apellido = elegir(apellidos);
  const anio = entre(1988, 2007);
  publicoEventos.push(nuevoPasajero(elegir(mujer ? nombresF : nombresM), apellido, {
    dni: String(entre(33, 49)) + '.' + pad(entre(0, 999)) + '.' + pad(entre(0, 999)),
    fechaNacimiento: `${anio}-${pad(entre(1, 12), 2)}-${pad(entre(1, 28), 2)}`,
    telefono: `223 ${entre(4, 6)}${pad(entre(0, 99), 2)}-${pad(entre(0, 9999), 4)}`,
    domicilio: `${elegir(callesMdp)} ${entre(100, 4999)} (${elegir(barriosMdp)})`, localidad: 'Mar del Plata', provincia: 'Buenos Aires',
    contactoEmergencia: { nombre: `${elegir(azar() < 0.5 ? nombresF : nombresM)} ${apellido}`, telefono: `223 ${entre(4, 6)}${pad(entre(0, 99), 2)}-${pad(entre(0, 9999), 4)}`, vinculo: elegir(vinculos) },
    fechaAlta: sumarDias('2026-08-01', entre(0, 130))
  }));
}
// cuentas de demostración: Juan va al festival de diciembre y María reservó el recital de enero
crearReserva(juan, V['V-117'], { fecha: '2026-11-28', perfil: 'completo', docEstado: 'verificada', observaciones: 'Viaja con dos amigos (reservas aparte).' });
crearReserva(maria, V['V-118'], { fecha: '2026-12-09', estado: 'pre_reservado', perfil: 'solo_senia', docEstado: 'pendiente' });
const objetivoEventos = { 'V-117': 41, 'V-118': 24, 'V-119': 30, 'V-120': 12, 'V-121': 18, 'V-122': 7, 'V-123': 40 };
let iEv = 0;
for (const v of viajes.filter((x) => objetivoEventos[x.id])) {
  const pasado = v.estado === 'finalizado';
  const ya = reservas.filter((r) => r.viajeId === v.id && ['pre_reservado', 'confirmado'].includes(r.estado)).length;
  for (let i = ya; i < objetivoEventos[v.id]; i++) {
    const p = publicoEventos[iEv++ % publicoEventos.length];
    if (reservas.some((r) => r.pasajeroId === p.id && r.viajeId === v.id)) continue;
    const desde = Math.max(1, Math.min(60, nochesEntre(HOY, v.fechaSalida) + 50));
    const fecha = pasado ? sumarDias(v.fechaSalida, -entre(4, 45)) : sumarDias(HOY, -entre(0, desde));
    crearReserva(p, v, { fecha, estado: pasado ? 'confirmado' : (azar() < 0.15 ? 'pre_reservado' : 'confirmado') });
  }
  if (!pasado) {
    for (let k = 0, total = entre(1, 3); k < total; k++) {
      const p = publicoEventos[iEv++ % publicoEventos.length];
      if (reservas.some((r) => r.pasajeroId === p.id && r.viajeId === v.id)) continue;
      crearReserva(p, v, { fecha: sumarDias(HOY, -entre(0, 20)), estado: elegir(['consulta', 'pendiente', 'pendiente', 'cancelado']) });
    }
  }
}
publicoEventos.forEach((p) => { if (!reservas.some((r) => r.pasajeroId === p.id)) p.estado = 'interesado'; else if (reservas.filter((r) => r.pasajeroId === p.id).every((r) => V[r.viajeId].estado === 'finalizado')) p.estado = 'inactivo'; });
juan.estado = 'confirmado'; maria.estado = 'confirmado';
semilla = semillaTurismo;
// Registros que agrega la versión 3: la aplicación los suma a las instalaciones anteriores sin tocar lo que ya tenían
const COLS_V3 = { viajes, pasajeros, reservas, cuotas, pagos, documentos };
const agregadosV3 = Object.fromEntries(Object.entries(COLS_V3).map(([k, lista]) => [k, lista.slice(largosV2[k]).map((r) => r.id)]));
agregadosV3.categorias = categorias.filter((c) => c.modalidad === 'evento').map((c) => c.id);

// ---------- menores de edad en los traslados a eventos (versión 10) ----------
// Familias ficticias de Mar del Plata con casos que muestran cada situación: viaja con su madre, autorización
// por período que cubre dos salidas, menor de 16 sin adulto anotado, autorización observada, acompañante que
// no es representante, documento pendiente, sin representantes y la hija de María (cuenta de demostración).
const largosV9 = { viajes: viajes.length, pasajeros: pasajeros.length, reservas: reservas.length, cuotas: cuotas.length, pagos: pagos.length, documentos: documentos.length };
semilla = 20261213;
const telMdp = () => `223 ${entre(4, 6)}${pad(entre(0, 99), 2)}-${pad(entre(0, 9999), 4)}`;
const personaMdp = (nombre, apellido, nacimiento, extra = {}) => nuevoPasajero(nombre, apellido, {
  dni: String(nacimiento < '2000' ? entre(24, 38) : entre(50, 56)) + '.' + pad(entre(0, 999)) + '.' + pad(entre(0, 999)), fechaNacimiento: nacimiento, telefono: telMdp(),
  domicilio: `${elegir(callesMdp)} ${entre(100, 4999)} (${elegir(barriosMdp)})`, localidad: 'Mar del Plata', provincia: 'Buenos Aires', fechaAlta: sumarDias('2026-09-01', entre(0, 90)), ...extra
});
const repDe = (adulto, vinculo) => ({ nombre: `${adulto.nombre} ${adulto.apellido}`, dni: adulto.dni, telefono: adulto.telefono, email: adulto.email, vinculo, pasajeroId: adulto.id });
const repExterno = (nombre, vinculo) => ({ nombre, dni: String(entre(24, 36)) + '.' + pad(entre(0, 999)) + '.' + pad(entre(0, 999)), telefono: telMdp(), email: '', vinculo });
const emergenciaDe = (r) => ({ nombre: r.nombre, telefono: r.telefono, vinculo: r.vinculo });
function autorizacion(menor, reserva, viaje, estado, alcance, otorgadaPor, observaciones = '') {
  const doc = { id: 'D-' + pad(++nD, 4), pasajeroId: menor.id, reservaId: reserva.id, tipo: 'Autorización de viaje', estado, fechaLimite: sumarDias(viaje.fechaSalida, -5), vencimiento: null, actualizado: hastaHoy(sumarDias(reserva.fecha, entre(1, 8))), observaciones, alcance, otorgadaPor };
  documentos.push(doc); return doc;
}
const reservaMenor = (p, v, opciones) => crearReserva(p, v, { fecha: sumarDias(HOY, -entre(3, 40)), ...opciones });
// 1) Tomás viaja con su madre Gabriela al Festival Rock en el Río: no necesita autorización
const gabriela = personaMdp('Gabriela', 'Herrera', '1979-08-12');
const tomas = personaMdp('Tomás', 'Herrera', '2011-03-10', { email: '', representantes: [repDe(gabriela, 'Madre')], contactoEmergencia: { nombre: 'Gabriela Herrera', telefono: gabriela.telefono, vinculo: 'Madre' } });
reservaMenor(gabriela, V['V-119'], { perfil: 'al_dia', docEstado: 'verificada', observaciones: 'Viaja con su hijo Tomás (reserva aparte).' });
Object.assign(reservaMenor(tomas, V['V-119'], { perfil: 'al_dia', docEstado: 'verificada' }), { responsableId: gabriela.id });
// 2) Lucía (16) viaja sola: una autorización por período cubre el recital de enero y el de abril
const repLucia = repExterno('Silvia Benítez', 'Madre');
const lucia = personaMdp('Lucía', 'Benítez', '2010-06-02', { representantes: [repLucia], contactoEmergencia: emergenciaDe(repLucia) });
const rLucia = reservaMenor(lucia, V['V-118'], { perfil: 'completo', docEstado: 'verificada' });
autorizacion(lucia, rLucia, V['V-118'], 'verificada', { tipo: 'periodo', desde: '2026-12-01', hasta: '2027-06-30' }, 'Silvia Benítez (madre)');
reservaMenor(lucia, V['V-121'], { perfil: 'al_dia', docEstado: 'verificada' });
// 3) Mateo (14) se anotó al recital pop sin un adulto: falta el acompañante (caso crítico)
const repMateo = repExterno('Pablo Ríos', 'Padre');
const mateo = personaMdp('Mateo', 'Ríos', '2012-09-15', { telefono: '', email: '', representantes: [repMateo], contactoEmergencia: emergenciaDe(repMateo) });
const rMateo = reservaMenor(mateo, V['V-121'], { perfil: 'al_dia', docEstado: 'recibida' });
autorizacion(mateo, rMateo, V['V-121'], 'en_revision', { tipo: 'viaje', viajeId: 'V-121' }, 'Pablo Ríos (padre)');
// 4) Valentina (17): la autorización quedó observada
const repValentina = repExterno('Lorena Suárez', 'Madre');
const valentina = personaMdp('Valentina', 'Suárez', '2009-12-20', { representantes: [repValentina], contactoEmergencia: emergenciaDe(repValentina) });
const rValentina = reservaMenor(valentina, V['V-118'], { perfil: 'al_dia', docEstado: 'verificada' });
autorizacion(valentina, rValentina, V['V-118'], 'observada', { tipo: 'viaje', viajeId: 'V-118' }, 'Lorena Suárez (madre)', 'Falta certificar la firma (escribano, juez de paz o banco).');
// 5) Joaquín (15) va al musical con su tía Romina: la tía no es su representante, así que la madre firma la autorización
const romina = personaMdp('Romina', 'Molina', '1990-04-18');
const repJoaquin = repExterno('Laura Molina', 'Madre');
const joaquin = personaMdp('Joaquín', 'Molina', '2011-11-05', { email: '', representantes: [repJoaquin], contactoEmergencia: emergenciaDe(repJoaquin) });
reservaMenor(romina, V['V-122'], { perfil: 'al_dia', docEstado: 'verificada', observaciones: 'Acompaña a su sobrino Joaquín.' });
const rJoaquin = Object.assign(reservaMenor(joaquin, V['V-122'], { perfil: 'al_dia', docEstado: 'pendiente' }), { responsableId: romina.id });
autorizacion(joaquin, rJoaquin, V['V-122'], 'solicitada', { tipo: 'viaje', viajeId: 'V-122' }, '');
// 6) Martina (13) va al partido con su padre Diego: solo falta aprobar su DNI
const diego = personaMdp('Diego', 'Acosta', '1975-10-30');
const martina = personaMdp('Martina', 'Acosta', '2013-02-01', { telefono: '', email: '', representantes: [repDe(diego, 'Padre')], contactoEmergencia: { nombre: 'Diego Acosta', telefono: diego.telefono, vinculo: 'Padre' } });
reservaMenor(diego, V['V-120'], { perfil: 'al_dia', docEstado: 'verificada' });
Object.assign(reservaMenor(martina, V['V-120'], { perfil: 'al_dia', docEstado: 'pendiente' }), { responsableId: diego.id });
// 7) Bruno (16) pre-reservó sin cargar a sus representantes
const bruno = personaMdp('Bruno', 'Paz', '2010-01-10');
const rBruno = reservaMenor(bruno, V['V-119'], { estado: 'pre_reservado', perfil: 'solo_senia', docEstado: 'solicitada' });
autorizacion(bruno, rBruno, V['V-119'], 'solicitada', { tipo: 'viaje', viajeId: 'V-119' }, '');
// 8) Sofía (15), hija de María (cuenta de demostración), viaja con ella al recital de enero
const sofia = personaMdp('Sofía', 'González', '2011-07-07', { email: '', domicilio: maria.domicilio, localidad: maria.localidad, representantes: [repDe(maria, 'Madre')], contactoEmergencia: { nombre: 'María González', telefono: maria.telefono, vinculo: 'Madre' } });
Object.assign(reservaMenor(sofia, V['V-118'], { estado: 'pre_reservado', perfil: 'solo_senia', docEstado: 'pendiente' }), { responsableId: maria.id });
semilla = semillaTurismo;

// Punto de subida de cada reserva de un evento (sin usar el azar, para no cambiar los demás datos):
// las reservas nuevas lo traen; a las anteriores se lo pone la actualización (meta.cambios[10]).
const puntoDe = (r) => { const v = V[r.viajeId]; return v?.modalidad === 'evento' && v.puntosEncuentro?.length ? v.puntosEncuentro[(parseInt(r.id.slice(2), 10) * 7) % v.puntosEncuentro.length].lugar : null; };
const cambiosPuntos = [];
reservas.forEach((r, i) => {
  const punto = puntoDe(r); if (!punto) return;
  r.puntoEncuentro = punto;
  if (i < largosV9.reservas) cambiosPuntos.push({ coleccion: 'reservas', id: r.id, si: { viajeId: r.viajeId }, faltan: ['puntoEncuentro'], poner: { puntoEncuentro: punto } });
});
// el menor sube en el mismo punto que su acompañante
reservas.filter((r) => r.responsableId).forEach((r) => { const a = reservas.find((x) => x.pasajeroId === r.responsableId && x.viajeId === r.viajeId); if (a?.puntoEncuentro) r.puntoEncuentro = a.puntoEncuentro; });
const COLS_V10 = { viajes, pasajeros, reservas, cuotas, pagos, documentos };
const agregadosV10 = Object.fromEntries(Object.entries(COLS_V10).map(([k, lista]) => [k, lista.slice(largosV9[k]).map((r) => r.id)]));

// ---------- salidas para menores (versión 11) ----------
// Dos salidas de demostración con chicos y responsables ficticios en todas las situaciones: habilitado, pendiente de
// revisión (recibido sin revisar o todo aprobado sin habilitar), falta la autorización, DNI pendiente, rechazado, vencido,
// sin contacto de emergencia, recién inscripto (nada pedido todavía), fuera de la edad y con un familiar en la salida.
// Los hijos de María (cuenta de demostración) muestran el acceso del responsable en el portal.
const largosV10 = { viajes: viajes.length, pasajeros: pasajeros.length, reservas: reservas.length, cuotas: cuotas.length, pagos: pagos.length, documentos: documentos.length };
semilla = 20261214;
const REQUISITOS_BASE = [
  { id: 'rq-dni', nombre: 'DNI del menor (frente y dorso)', obligatorio: true, pideA: 'responsable', fuente: 'Identificación del pasajero para el seguro y el control de embarque (política de la agencia).', fechaLimite: '' },
  { id: 'rq-autorizacion', nombre: 'Autorización firmada por madre, padre o tutor', obligatorio: true, pideA: 'responsable', fuente: 'Política de la agencia para salidas sin la familia. Modelo de WithYou; si hace falta certificar la firma, lo confirma la asesoría legal.', fechaLimite: '' },
  { id: 'rq-apto', nombre: 'Ficha médica firmada', obligatorio: true, pideA: 'responsable', fuente: 'Política de la agencia: la coordinación necesita saber cómo actuar ante una emergencia.', fechaLimite: '' },
  { id: 'rq-obra-social', nombre: 'Credencial de obra social o prepaga (copia)', obligatorio: false, pideA: 'responsable', fuente: 'Recomendado por la agencia para agilizar una atención médica.', fechaLimite: '' },
  { id: 'rq-seguro', nombre: 'Alta en el seguro de pasajeros', obligatorio: true, pideA: 'agencia', fuente: 'Póliza de la agencia: la gestiona WithYou con los datos de la inscripción.', fechaLimite: '' }
];
const salidasMenores = [
  {
    id: 'V-125', nombre: 'República de los Niños: día de juegos', destino: 'La Plata', categorias: ['parques', 'educativas'],
    salida: '2027-02-27', regreso: '2027-02-27', precio: 48000, cupos: 40, imagen: 'hero-ruta-van', galeria: ['hero-ruta-van', 'planificacion'], destacado: true,
    evento: { nombre: 'Jornada en la República de los Niños', lugar: 'República de los Niños (Manuel B. Gonnet)', hora: '11:00' }, inicio: '06:30',
    regreso2: { salida: '17:00', llegada: '21:30', lugar: 'Plaza Mitre y Terminal de Ómnibus' },
    resumen: 'Un día de juegos y recorrido por la ciudad de los chicos, con coordinadores de WithYou y regreso a la noche.',
    cronograma: [['06:30', 'Salida desde Mar del Plata', 'Tres puntos de encuentro: Faro, Plaza Mitre y Terminal.'], ['09:00', 'Desayuno en ruta', 'Parada en un parador de la Ruta 2.'], ['11:00', 'Llegada al parque', 'Recorrido guiado por grupos.'], ['13:00', 'Almuerzo', 'Vianda incluida.'], ['17:00', 'Regreso', ''], ['21:30', 'Llegada a Mar del Plata', 'Los chicos se entregan solo a las personas autorizadas.']],
    menores: { edadMin: 6, edadMax: 13, fechaLimite: '2027-02-12', acompanamiento: 'mixto', coordinacion: 'Un coordinador cada 8 chicos y una persona con formación en primeros auxilios.', requisitos: REQUISITOS_BASE }
  },
  {
    id: 'V-126', nombre: 'Aquasol: día de parque acuático', destino: 'Mar del Plata', categorias: ['parques'],
    salida: '2027-01-23', regreso: '2027-01-23', precio: 32000, cupos: 30, imagen: 'resort-piscina', galeria: ['resort-piscina', 'mar-del-plata'], destacado: true,
    evento: { nombre: 'Día de parque acuático', lugar: 'Parque acuático Aquasol', hora: '10:15' }, inicio: '09:30',
    regreso2: { salida: '18:00', llegada: '18:45', lugar: 'Plaza Mitre y Terminal de Ómnibus' },
    resumen: 'Un día de piletas, toboganes y juegos de agua para chicos y chicas de 8 a 15 años, con traslado y coordinación.',
    cronograma: [['09:30', 'Salida desde Mar del Plata', ''], ['10:15', 'Llegada al parque', 'Explicación de las reglas de las piletas.'], ['13:00', 'Almuerzo', 'Vianda incluida.'], ['18:00', 'Regreso', ''], ['18:45', 'Llegada', 'Los chicos se entregan solo a las personas autorizadas.']],
    menores: { edadMin: 8, edadMax: 15, fechaLimite: '2027-01-15', acompanamiento: 'coordinacion', coordinacion: 'Un coordinador cada 6 chicos, además de los guardavidas del parque.', requisitos: [
      ...REQUISITOS_BASE,
      { id: 'rq-6', nombre: 'Apto físico para actividades acuáticas', obligatorio: true, pideA: 'responsable', fuente: 'Pedido del parque acuático para usar las piletas (a confirmar con el parque).', fechaLimite: '' },
      { id: 'rq-7', nombre: 'Autorización de uso de imagen', obligatorio: false, pideA: 'responsable', fuente: 'Política de la agencia para las fotos de la salida.', fechaLimite: '' }
    ] }
  }
];
for (const e of salidasMenores) {
  const v = {
    id: e.id, slug: sinAcentos(e.nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + e.salida.slice(0, 7),
    nombre: e.nombre, destino: e.destino, pais: 'Argentina', provincia: 'Buenos Aires', region: 'nacional',
    categorias: e.categorias, fechaSalida: e.salida, fechaRegreso: e.regreso, noches: 0,
    precio: e.precio, moneda: 'ARS', cupos: e.cupos, inscripcionesAbiertas: true,
    transporte: 'Micro de turismo ida y vuelta desde Mar del Plata', alojamiento: '',
    incluye: ['Traslado ida y vuelta desde Mar del Plata', 'Entrada al parque', 'Coordinadores de WithYou durante toda la salida', 'Vianda de almuerzo y merienda', 'Seguro de pasajeros'],
    noIncluye: ['Gastos personales', 'Compras en el parque'], itinerario: [],
    resumen: e.resumen, descripcion: e.resumen + ' Las inscripciones se completan con los datos y la documentación que pide la salida.',
    imagen: e.imagen, galeria: e.galeria, estado: 'publicado', destacado: e.destacado, observaciones: '',
    modalidad: 'menores', evento: e.evento, puntosEncuentro: PUNTOS_MDP(e.inicio), regreso: e.regreso2, entrada: 'incluida', diasLimitePago: 7,
    cronograma: e.cronograma.map(([hora, titulo, descripcion]) => ({ hora, titulo, descripcion })),
    menores: e.menores,
    condiciones: 'Precio por chico o chica, ida y vuelta desde Mar del Plata, en pesos argentinos. Se reserva con una seña del 30 % y el saldo se abona hasta 7 días antes de la salida. La inscripción queda habilitada cuando la agencia revisa los datos y la documentación pedidos. Los requisitos los define la agencia según la actividad y el lugar.'
  };
  viajes.push(v); V[v.id] = v;
}
const salud = (extra = {}) => ({ declarada: true, fecha: sumarDias(HOY, -entre(2, 20)), alergias: '', medicacion: '', cuidados: '', cobertura: 'Obra social provincial (dato ficticio)', ...extra });
const retiroDe = (r, otro = null) => [{ nombre: r.nombre, vinculo: r.vinculo, telefono: r.telefono }, ...(otro ? [otro] : [])];
// Un chico con sus datos de inscripción; opciones: emergencia false, retiro false, salud false
function chico(nombre, apellido, nacimiento, rep, op = {}) {
  const extra = { email: '', telefono: '', representantes: [rep] };
  extra.contactoEmergencia = op.emergencia === false ? { nombre: '', telefono: '', vinculo: '' } : emergenciaDe(rep);
  if (op.retiro !== false) extra.autorizadosRetiro = retiroDe(rep, op.otroRetiro || null);
  if (op.salud !== false) extra.salud = salud(op.saludExtra || {});
  if (op.domicilio) Object.assign(extra, op.domicilio);
  return personaMdp(nombre, apellido, nacimiento, extra);
}
// Documentos de los requisitos de una inscripción: estados por requisito (los que no se indican, con el estado base)
function requisitosDe(menor, reserva, viaje, base, estados = {}) {
  for (const req of viaje.menores.requisitos) {
    const [estado, obs = ''] = [].concat(estados[req.id] ?? (req.pideA === 'agencia' ? (base === 'no_solicitada' ? 'pendiente' : base) : base));
    documentos.push({ id: 'D-' + pad(++nD, 4), pasajeroId: menor.id, reservaId: reserva.id, tipo: req.nombre, requisitoId: req.id, estado, fechaLimite: req.fechaLimite || viaje.menores.fechaLimite, vencimiento: null, actualizado: hastaHoy(sumarDias(reserva.fecha, entre(1, 6))), observaciones: obs });
  }
}
const inscribir = (menor, viaje, op = {}) => {
  const r = crearReserva(menor, viaje, { fecha: op.fecha || sumarDias(HOY, -entre(4, 30)), perfil: op.perfil || 'al_dia', estado: op.estado || 'confirmado', docs: false });
  r.acompanamiento = op.acompanamiento || 'coordinacion';
  if (op.responsableId) r.responsableId = op.responsableId;
  if (op.habilitada) r.habilitacion = { estado: 'habilitada', fecha: op.habilitada, por: 'Administración' };
  r.puntoEncuentro = viaje.puntosEncuentro[op.punto ?? (parseInt(r.id.slice(2), 10) % viaje.puntosEncuentro.length)].lugar;
  requisitosDe(menor, r, viaje, op.base || 'verificada', op.docs || {});
  return r;
};
const comunicaciones = [];
let nM = 0;
const mensaje = (r, menor, rep, plantilla, texto, estado, dias) => {
  const f = sumarDias(HOY, -dias) + 'T1' + (dias % 9) + ':' + pad((dias * 7) % 60, 2) + ':00.000Z';
  comunicaciones.push({ id: 'M-' + pad(++nM, 4), fecha: f, canal: 'whatsapp', tipo: 'menores', plantilla, reservaId: r.id, viajeId: r.viajeId, pasajeroId: menor.id, destinatario: { nombre: rep.nombre, vinculo: rep.vinculo, telefono: rep.telefono }, texto, estado, confirmado: estado === 'enviado' ? f : null, requisitos: [] });
};
const fechaAr = (iso) => iso.split('-').reverse().join('/');
const V125 = V['V-125'], V126 = V['V-126'];

// --- República de los Niños (de 6 a 13 años; con la coordinación o con un familiar) ---
// 1) Emma (7): todo aprobado y habilitada
const repEmma = repExterno('Carolina Fernández', 'Madre');
const emma = chico('Emma', 'Fernández', '2019-05-14', repEmma, { otroRetiro: { nombre: 'Jorge Fernández', vinculo: 'Abuelo', telefono: telMdp() } });
const rEmma = inscribir(emma, V125, { perfil: 'completo', habilitada: '2026-12-10', docs: { 'rq-obra-social': 'no_corresponde' } });
mensaje(rEmma, emma, repEmma, 'habilitado', `Hola Carolina, ¡la inscripción de Emma a «${V125.nombre}» del ${fechaAr(V125.fechaSalida)} está completa y habilitada! Unos días antes te enviamos el punto de encuentro y los horarios.`, 'enviado', 2);
// 2) Thiago (10): falta la autorización (se pidió y todavía no llegó)
const repThiago = repExterno('Sergio Romero', 'Padre');
const thiago = chico('Thiago', 'Romero', '2016-08-03', repThiago);
const rThiago = inscribir(thiago, V125, { docs: { 'rq-autorizacion': 'solicitada', 'rq-obra-social': 'solicitada' } });
mensaje(rThiago, thiago, repThiago, 'pedido', `Hola Sergio, te escribimos de WithYou por la inscripción de Thiago a «${V125.nombre}» del ${fechaAr(V125.fechaSalida)}. Para completarla nos falta: Autorización firmada por madre, padre o tutor. La fecha límite es el ${fechaAr(V125.menores.fechaLimite)}. Podés enviarla respondiendo este mensaje. ¡Gracias!`, 'enviado', 6);
// 3) Mía (8): el DNI está pendiente
const repMia = repExterno('Andrea Castro', 'Madre');
const mia = chico('Mía', 'Castro', '2018-11-21', repMia);
const rMia = inscribir(mia, V125, { docs: { 'rq-dni': 'pendiente' } });
mensaje(rMia, mia, repMia, 'pedido', `Hola Andrea, te escribimos de WithYou por la inscripción de Mía a «${V125.nombre}» del ${fechaAr(V125.fechaSalida)}. Para completarla nos falta: DNI del menor (frente y dorso). La fecha límite es el ${fechaAr(V125.menores.fechaLimite)}. Podés enviarla respondiendo este mensaje. ¡Gracias!`, 'enviado', 9);
// 4) Lautaro (12): la ficha médica fue rechazada (no habilitado)
const repLautaro = repExterno('Verónica Gómez', 'Madre');
const lautaro = chico('Lautaro', 'Gómez', '2014-04-09', repLautaro);
const rLautaro = inscribir(lautaro, V125, { docs: { 'rq-apto': ['rechazada', 'La ficha médica está sin firmar del profesional: hay que enviar una nueva.'] } });
mensaje(rLautaro, lautaro, repLautaro, 'correccion', `Hola Verónica, revisamos lo que nos enviaste para la inscripción de Lautaro a «${V125.nombre}» y hay algo para corregir: Ficha médica firmada (para corregir). Cuando lo tengas, respondé este mensaje. ¡Gracias!`, 'enviado', 3);
// 5) Olivia (6): recién inscripta, sin contacto de emergencia ni autorizados, y todavía no se le pidió nada
const repOlivia = repExterno('Natalia Pereyra', 'Madre');
const olivia = chico('Olivia', 'Pereyra', '2020-09-30', repOlivia, { emergencia: false, retiro: false, salud: false });
inscribir(olivia, V125, { estado: 'pre_reservado', perfil: 'solo_senia', fecha: sumarDias(HOY, -1), base: 'no_solicitada' });
// 6) Benjamín (9), hijo de María: el DNI está aprobado y la autorización llegó, falta revisarla
const benjamin = chico('Benjamín', 'González', '2017-06-18', repDe(maria, 'Madre'), { domicilio: { domicilio: maria.domicilio, localidad: maria.localidad } });
inscribir(benjamin, V125, { docs: { 'rq-autorizacion': 'recibida', 'rq-apto': 'recibida', 'rq-obra-social': 'recibida' } });
// 7) Felipe (11) viaja con su padre Martín, inscripto en la salida: todo aprobado, falta que Administración lo habilite
const martin = personaMdp('Martín', 'Díaz', '1981-02-11');
const felipe = chico('Felipe', 'Díaz', '2015-10-02', repDe(martin, 'Padre'));
crearReserva(martin, V125, { fecha: sumarDias(HOY, -12), perfil: 'al_dia', docEstado: 'verificada', observaciones: 'Acompaña a su hijo Felipe (reserva aparte).' }).puntoEncuentro = V125.puntosEncuentro[1].lugar;
inscribir(felipe, V125, { acompanamiento: 'familiar', responsableId: martin.id, punto: 1, docs: { 'rq-obra-social': 'no_corresponde' } });
// 8) Valentín (14): tiene más edad que la que admite la salida (no habilitado)
const repValentin = repExterno('Gustavo Sosa', 'Padre');
const valentin = chico('Valentín', 'Sosa', '2012-07-25', repValentin);
inscribir(valentin, V125, { docs: { 'rq-apto': 'en_revision' } });
// más chicos inscriptos, con situaciones habituales
const nombresChicos = [['Lola', 'F'], ['Bruno', 'M'], ['Catalina', 'F'], ['Simón', 'M'], ['Renata', 'F'], ['Ignacio', 'M'], ['Martina', 'F'], ['Tobías', 'M'], ['Alma', 'F'], ['Santino', 'M'], ['Delfina', 'F'], ['Lucas', 'M']];
const escenariosRelleno = [
  { habilitada: '2026-12-08' }, { docs: { 'rq-autorizacion': 'solicitada' } }, { docs: { 'rq-dni': 'recibida' } }, { habilitada: '2026-12-11', docs: { 'rq-obra-social': 'no_corresponde' } },
  { docs: { 'rq-apto': 'observada' } }, {}, { docs: { 'rq-seguro': 'pendiente' } }
];
const relleno = (viaje, cantidad, edades, inicio) => {
  for (let i = 0; i < cantidad; i++) {
    const [n, sexo] = nombresChicos[(inicio + i) % nombresChicos.length];
    const apellido = elegir(apellidos);
    const rep = repExterno(`${elegir(sexo === 'F' ? nombresF : nombresF)} ${apellido}`, 'Madre');
    const anio = Number(viaje.fechaSalida.slice(0, 4)) - entre(edades[0] + 1, edades[1]);
    const c = chico(n, apellido, `${anio}-${pad(entre(1, 12), 2)}-${pad(entre(1, 28), 2)}`, rep);
    const esc = escenariosRelleno[(inicio + i) % escenariosRelleno.length];
    const ok = !esc.docs && !esc.habilitada;
    inscribir(c, viaje, { ...esc, docs: { ...(esc.docs || {}), ...(ok ? { 'rq-dni': 'verificada' } : {}) } });
  }
};
relleno(V125, 8, [6, 13], 0);

// --- Aquasol (de 8 a 15 años; a cargo de la coordinación) ---
// 9) Camila (12): habilitada
const repCamila = repExterno('Paula Ruiz', 'Madre');
const camila = chico('Camila', 'Ruiz', '2014-03-19', repCamila);
const rCamila = inscribir(camila, V126, { perfil: 'completo', habilitada: '2026-12-09', docs: { 'rq-7': 'verificada' } });
mensaje(rCamila, camila, repCamila, 'habilitado', `Hola Paula, ¡la inscripción de Camila a «${V126.nombre}» del ${fechaAr(V126.fechaSalida)} está completa y habilitada! Unos días antes te enviamos el punto de encuentro y los horarios.`, 'enviado', 3);
// 10) Sofía (15), hija de María: la autorización quedó observada y falta el apto físico
const sofiaYa = pasajeros.find((p) => p.nombre === 'Sofía' && p.apellido === 'González');
if (!sofiaYa.autorizadosRetiro) { sofiaYa.autorizadosRetiro = retiroDe({ nombre: 'María González', vinculo: 'Madre', telefono: maria.telefono }); }
const rSofia = inscribir(sofiaYa, V126, { docs: { 'rq-autorizacion': ['observada', 'Falta la aclaración de la firma y el número de documento de quien firma.'], 'rq-6': 'no_solicitada', 'rq-7': 'no_solicitada' } });
mensaje(rSofia, sofiaYa, { nombre: 'María González', vinculo: 'Madre', telefono: maria.telefono }, 'recordatorio', `Hola María, te recordamos que el ${fechaAr(V126.menores.fechaLimite)} vence el plazo para completar la inscripción de Sofía a «${V126.nombre}» (${fechaAr(V126.fechaSalida)}). Todavía falta: Autorización firmada por madre, padre o tutor (para corregir), Apto físico para actividades acuáticas, ficha de salud declarada.`, 'preparado', 0);
// 11) Bautista (9): el apto físico está vencido (no habilitado)
const repBautista = repExterno('Ramiro Medina', 'Padre');
const bautista = chico('Bautista', 'Medina', '2017-12-05', repBautista);
inscribir(bautista, V126, { docs: { 'rq-6': ['vencida', 'El apto físico tiene más de un año: hay que renovarlo.'], 'rq-7': 'verificada' } });
// 12) Julieta (13): mandó todo y falta revisarlo
const repJulieta = repExterno('Silvana Torres', 'Madre');
const julieta = chico('Julieta', 'Torres', '2013-08-28', repJulieta);
inscribir(julieta, V126, { base: 'recibida', docs: { 'rq-seguro': 'verificada', 'rq-dni': 'en_revision' } });
// 13) Joaquina (10): documentación aprobada, pero falta el contacto de emergencia
const repJoaquina = repExterno('Federico Vega', 'Padre');
const joaquina = chico('Joaquina', 'Vega', '2016-02-14', repJoaquina, { emergencia: false });
inscribir(joaquina, V126, { docs: { 'rq-7': 'no_corresponde' } });
relleno(V126, 6, [8, 15], 5);
semilla = semillaTurismo;
const COLS_V11 = { viajes, pasajeros, reservas, cuotas, pagos, documentos };
const agregadosV11 = Object.fromEntries(Object.entries(COLS_V11).map(([k, lista]) => [k, lista.slice(largosV10[k]).map((r) => r.id)]));
agregadosV11.comunicaciones = comunicaciones.map((c) => c.id);
agregadosV11.categorias = ['parques', 'educativas'];

// ---------- versión 12: centro de comunicaciones ----------
// Vencimientos administrativos de la plataforma (avisos para Natalia) y tareas de ejemplo en todos los estados.
// Las tareas de reglas usan la misma clave que generaría el motor («regla|evento|destinatario»): no se duplican.
const obligaciones = [
  { id: 'OB-001', concepto: 'Mantenimiento mensual de WithYou', importe: 45000, moneda: 'ARS', vencimiento: '2026-11-20', avisos: [10, 5], recurrente: 'mensual', estado: 'pagada', fechaPago: '2026-11-18', observaciones: 'Datos ficticios de demostración.' },
  { id: 'OB-002', concepto: 'Mantenimiento mensual de WithYou', importe: 45000, moneda: 'ARS', vencimiento: '2026-12-20', avisos: [10, 5], recurrente: 'mensual', estado: 'pendiente', fechaPago: null, observaciones: 'Datos ficticios de demostración.' }
];
agencia.obligaciones = obligaciones;
const largoComV11 = comunicaciones.length;
const RES = new Map(reservas.map((r) => [r.id, r]));
const PAS = new Map(pasajeros.map((x) => [x.id, x]));
const VJ = new Map(viajes.map((v) => [v.id, v]));
const pagadoCuota = new Map();
for (const pg of pagos) pagadoCuota.set(pg.cuotaId, (pagadoCuota.get(pg.cuotaId) || 0) + pg.importe);
const adultoConTel = (x) => x && x.telefono && x.fechaNacimiento && x.fechaNacimiento <= sumarDias(HOY, -18 * 366) && !x.representantes?.length;
const activaYFutura = (r) => r && ['pre_reservado', 'confirmado'].includes(r.estado) && VJ.get(r.viajeId)?.fechaRegreso >= HOY && VJ.get(r.viajeId)?.modalidad !== 'menores';
const plata = (n, m) => `${m === 'USD' ? 'USD' : '$'} ${new Intl.NumberFormat('es-AR').format(n)}`;
const marca = (dias, h) => `${sumarDias(HOY, -dias)}T${pad(h, 2)}:${pad((dias * 13 + h * 7) % 60, 2)}:00.000Z`;
const paso = (dias, h, estado, nota) => ({ fecha: marca(dias, h), estado, nota });
const tarea = (t) => { comunicaciones.push({ id: 'M-' + pad(++nM, 4), canal: 'whatsapp', origen: 'regla', categoria: 'agencia', confirmado: null, obligacionId: null, ...t, estado: t.historial[t.historial.length - 1].estado, fecha: t.historial[0].fecha, fechaEvaluacion: t.historial[0].fecha.slice(0, 10) }); };
const destino = (x) => ({ nombre: `${x.nombre} ${x.apellido}`, telefono: x.telefono, vinculo: 'Pasajero', pasajeroId: x.id });
const regla = (id, r, x, evento) => `${id}|${evento}|${x.id}`;
// 1) pago recibido hace poco: confirmación enviada
{
  const pg = [...pagos].sort((a, b) => b.fecha.localeCompare(a.fecha)).find((pg) => pg.fecha <= HOY && pg.fecha >= sumarDias(HOY, -2) && activaYFutura(RES.get(pg.reservaId)) && adultoConTel(PAS.get(RES.get(pg.reservaId).pasajeroId)));
  const r = RES.get(pg.reservaId), x = PAS.get(r.pasajeroId), v = VJ.get(r.viajeId), c = cuotas.find((q) => q.id === pg.cuotaId);
  tarea({ tipo: 'pago_recibido', regla: 'pago_recibido', clave: regla('pago_recibido', r, x, pg.id), prioridad: 'baja', motivo: `Pago de ${plata(pg.importe, r.moneda)} del ${fechaAr(pg.fecha)} (${c.concepto})`, reservaId: r.id, viajeId: v.id, pasajeroId: x.id, destinatario: destino(x), fechaLimite: null, plantilla: 'pago_recibido',
    texto: `Hola ${x.nombre}, recibimos tu pago de ${plata(pg.importe, r.moneda)} (${c.concepto.toLowerCase()}) para «${v.nombre}». ¡Gracias!`,
    historial: [paso(0, 9, 'generada', 'Generada por la regla «Confirmación de pago».'), paso(0, 10, 'abierto', 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.'), paso(0, 10, 'confirmada', 'Envío confirmado a mano.')] });
  comunicaciones[comunicaciones.length - 1].confirmado = marca(0, 10);
}
// 2) cuota vencida: WhatsApp abierto, falta confirmar si se envió
const cuotasConSaldo = cuotas.filter((q) => (pagadoCuota.get(q.id) || 0) < q.importe && activaYFutura(RES.get(q.reservaId)) && adultoConTel(PAS.get(RES.get(q.reservaId).pasajeroId)));
{
  const q = cuotasConSaldo.filter((q) => q.vencimiento >= sumarDias(HOY, -8) && q.vencimiento <= sumarDias(HOY, -2)).sort((a, b) => b.vencimiento.localeCompare(a.vencimiento))[0];
  const r = RES.get(q.reservaId), x = PAS.get(r.pasajeroId), v = VJ.get(r.viajeId), saldo = q.importe - (pagadoCuota.get(q.id) || 0);
  tarea({ tipo: 'cuota_vencida', regla: 'cuota_vencida', clave: regla('cuota_vencida', r, x, q.id), prioridad: 'alta', motivo: `${q.concepto} de «${v.nombre}»: venció el ${fechaAr(q.vencimiento)} (${plata(saldo, r.moneda)} impagos)`, reservaId: r.id, viajeId: v.id, pasajeroId: x.id, destinatario: destino(x), fechaLimite: q.vencimiento, plantilla: 'cuota_vencida',
    texto: `Hola ${x.nombre}, te escribimos de WithYou: la ${q.concepto.toLowerCase()} de «${v.nombre}» venció el ${fechaAr(q.vencimiento)} y todavía figura impaga (${plata(saldo, r.moneda)}). ¿Nos confirmás cuándo podés abonarla? Si ya la pagaste, mandanos el comprobante.`,
    historial: [paso(1, 8, 'generada', 'Generada por la regla «Cuota vencida».'), paso(1, 11, 'lista', 'Texto revisado.'), paso(0, 9, 'abierto', 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.')] });
}
// 3) y 4) cuotas por vencer: una lista para contactar y otra pospuesta
{
  const proximas = cuotasConSaldo.filter((q) => q.vencimiento >= sumarDias(HOY, 2) && q.vencimiento <= sumarDias(HOY, 3)).slice(0, 2);
  proximas.forEach((q, i) => {
    const r = RES.get(q.reservaId), x = PAS.get(r.pasajeroId), v = VJ.get(r.viajeId), saldo = q.importe - (pagadoCuota.get(q.id) || 0);
    tarea({ tipo: 'cuota_por_vencer', regla: 'cuota_por_vencer', clave: regla('cuota_por_vencer', r, x, q.id), prioridad: 'media', motivo: `${q.concepto} de «${v.nombre}»: vence el ${fechaAr(q.vencimiento)} (${plata(saldo, r.moneda)})`, reservaId: r.id, viajeId: v.id, pasajeroId: x.id, destinatario: destino(x), fechaLimite: q.vencimiento, plantilla: 'cuota_por_vencer',
      texto: `Hola ${x.nombre}, te recordamos que el ${fechaAr(q.vencimiento)} vence la ${q.concepto.toLowerCase()} de tu viaje «${v.nombre}», por ${plata(saldo, r.moneda)}. Si ya la pagaste, avisanos así la registramos. ¡Gracias!`,
      historial: i === 0 ? [paso(0, 8, 'generada', 'Generada por la regla «Cuota por vencer».'), paso(0, 9, 'lista', 'Texto revisado.')] : [paso(0, 8, 'generada', 'Generada por la regla «Cuota por vencer».'), paso(0, 9, 'pendiente', 'Quedó para más adelante: el pasajero avisó que paga el viernes.')] });
  });
}
// 5) documentación observada: corrección pedida y enviada
{
  const d = documentos.find((d) => d.estado === 'observada' && activaYFutura(RES.get(d.reservaId)) && adultoConTel(PAS.get(d.pasajeroId)));
  const r = RES.get(d.reservaId), x = PAS.get(d.pasajeroId), v = VJ.get(r.viajeId);
  tarea({ tipo: 'documentacion_observada', regla: 'documentacion_observada', clave: regla('documentacion_observada', r, x, d.id), prioridad: 'alta', motivo: `${d.tipo}: observado`, reservaId: r.id, viajeId: v.id, pasajeroId: x.id, destinatario: destino(x), fechaLimite: d.fechaLimite, plantilla: 'documentacion_observada',
    texto: `Hola ${x.nombre}, revisamos la documentación de «${v.nombre}» y hay que corregir: ${d.tipo}. Cuando la tengas, respondé este mensaje. ¡Gracias!`,
    historial: [paso(3, 9, 'generada', 'Generada por la regla «Documentación para corregir».'), paso(3, 10, 'abierto', 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.'), paso(3, 10, 'confirmada', 'Envío confirmado a mano.')] });
  comunicaciones[comunicaciones.length - 1].confirmado = marca(3, 10);
}
// 6) a 8) comunicaciones manuales: últimos cupos (enviada, no enviada) y una nueva salida para menores cancelada
{
  const v = viajes.find((v) => v.modalidad === 'evento' && v.fechaSalida > HOY && v.estado === 'publicado');
  const interesados = pasajeros.filter((x) => adultoConTel(x) && !reservas.some((r) => r.pasajeroId === x.id && r.viajeId === v.id)).slice(0, 2);
  interesados.forEach((x, i) => tarea({ tipo: 'ultimos_cupos', origen: 'manual', regla: null, categoria: 'manual', clave: `manual|ultimos_cupos:${v.id}:${marca(2, 15)}|${x.id}`, prioridad: 'media', motivo: `Últimos cupos: «${v.nombre}»`, reservaId: null, viajeId: v.id, pasajeroId: x.id, destinatario: destino(x), fechaLimite: null, plantilla: 'ultimos_cupos',
    texto: `Hola ${x.nombre}, quedan los últimos lugares para «${v.nombre}» del ${fechaAr(v.fechaSalida)}. Si querés reservar, respondé este mensaje.`,
    historial: i === 0 ? [paso(2, 15, 'generada', 'Creada a mano por Natalia.'), paso(2, 16, 'abierto', 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.'), paso(2, 16, 'confirmada', 'Envío confirmado a mano.')]
      : [paso(2, 15, 'generada', 'Creada a mano por Natalia.'), paso(2, 16, 'abierto', 'WhatsApp abierto con el mensaje. Falta confirmar si se envió.'), paso(2, 17, 'no_enviada', 'No lo envié: ya había reservado por otro medio.')] }));
  const ultima = comunicaciones[comunicaciones.length - (interesados.length)]; if (ultima) ultima.confirmado = marca(2, 16);
  const x = pasajeros.find((x) => adultoConTel(x) && x.localidad === 'Mar del Plata') || interesados[0];
  tarea({ tipo: 'nueva_salida_menores', origen: 'manual', regla: null, categoria: 'manual', clave: `manual|nueva_salida_menores:V-126:${marca(5, 12)}|${x.id}`, prioridad: 'baja', motivo: `Nueva salida para menores: «${V126.nombre}»`, reservaId: null, viajeId: 'V-126', pasajeroId: x.id, destinatario: destino(x), fechaLimite: null, plantilla: 'nueva_salida_menores',
    texto: `Hola ${x.nombre}, abrimos la inscripción para «${V126.nombre}» (${fechaAr(V126.fechaSalida)}), una salida para chicos con coordinación de WithYou. ¿Querés que te pasemos la información?`,
    historial: [paso(5, 12, 'generada', 'Creada a mano por Natalia.'), paso(4, 9, 'cancelada', 'Cancelada a mano: no tiene chicos en edad de la salida.')] });
}
// 9) aviso administrativo para Natalia: 10 días antes del vencimiento del mantenimiento (todavía sin ver)
tarea({ tipo: 'mantenimiento', canal: 'interno', categoria: 'administrativa', regla: 'mantenimiento', clave: 'mantenimiento|OB-002:aviso_10|natalia', obligacionId: 'OB-002', prioridad: 'baja',
  motivo: 'Mantenimiento mensual de WithYou: aviso 10 días antes del vencimiento (20/12/2026)', reservaId: null, viajeId: null, pasajeroId: null,
  destinatario: { nombre: 'Natalia (agencia)', vinculo: 'Administración de WithYou', telefono: '' }, fechaLimite: '2026-12-20', plantilla: 'mantenimiento',
  texto: 'Mantenimiento mensual de WithYou vence el 20/12/2026 ($ 45.000). Es el aviso de 10 días antes.',
  historial: [{ fecha: '2026-12-10T09:00:00.000Z', estado: 'generada', nota: 'Generada por la regla «Mantenimiento de WithYou».' }] });
const agregadosV12 = { comunicaciones: comunicaciones.slice(largoComV11).map((c) => c.id) };

const datos = {
  meta: {
    version: 14, generado: HOY, descripcion: 'Datos de demostración de WithYou. Todos los nombres y datos personales son ficticios.', agregados: { 3: agregadosV3, 10: agregadosV10, 11: agregadosV11, 12: agregadosV12 },
    // Cambios sobre registros ya existentes: se aplican a instalaciones anteriores solo si el registro sigue como estaba
    cambios: {
      4: [
        { coleccion: 'viajes', id: 'V-117', si: { nombre: 'Festival electrónico Costa Sur', imagen: 'hero-ruta-van' }, poner: { imagen: 'festival-escenario', galeria: ['festival-escenario', 'grupo-amigos'] } },
        { contenido: 'creditosImagenes', clave: 'imagen', agregar: { imagen: 'festival-escenario', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' } }
      ],
      // portada del inicio: la foto del festival como primer impacto (solo si la portada conserva la foto anterior)
      5: [
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-1', si: { imagen: 'hero-ruta-van' }, poner: { imagen: 'festival-escenario', imagenTexto: 'Público frente al escenario de un festival, con luces y humo' } }
      ],
      // portada y lema nuevos: foto de la fiesta electrónica y «Viajamos Juntos a vos» (solo donde no se cambiaron)
      6: [
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-1', si: { imagen: 'festival-escenario' }, poner: { imagen: 'fiesta-escenario', imagenTexto: 'Escenario de una fiesta electrónica de noche, con reflectores azules, humo y el público con los brazos en alto' } },
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-1', si: { titulo: 'Viajá acompañado,', destacado: 'viví distinto.' }, poner: { titulo: 'Viajamos Juntos', destacado: 'a vos.' } },
        { contenido: 'agencia', si: { lema: 'Viajá acompañado, viví distinto.' }, poner: { lema: 'Viajamos Juntos a vos.' } },
        { contenido: 'creditosImagenes', clave: 'imagen', agregar: { imagen: 'fiesta-escenario', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' } }
      ],
      // lema definitivo: «¡Viajemos juntos!» (también para quien ya tenía «Viajamos Juntos a vos»), y el texto alternativo de la foto
      7: [
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-1', si: { titulo: 'Viajamos Juntos', destacado: 'a vos.' }, poner: { titulo: '¡Viajemos', destacado: 'juntos!' } },
        { contenido: 'agencia', si: { lema: 'Viajamos Juntos a vos.' }, poner: { lema: '¡Viajemos juntos!' } },
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-1', si: { imagenTexto: 'Escenario de una fiesta electrónica de noche, con luces de colores, humo y el público con los brazos y los celulares en alto' }, poner: { imagenTexto: 'Escenario de una fiesta electrónica de noche, con reflectores azules, humo y el público con los brazos en alto' } }
      ],
      // foto propia del Festival Rock en el Río (solo si el viaje conserva la foto anterior)
      8: [
        { coleccion: 'viajes', id: 'V-119', si: { nombre: 'Festival Rock en el Río', imagen: 'oeste-ruta' }, poner: { imagen: 'festival-rock-rio', galeria: ['festival-rock-rio', 'grupo-amigos'] } },
        { contenido: 'creditosImagenes', clave: 'imagen', agregar: { imagen: 'festival-rock-rio', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' } }
      ],
      // eventos primero: portada nueva (la anterior queda en el historial), página de eventos, fotos y testimonios de eventos
      9: [
        { coleccion: 'paginas', id: 'inicio', publicarSi: 1, publicada: { version: 2, fecha: HOY + 'T10:00:00', secciones: INICIO_EVENTOS }, nota: 'Portada turística original', plantillas: PLANTILLAS_INICIO },
        { coleccion: 'paginas', agregarPagina: PAGINA_EVENTOS },
        { coleccion: 'paginas', id: 'viajes', seccion: 'viajes-1', si: { texto: '{cantidad} salidas programadas por Argentina y el mundo.' }, poner: { texto: '{cantidad} salidas programadas: eventos desde Mar del Plata y viajes por Argentina y el mundo.' } },
        ...[['V-118', 'Noche de rock en el estadio', 'grupo-amigos', 'estadio-celulares'], ['V-120', 'Partido homenaje en el estadio', 'planificacion', 'estadio-noche'], ['V-121', 'Recital pop en La Plata', 'grupo-amigos', 'recital-escenario'], ['V-122', 'Musical en la calle Corrientes', 'viajera-callejon', 'corrientes-obelisco'], ['V-123', 'Clásico de fútbol en Buenos Aires', 'planificacion', 'estadio-tribunas'], ['V-124', 'Fiesta electrónica de otoño', 'hero-ruta-van', 'fiesta-escenario']]
          .map(([id, nombre, antes, ahora]) => ({ coleccion: 'viajes', id, si: { nombre, imagen: antes }, poner: { imagen: ahora, galeria: V[id].galeria } })),
        ...CREDITOS_EVENTOS.map((c) => ({ contenido: 'creditosImagenes', clave: 'imagen', agregar: c })),
        ...TESTIMONIOS_EVENTOS.map((t) => ({ contenido: 'testimonios', clave: 'id', agregar: t }))
      ],
      // menores de edad: reglas por defecto (si la agencia todavía no tiene) y punto de subida de las reservas de eventos
      10: [
        { contenido: 'agencia', faltan: ['reglasMenores'], poner: { reglasMenores: agencia.reglasMenores } },
        ...cambiosPuntos
      ],
      // salidas para menores: los datos de inscripción de Sofía (hija de María), si su ficha todavía no los tiene
      11: [
        { coleccion: 'pasajeros', id: sofiaYa.id, si: { nombre: 'Sofía', apellido: 'González' }, faltan: ['autorizadosRetiro'], poner: { autorizadosRetiro: sofiaYa.autorizadosRetiro } }
      ],
      // centro de comunicaciones: vencimientos administrativos de la plataforma (si la agencia todavía no tiene)
      12: [
        { contenido: 'agencia', faltan: ['obligaciones'], poner: { obligaciones } }
      ],
      // portada del inicio con eventos: foto del festival al atardecer (solo si la portada conserva la foto anterior)
      13: [
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-e1', si: { imagen: 'fiesta-escenario' }, poner: { imagen: 'festival-atardecer', imagenTexto: 'Público frente al escenario de un festival al atardecer, con pantallas doradas y edificios de fondo' } },
        { contenido: 'creditosImagenes', clave: 'imagen', agregar: { imagen: 'festival-atardecer', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' } }
      ],
      // portada del inicio con eventos: foto del público de un recital con las manos en alto (solo si conserva la foto anterior)
      14: [
        { coleccion: 'paginas', id: 'inicio', seccion: 'inicio-e1', si: { imagen: 'festival-atardecer' }, poner: { imagen: 'recital-manos', imagenTexto: 'Público de un recital con las manos en alto frente al escenario iluminado' } },
        { contenido: 'creditosImagenes', clave: 'imagen', agregar: { imagen: 'recital-manos', autor: 'Foto aportada por WithYou', licencia: 'Uso autorizado para la demostración', fuente: 'WithYou' } }
      ]
    }
  },
  agencia, categorias, beneficios, testimonios, galeria, creditosImagenes,
  viajes, pasajeros, consultas, reservas, cuotas, pagos, documentos, notificaciones, eventos, usuarios, promociones, paginas, comunicaciones
};

mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, JSON.stringify(datos, null, 2) + '\n', 'utf8');
console.log(`viajes ${viajes.length} · pasajeros ${pasajeros.length} · reservas ${reservas.length} · cuotas ${cuotas.length} · pagos ${pagos.length} · documentos ${documentos.length} · comunicaciones ${comunicaciones.length} · vencidas ${vencidas.length}`);
