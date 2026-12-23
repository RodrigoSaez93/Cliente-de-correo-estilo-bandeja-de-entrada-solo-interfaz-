import type {
  Attachment,
  AttachmentKind,
  FolderId,
  LabelId,
  Message,
  Sender,
} from '../types';

/* ------------------------------------------------------------------ */
/*  Utilidades deterministas                                           */
/* ------------------------------------------------------------------ */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function initialsOf(name: string): string {
  const parts = name.replace(/^Para:\s*/i, '').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ------------------------------------------------------------------ */
/*  Metadatos                                                          */
/* ------------------------------------------------------------------ */

export const LABELS: Array<{ id: LabelId; name: string; color: string }> = [
  { id: 'trabajo', name: 'Trabajo', color: '#D95F35' },
  { id: 'diseno', name: 'Diseño', color: '#7B68B0' },
  { id: 'finanzas', name: 'Finanzas', color: '#3E7D69' },
  { id: 'personal', name: 'Personal', color: '#C9922E' },
  { id: 'viajes', name: 'Viajes', color: '#3878A8' },
  { id: 'comunidad', name: 'Comunidad', color: '#AF5779' },
  { id: 'alertas', name: 'Alertas', color: '#68756C' },
];

export const LABEL_BY_ID = Object.fromEntries(LABELS.map((l) => [l.id, l])) as Record<
  LabelId,
  { id: LabelId; name: string; color: string }
>;

export const ACCOUNT = {
  name: 'Rosa Miralles',
  email: 'rosa@cauce.mail',
  tone: 1,
};

/* ------------------------------------------------------------------ */
/*  Remitentes                                                         */
/* ------------------------------------------------------------------ */

function sender(name: string, email: string, tone: number): Sender {
  return { name, email, tone };
}

const S = {
  marina: sender('Marina Ortiz', 'marina@estudionorte.co', 0),
  tomas: sender('Tomás Iglesias', 'tomas@ferrovia.studio', 5),
  andres: sender('Andrés Pardo', 'apardo@atlaslegal.es', 3),
  nerea: sender('Nerea Fuentes', 'nerea@estudionorte.co', 2),
  comite: sender('Comité de Empresa', 'comite@nebula.team', 6),
  sergio: sender('Sergio Alcalá', 'sergio@ferrovia.studio', 7),
  clara: sender('Clara Benavides', 'clara@circulodiseno.org', 4),
  hugo: sender('Hugo Alcaraz', 'hugo@nodostudio.mx', 0),
  ines: sender('Inés Zúñiga', 'ines@casalume.mx', 2),
  olivia: sender('Olivia Ferrer', 'olivia@oliviaferrer.com', 6),
  priya: sender('Priya Nair', 'priya@meridian.design', 3),
  banco: sender('Banco Aurora', 'notificaciones@bancoaurora.es', 4),
  mercado: sender('Mercado Central', 'hola@mercadocentral.co', 1),
  cartera: sender('Cartera Norte', 'resumen@carteranorte.com', 5),
  lucia: sender('Lucía Belmonte', 'lucia.belmonte@gmail.com', 2),
  gael: sender('Gael Ríos', 'gael.rios@proton.me', 7),
  marta: sender('Marta Quiroga', 'marta.quiroga@gmail.com', 4),
  raul: sender('Raúl Espinosa', 'raul.espinosa@correo.es', 0),
  jimena: sender('Jimena Robles', 'jimena.robles@gmail.com', 6),
  travesia: sender('Travesía', 'reservas@travesia.viajes', 4),
  lumen: sender('Aerolíneas Lumen', 'vuelos@lumenair.com', 1),
  casalume: sender('Casa Lume', 'hola@casalume.mx', 2),
  iker: sender('Iker Montoya', 'iker.montoya@gmail.com', 3),
  hoja: sender('La Hoja Semanal', 'hola@lahoja.semanal', 5),
  orbita: sender('Órbita Semanal', 'orbita@orbita.semanal', 0),
  circulo: sender('Círculo Diseño', 'comunidad@circulodiseno.org', 4),
  brasa: sender('Librería La Brasa', 'lecturas@labrasa.es', 7),
  seguridad: sender('Cauce Seguridad', 'seguridad@cauce.mail', 6),
  nodo: sender('Nodo Cloud', 'no-reply@nodocloud.io', 3),
  atlas: sender('Atlas Legal', 'docs@atlaslegal.es', 5),
  rosa: sender(ACCOUNT.name, ACCOUNT.email, ACCOUNT.tone),
};

/* ------------------------------------------------------------------ */
/*  Plantillas por categoría                                           */
/* ------------------------------------------------------------------ */

interface CategoryTemplate {
  id: LabelId;
  senders: Sender[];
  subjects: string[];
  openings: string[];
  details: string[];
  closings: string[];
  attachments: Array<{ name: string; kind: AttachmentKind; size: string }>;
}

const CATEGORIES: CategoryTemplate[] = [
  {
    id: 'trabajo',
    senders: [S.marina, S.tomas, S.andres, S.nerea, S.comite, S.sergio],
    subjects: [
      'Revisión del plan trimestral: últimos ajustes',
      'Notas de la reunión del martes',
      'Propuesta de calendario para el lanzamiento',
      'Feedback sobre la última iteración',
      'Presupuesto Q1: ajustes finales',
      '¿Movemos la revisión a las 16:00?',
      'Contrato de servicios: comentarios',
      'Resumen semanal del equipo',
      'Borrador de objetivos para el próximo trimestre',
      'Pendientes antes del cierre de mes',
      'Una idea para la sesión de estrategia',
      'Confirmación de vacaciones de invierno',
    ],
    openings: [
      'Hola, Rosa:\n\n¿Cómo va la semana? Te escribo para poner en común lo que salió de la reunión de ayer.',
      'Buenas, Rosa:\n\nAcabo de terminar la primera pasada y prefiero compartirla contigo antes de que avancemos más.',
      'Hola:\n\nGracias por el envío. Le he dado una vuelta con calma y hay un par de cosas que merece la pena comentar.',
      'Rosa, ¿qué tal?\n\nTe dejo por aquí los siguientes pasos que acordamos esta mañana.',
    ],
    details: [
      'He revisado las fechas con el resto del equipo y el calendario es viable, aunque nos vendría bien una semana más de margen para la fase de pruebas. Si te parece bien, lo dejamos apuntado para la próxima reunión y os paso el resumen a todos.',
      'En general lo veo muy bien encaminado. Me preocupan dos puntos: la dependencia de proveedores externos y el tiempo que dedicamos a las revisiones. Podemos hablarlo sin prisa en cuanto tengas un rato.',
      'Te paso los cambios principales para que los revises cuando puedas. No corre prisa, pero me gustaría tenerlos cerrados antes del viernes para no bloquear al resto del equipo.',
      'La parte que más dudas me genera es cómo lo contamos fuera. Quizá convenga preparar una nota breve y compartirla con el equipo antes de que salga a la luz.',
    ],
    closings: [
      '¿Te encaja que lo veamos mañana a las 10:00? Si te viene mejor otra hora, dímelo y lo movemos sin problema.\n\nUn abrazo,',
      'Cuando lo tengas, mándame tu impresión aunque sea en dos líneas. Con eso me apaño para seguir.\n\nGracias,',
      'Lo dejo en tus manos. Cualquier duda, escríbeme o llámame directamente.\n\nUn saludo,',
      'Nos vemos en la reunión del jueves. Si surge algo antes, ya sabes dónde encontrarme.\n\nUn abrazo,',
    ],
    attachments: [
      { name: 'plan-trimestral.pdf', kind: 'pdf', size: '1,8 MB' },
      { name: 'presupuesto-q1.xlsx', kind: 'sheet', size: '96 KB' },
      { name: 'notas-reunion.pdf', kind: 'pdf', size: '420 KB' },
      { name: 'contrato-servicios.pdf', kind: 'pdf', size: '2,1 MB' },
      { name: 'calendario-lanzamiento.pdf', kind: 'pdf', size: '760 KB' },
    ],
  },
  {
    id: 'diseno',
    senders: [S.clara, S.hugo, S.ines, S.olivia, S.priya],
    subjects: [
      'Sistema de diseño: tokens de color v2',
      'Pruebas de usabilidad: hallazgos clave',
      'Nuevas tipografías para la campaña de invierno',
      'Archivo fuente del rediseño',
      'Comentarios al prototipo de la bandeja',
      'Moodboard para la revista de invierno',
      '¿Nos pasamos a una retícula de 12 columnas?',
      'Ilustraciones finales: primera tanda',
      'Revisión de contraste y accesibilidad',
      'Portada: tres direcciones posibles',
      'Retoques al logotipo: versión horizontal',
      'Entrega de recursos para redes',
    ],
    openings: [
      'Hola, Rosa:\n\nYa tienes lista la siguiente ronda. Creo que por fin hemos dado con el tono que buscábamos.',
      '¡Hola!\n\nTe escribo con el resumen de lo que probamos ayer en las sesiones con usuarios. Hay sorpresas.',
      'Buenas, Rosa:\n\nAntes de que lo subamos a producción, me gustaría que echaras un ojo a estos detalles.',
      'Hola:\n\nAdjunto la entrega de esta semana. He dejado fuera un par de piezas dudosas para no meter ruido.',
    ],
    details: [
      'La respuesta ha sido muy buena en general: la jerarquía se entiende a la primera y los filtros se encuentran sin ayuda. El único punto flojo es el paso de seleccionar varios correos, que todavía genera dudas. Podemos probar una versión con la barra de acciones fija.',
      'He ajustado los contrastes para cumplir AA en todos los textos pequeños. También he reducido el peso de las líneas divisorias, que en pantallas grandes hacían demasiado ruido. Falta revisar el modo de alto contraste.',
      'La propuesta va en dos direcciones: una más editorial, con la serif como protagonista, y otra más contenida. Ambas funcionan, pero la primera tiene mucha más personalidad y no sacrifica legibilidad.',
      'Te dejo los archivos abiertos por si quieres tocar algo directamente. Las fuentes están enlazadas y los estilos usan variables, así que cambiar la paleta debería ser cuestión de minutos.',
    ],
    closings: [
      'Dime qué te parece la primera opción y seguimos por ahí.\n\nUn abrazo,',
      '¿Lo comentamos en la revisión del jueves? Llevo varias muestras impresas para verlo en papel.\n\nGracias,',
      'Cualquier comentario, aunque sea a vuelapluma, me viene genial.\n\nUn saludo,',
      'Me encantará saber qué te transmite a ti. Yo estoy bastante contenta con el resultado.\n\nUn abrazo,',
    ],
    attachments: [
      { name: 'tokens-color-v2.json', kind: 'design', size: '18 KB' },
      { name: 'hallazgos-usabilidad.pdf', kind: 'pdf', size: '3,4 MB' },
      { name: 'muestra-invierno.png', kind: 'image', size: '4,2 MB' },
      { name: 'prototipo-bandeja.fig', kind: 'design', size: '12,6 MB' },
      { name: 'moodboard.pdf', kind: 'pdf', size: '8,1 MB' },
    ],
  },
  {
    id: 'finanzas',
    senders: [S.banco, S.mercado, S.cartera],
    subjects: [
      'Tu extracto mensual está disponible',
      'Recordatorio de pago · factura 2041',
      'Resumen de inversión del trimestre',
      'Nómina de diciembre',
      'Cambios en las comisiones de tu cuenta',
      'Justificante de transferencia',
      'Gastos del mes: desglose por categorías',
      'Tu suscripción anual se renueva pronto',
      'Factura electrónica emitida',
      'Aviso de domiciliación',
    ],
    openings: [
      'Hola, Rosa:\n\nYa puedes consultar el resumen correspondiente a este periodo en tu área personal.',
      'Hola:\n\nTe enviamos la información que has solicitado sobre tus movimientos recientes.',
      'Buenas, Rosa:\n\nQueremos mantenerte al día de los cambios que afectan a tu cuenta.',
      'Hola, Rosa:\n\nAdjuntamos el justificante de la operación realizada correctamente.',
    ],
    details: [
      'El total de gastos asciende a 1.284,60 €, un 6 % menos que el mes pasado. La categoría que más ha bajado es ocio, mientras que alimentación se mantiene estable. Puedes descargar el detalle completo en PDF desde el botón inferior.',
      'Recuerda que el cargo se realizará el próximo día 28. Si necesitas modificar la cuenta de origen o el importe, puedes hacerlo hasta 48 horas antes sin coste adicional. El pago se reintentará automáticamente una sola vez.',
      'La rentabilidad acumulada del trimestre se sitúa en el 4,1 %. Hemos rebalanceado ligeramente la cartera para reducir la exposición a renta variable y aumentar la liquidez. No es una recomendación personalizada; revisa siempre tu perfil.',
      'Este documento sustituye a la factura anterior y ya incluye el descuento aplicado. Conserva el justificante para cualquier gestión futura. Si detectas alguna diferencia, responde a este correo antes de 15 días.',
    ],
    closings: [
      'Gracias por confiar en nosotros.\n\nEquipo de atención al cliente',
      'Quedamos a tu disposición para cualquier duda.\n\nUn saludo cordial,',
      'Si no reconoces esta operación, contacta con nosotros cuanto antes.\n\nAtentamente,',
      'Puedes responder directamente a este mensaje y te atenderemos lo antes posible.\n\nUn saludo,',
    ],
    attachments: [
      { name: 'extracto-diciembre.pdf', kind: 'pdf', size: '184 KB' },
      { name: 'factura-2041.pdf', kind: 'pdf', size: '142 KB' },
      { name: 'resumen-trimestral.pdf', kind: 'pdf', size: '312 KB' },
      { name: 'movimientos.csv', kind: 'sheet', size: '48 KB' },
    ],
  },
  {
    id: 'personal',
    senders: [S.lucia, S.gael, S.marta, S.raul, S.jimena],
    subjects: [
      'Comida el domingo en casa',
      'Fotos del finde en la sierra',
      '¿Te llegó bien el libro que te dejé?',
      'Cumpleaños de mamá: plan B',
      'Receta de la tarta de limón',
      'Nos vemos en el concierto',
      '¿Vienes a la exposición el sábado?',
      'Unas líneas desde Lisboa',
      'Cena de reencuentro del grupo',
      '¿Tienes libre el puente?',
      'Te mando la lista de canciones',
      'Adivina dónde estoy escribiendo esto',
    ],
    openings: [
      '¡Hola, Rosa!\n\n¿Qué tal todo? Hace demasiado que no coincidimos y te echo de menos.',
      'Holaaa:\n\nAcabo de llegar a casa y todavía me estoy riendo con lo de ayer.',
      'Rosa, guapa:\n\n¿Cómo andas? Te escribo para organizar algo antes de que se nos coma diciembre.',
      'Hey:\n\nTe escribo desde la cola del supermercado, así que perdona si esto sale atropellado.',
    ],
    details: [
      'He pensado que podríamos comer el domingo sobre las dos. Me apetece cocinar algo tranquilo y de sobremesa larga, sin mirar el reloj. Si te apetece traer algo, un postre o una botella de vino y ya está, que no se complique nadie.',
      'Al final nos quedamos en la casa de la sierra hasta el domingo. Las fotos salieron preciosas, sobre todo las del atardecer desde el mirador. Te paso una selección y el resto las subo a la carpeta compartida esta noche.',
      'Lo terminé anoche y me ha encantado. Hay un capítulo hacia la mitad que se me quedó grabado; cuando lo leas lo comentamos con calma. ¿Te lo devuelvo el jueves o prefieres que te lo acerque en persona y tomamos algo?',
      'El plan original se ha caído, así que he improvisado una alternativa: comida en casa, película antigua y si el tiempo aguanta, un paseo largo. Tú solo tienes que traer tus mejores chistes malos.',
    ],
    closings: [
      'Dime si te viene bien y lo damos por cerrado.\n\nUn beso enorme,',
      'Te llamo esta noche cuando salga del trabajo y lo hablamos con más calma.\n\nUn besote,',
      '¡Me hace mucha ilusión verte! Avísame cuando sepas algo.\n\nUn abrazo fuerte,',
      'Y perdona el rollo, que ya me conoces.\n\nUn beso,',
    ],
    attachments: [
      { name: 'fotos-sierra.zip', kind: 'image', size: '18,4 MB' },
      { name: 'receta-tarta.pdf', kind: 'pdf', size: '238 KB' },
      { name: 'plan-del-domingo.ics', kind: 'calendar', size: '4 KB' },
    ],
  },
  {
    id: 'viajes',
    senders: [S.travesia, S.lumen, S.casalume, S.iker],
    subjects: [
      'Tu reserva en Casa Lume está confirmada',
      'Itinerario: cuatro días en Oaxaca',
      'Cambio de puerta en el vuelo LM-204',
      'Check-in disponible para tu próximo viaje',
      'Recomendaciones para Lisboa',
      'Factura del hotel',
      'Tu equipaje está en camino',
      'Horarios de traslado al aeropuerto',
      'Una ruta tranquila por la costa',
      '¿Nos escapamos en febrero?',
    ],
    openings: [
      'Hola, Rosa:\n\nTodo listo para tu próxima escapada. Aquí tienes los detalles principales.',
      '¡Buenas noticias!\n\nYa puedes hacer el check-in online y elegir asiento sin coste adicional.',
      'Hola:\n\nTe escribo desde la estación. Ya he reservado las dos primeras noches y tengo una propuesta de ruta.',
      'Hola, Rosa:\n\nTe enviamos la confirmación de tu estancia y un par de recomendaciones para disfrutarla al máximo.',
    ],
    details: [
      'La llegada está prevista para las 15:20 hora local. El traslado privado te estará esperando en la salida de llegadas con un cartel con tu nombre; si el vuelo se retrasa, el conductor consulta el estado y ajusta la recogida sin coste.',
      'El centro histórico queda a diez minutos andando y hay dos mercados pequeños que merecen mucho la pena por la mañana. Para cenar, reserva con un día de antelación en los sitios de la calle principal; fuera de ahí casi todo se encuentra sin problema.',
      'La habitación incluye desayuno de temporada y acceso a la terraza. Si llegas antes de la hora de entrada, puedes dejar el equipaje en recepción. Te hemos aplicado una tarifa con cancelación gratuita hasta 72 horas antes.',
      'El vuelo sale de la terminal 2 a las 07:45. Te recomiendo estar en el aeropuerto sobre las 05:45; el mostrador de facturación abre dos horas antes. Lleva la documentación a mano porque hemos visto colas largas esta semana.',
    ],
    closings: [
      '¡Buen viaje y disfruta mucho!\n\nUn saludo,',
      'Si necesitas cambiar algo, responde a este correo y lo vemos.\n\nEquipo de Travesía',
      'Ya me cuentas qué tal. ¡Qué ganas de que llegue el día!\n\nUn abrazo,',
      'Cualquier duda de última hora, escríbeme.\n\nUn saludo,',
    ],
    attachments: [
      { name: 'itinerario-oaxaca.pdf', kind: 'pdf', size: '640 KB' },
      { name: 'reserva-casa-lume.pdf', kind: 'pdf', size: '210 KB' },
      { name: 'tarjeta-embarque.pdf', kind: 'pdf', size: '98 KB' },
      { name: 'ruta-costa.pdf', kind: 'pdf', size: '1,1 MB' },
    ],
  },
  {
    id: 'comunidad',
    senders: [S.hoja, S.orbita, S.circulo, S.brasa],
    subjects: [
      'Esta semana en La Hoja Semanal',
      '5 ideas para ordenar tu taller',
      'El boletín de Órbita #48',
      'Novedades de la comunidad de diciembre',
      'Lo que leímos esta semana',
      'Convocatoria abierta: residencia de otoño',
      'Cómo cuidar tu atención sin desconectarte',
      'Diez libros para regalar estas fiestas',
      'Un cuaderno para empezar el año',
      'La entrevista: vivir despacio, trabajar mejor',
    ],
    openings: [
      'Hola, Rosa:\n\nUna semana más, aquí tienes una selección breve de lecturas para acompañar el café.',
      '¡Hola!\n\nEsta semana nos hemos propuesto escribir menos y contar mejor las cosas. Esperamos que lo notes.',
      'Buenas:\n\nLlega el boletín con las ideas que más nos han rondado la cabeza estos días.',
      'Hola, Rosa:\n\nAntes de cerrar el año, queríamos compartir contigo algunas novedades de la comunidad.',
    ],
    details: [
      'Empezamos por una pregunta sencilla: ¿cuántas decisiones tomas al día que en realidad podrías posponer una hora? Hablamos con tres artesanas, un editor y una profesora de música sobre ritmos de trabajo más amables. Sus respuestas tienen menos que ver con la productividad y más con la atención.',
      'En la sección de herramientas probamos un cuaderno de tapas duras y papel crema que se lleva bien con plumas de punta fina. No es revolucionario, pero después de dos meses de uso diario ha aguantado viajes, cafés y alguna que otra idea a medio terminar.',
      'La convocatoria está abierta hasta el 15 de enero y busca proyectos que trabajen el territorio desde el diseño, la escritura o la imagen. Habrá seis residencias de dos semanas y acompañamiento durante todo el proceso. No hace falta tener un proyecto cerrado; basta con una intuición y ganas de ponerla en común.',
      'Esta semana recomendamos tres lecturas lentas y un pódcast para pasear. También recuperamos una conversación antigua con una encuadernadora que sigue siendo una de las que más nos ha marcado. Puedes escucharla mientras preparas la cena.',
    ],
    closings: [
      'Gracias por leer hasta aquí. Nos vemos el próximo domingo.\n\nUn abrazo,',
      'Si algo de esto te resuena, nos encantará leerte.\n\nHasta pronto,',
      'Puedes responder a este correo; lo leemos todo.\n\nUn saludo,',
      'Que tengas una semana tranquila y con buenas lecturas.\n\nUn abrazo,',
    ],
    attachments: [
      { name: 'boletin-diciembre.pdf', kind: 'pdf', size: '2,2 MB' },
      { name: 'lista-de-lecturas.pdf', kind: 'pdf', size: '310 KB' },
      { name: 'bases-residencia.pdf', kind: 'pdf', size: '450 KB' },
    ],
  },
  {
    id: 'alertas',
    senders: [S.seguridad, S.nodo, S.atlas],
    subjects: [
      'Nuevo inicio de sesión detectado',
      'Tu código de verificación',
      'Copia de seguridad completada',
      'Se ha compartido un documento contigo',
      'Alerta de espacio: almacenamiento al 90 %',
      'Factura electrónica disponible',
      'Se ha añadido un nuevo dispositivo',
      'Recordatorio: actualiza tu contraseña',
      'Invitación pendiente de aceptar',
      'Actividad inusual en tu cuenta',
    ],
    openings: [
      'Hola, Rosa:\n\nHemos detectado un nuevo inicio de sesión en tu cuenta y queremos asegurarnos de que eras tú.',
      'Hola:\n\nEste es tu código de verificación. Caduca en diez minutos y solo puede usarse una vez.',
      'Hola, Rosa:\n\nTe confirmamos que la copia de seguridad programada se ha completado correctamente.',
      'Hola:\n\nAlguien ha compartido un documento contigo. Puedes revisarlo desde el enlace seguro de tu panel.',
    ],
    details: [
      'El acceso se realizó desde un navegador Chrome en Linux, aproximadamente a las 23:14 hora peninsular. Si has sido tú, no tienes que hacer nada. Si no lo reconoces, cambia tu contraseña y cierra todas las sesiones activas cuanto antes.',
      'Tu espacio ocupado ha llegado al 90 % de la cuota. Los archivos más pesados son las copias de seguridad automáticas y los adjuntos de más de dos años. Puedes liberar espacio desde Ajustes o ampliar el plan sin perder nada de lo que ya tienes.',
      'El documento estará disponible durante treinta días. Solo las personas con el enlace pueden abrirlo, y la persona que lo comparte puede retirar el acceso en cualquier momento. No reenvíes este correo si contiene información sensible.',
      'Por seguridad, te recomendamos revisar los dispositivos vinculados y retirar los que ya no uses. También puedes activar la verificación en dos pasos si aún no la tienes; solo tardarás un par de minutos.',
    ],
    closings: [
      'Si tienes cualquier duda, responde a este mensaje.\n\nEquipo de Seguridad de Cauce',
      'Gracias por ayudarnos a mantener tu cuenta segura.\n\nUn saludo,',
      'Este es un mensaje automático; no compartas el código con nadie.\n\nEl equipo de Cauce',
      'Puedes gestionar tus preferencias desde Ajustes → Seguridad.\n\nAtentamente,',
    ],
    attachments: [
      { name: 'factura-electronica.pdf', kind: 'pdf', size: '126 KB' },
      { name: 'informe-copia-seguridad.pdf', kind: 'pdf', size: '88 KB' },
    ],
  },
];

/* Peso relativo de cada categoría al generar el correo. */
const CATEGORY_WEIGHTS: Array<[LabelId, number]> = [
  ['trabajo', 0.24],
  ['diseno', 0.14],
  ['finanzas', 0.09],
  ['personal', 0.17],
  ['viajes', 0.08],
  ['comunidad', 0.15],
  ['alertas', 0.13],
];

function pickCategory(rng: () => number): CategoryTemplate {
  const r = rng();
  let acc = 0;
  let chosen: LabelId = 'trabajo';
  for (const [id, weight] of CATEGORY_WEIGHTS) {
    acc += weight;
    if (r <= acc) {
      chosen = id;
      break;
    }
  }
  return CATEGORIES.find((c) => c.id === chosen)!;
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function firstName(fullName: string): string {
  return fullName.split(' ')[0];
}

function makeSnippet(paragraphs: string[]): string {
  const raw = paragraphs[1] ?? paragraphs[0];
  const clean = raw.replace(/\s+/g, ' ').trim();
  return clean.length > 150 ? `${clean.slice(0, 147).trimEnd()}…` : clean;
}

function bodyFromTemplate(cat: CategoryTemplate, s: Sender, idx: number): string[] {
  const opening = cat.openings[idx % cat.openings.length];
  const detail = cat.details[(idx * 3 + 1) % cat.details.length];
  const closing = cat.closings[(idx * 2 + 1) % cat.closings.length];
  return [opening, detail, closing, firstName(s.name)];
}

/* ------------------------------------------------------------------ */
/*  Mensajes destacados (redactados a mano)                            */
/* ------------------------------------------------------------------ */

interface FeaturedInput {
  id: string;
  offsetMs: number;
  sender: Sender;
  subject: string;
  paragraphs: string[];
  unread?: boolean;
  starred?: boolean;
  labels: LabelId[];
  attachments?: Attachment[];
  folder?: FolderId;
  recipientName?: string;
  recipientEmail?: string;
}

const FEATURED: FeaturedInput[] = [
  {
    id: 'in-00001',
    offsetMs: 11 * 60 * 1000,
    sender: S.marina,
    subject: 'Revisión del plan trimestral: lo que cambió',
    unread: true,
    starred: true,
    labels: ['trabajo'],
    attachments: [{ name: 'plan-trimestral-q1.pdf', size: '2,4 MB', kind: 'pdf' }],
    paragraphs: [
      'Hola, Rosa:\n\nAdjunto la versión revisada del plan trimestral. Después de la reunión del jueves recortamos el alcance de la fase dos y adelantamos la investigación de usuarios a la primera semana de enero.',
      'Lo que necesito de ti antes del miércoles: tu lectura de los objetivos de retención y una cifra aproximada para la contratación de diseño. Con eso cierro el presupuesto y lo comparto con dirección el jueves por la mañana.',
      'He marcado en verde los tres compromisos que sí o sí tienen que estar cerrados antes de que acabe el trimestre. El resto queda como deseable, así que si hay que recortar por el camino no pasa nada.',
      'Gracias por la paciencia con las vueltas de esta semana. Creo que esta versión por fin se parece a lo que queremos hacer de verdad.\n\nUn abrazo,',
      'Marina Ortiz\nDirectora de producto · Estudio Norte',
    ],
  },
  {
    id: 'in-00002',
    offsetMs: 38 * 60 * 1000,
    sender: S.banco,
    subject: 'Tu extracto de diciembre ya está disponible',
    unread: true,
    labels: ['finanzas'],
    attachments: [{ name: 'extracto-diciembre.pdf', size: '184 KB', kind: 'pdf' }],
    paragraphs: [
      'Hola, Rosa:\n\nYa puedes consultar el extracto de tu cuenta correspondiente a diciembre. Lo encontrarás adjunto a este mensaje y también en tu área personal.',
      'Durante este periodo se han registrado 34 movimientos. El saldo disponible a cierre es de 4.218,76 € y el próximo cargo previsto es la domiciliación del alquiler el día 1.',
      'Si detectas alguna operación que no reconoces, puedes marcarla como dudosa desde la propia aplicación o responder a este correo. Nuestro equipo la revisará en menos de 24 horas.',
      'Gracias por confiar en Banco Aurora.\n\nEquipo de atención al cliente',
    ],
  },
  {
    id: 'in-00003',
    offsetMs: 84 * 60 * 1000,
    sender: S.lucia,
    subject: 'Comida el domingo en casa (y tarta de limón)',
    labels: ['personal'],
    attachments: [{ name: 'plan-del-domingo.ics', size: '4 KB', kind: 'calendar' }],
    paragraphs: [
      '¡Hola, Rosa!\n\n¿Qué tal todo? Hace demasiado que no coincidimos y te echo de menos, así que he decidido que toca comida en casa este domingo.',
      'He pensado que podríamos comer sobre las dos. Me apetece cocinar algo tranquilo y de sobremesa larga, sin mirar el reloj. Voy a hacer la tarta de limón que te gusta; tú solo tienes que traer tu mejor historia de estas semanas.',
      'Si el tiempo aguanta, después podemos dar un paseo hasta el mirador. Hay sitio de sobra para quedarte a dormir si se alarga la tarde.',
      'Dime si te viene bien y lo damos por cerrado.\n\nUn beso enorme,',
      'Lucía',
    ],
  },
  {
    id: 'in-00004',
    offsetMs: 2 * 3600 * 1000 + 5 * 60 * 1000,
    sender: S.clara,
    subject: 'Notas del taller de tipografía',
    unread: true,
    labels: ['diseno'],
    attachments: [
      { name: 'notas-taller-tipografia.pdf', size: '1,2 MB', kind: 'pdf' },
      { name: 'muestra-invierno.png', size: '4,2 MB', kind: 'image' },
    ],
    paragraphs: [
      'Hola, Rosa:\n\nGracias por venir ayer al taller. Te mando las notas que tomamos entre todos y un par de muestras de la fuente que probamos para la cabecera de invierno.',
      'Me quedo con una idea que salió al final: la diferencia entre una jerarquía que se impone y otra que simplemente acompaña. Creo que nuestra bandeja debería ir por el segundo camino, aunque eso nos obligue a renunciar a más de un énfasis.',
      'En el PDF están los ejercicios y las referencias que mencioné. La muestra en PNG es solo una primera aproximación; si te gusta la dirección, preparo tres variantes con distintos pesos y las vemos con calma.',
      '¿Lo comentamos en la revisión del jueves? Llevo varias muestras impresas para verlo en papel.\n\nGracias,',
      'Clara Benavides\nCírculo Diseño',
    ],
  },
  {
    id: 'in-00005',
    offsetMs: 3 * 3600 * 1000 + 10 * 60 * 1000,
    sender: S.hugo,
    subject: 'Propuesta: identidad para la nueva temporada',
    unread: true,
    starred: true,
    labels: ['trabajo', 'diseno'],
    attachments: [{ name: 'propuesta-identidad.pdf', size: '6,8 MB', kind: 'pdf' }],
    paragraphs: [
      'Buenas, Rosa:\n\nAcabo de terminar la primera pasada y prefiero compartirla contigo antes de que avancemos más. La idea de partida era sencilla: si el correo es un cauce, la identidad debía moverse como el agua, sin aspavientos.',
      'Adjunto la propuesta completa. Hay dos direcciones: una más editorial, con la serif como protagonista, y otra más contenida. Ambas funcionan, pero la primera tiene mucha más personalidad y no sacrifica legibilidad.',
      'Si te encaja, el siguiente paso sería definir los tokens de color y las reglas de composición para la bandeja y el lector. Son unas dos semanas de trabajo, siempre que no nos metamos con el logotipo otra vez.',
      'Me encantará saber qué te transmite a ti. Yo estoy bastante contenta con el resultado.\n\nUn abrazo,',
      'Hugo Alcaraz\nNodo Studio',
    ],
  },
  {
    id: 'in-00006',
    offsetMs: 4 * 3600 * 1000 + 45 * 60 * 1000,
    sender: S.travesia,
    subject: 'Tu viaje a Oaxaca, casi listo',
    labels: ['viajes'],
    attachments: [{ name: 'itinerario-oaxaca.pdf', size: '640 KB', kind: 'pdf' }],
    paragraphs: [
      'Hola, Rosa:\n\nTodo listo para tu próxima escapada. Te adjuntamos el itinerario definitivo de los cuatro días y los datos de la estancia en Casa Lume.',
      'La llegada está prevista para las 15:20 hora local. El traslado privado te estará esperando en la salida de llegadas con un cartel con tu nombre; si el vuelo se retrasa, el conductor consulta el estado y ajusta la recogida sin coste.',
      'El centro histórico queda a diez minutos andando y hay dos mercados pequeños que merecen mucho la pena por la mañana. Para cenar, reserva con un día de antelación en los sitios de la calle principal; fuera de ahí casi todo se encuentra sin problema.',
      '¡Buen viaje y disfruta mucho!\n\nUn saludo,',
      'Equipo de Travesía',
    ],
  },
  {
    id: 'in-00007',
    offsetMs: 6 * 3600 * 1000 + 15 * 60 * 1000,
    sender: S.hoja,
    subject: 'Esta semana en La Hoja Semanal',
    labels: ['comunidad'],
    paragraphs: [
      'Hola, Rosa:\n\nUna semana más, aquí tienes una selección breve de lecturas para acompañar el café. Esta vez el hilo conductor es la atención: qué hacemos con ella y quién decide dónde va.',
      'Empezamos por una pregunta sencilla: ¿cuántas decisiones tomas al día que en realidad podrías posponer una hora? Hablamos con tres artesanas, un editor y una profesora de música sobre ritmos de trabajo más amables.',
      'En la sección de herramientas probamos un cuaderno de tapas duras y papel crema que se lleva bien con plumas de punta fina. No es revolucionario, pero después de dos meses de uso diario ha aguantado viajes, cafés y alguna que otra idea a medio terminar.',
      'Gracias por leer hasta aquí. Nos vemos el próximo domingo.\n\nUn abrazo,',
      'El equipo de La Hoja',
    ],
  },
  {
    id: 'in-00008',
    offsetMs: 8 * 3600 * 1000 + 2 * 60 * 1000,
    sender: S.seguridad,
    subject: 'Nuevo inicio de sesión detectado',
    unread: true,
    labels: ['alertas'],
    paragraphs: [
      'Hola, Rosa:\n\nHemos detectado un nuevo inicio de sesión en tu cuenta y queremos asegurarnos de que eras tú.',
      'El acceso se realizó desde un navegador Chrome en Linux, aproximadamente a las 23:14 hora peninsular. Si has sido tú, no tienes que hacer nada.',
      'Si no lo reconoces, cambia tu contraseña y cierra todas las sesiones activas cuanto antes. También puedes revisar los dispositivos vinculados desde Ajustes → Seguridad.',
      'Gracias por ayudarnos a mantener tu cuenta segura.\n\nEquipo de Seguridad de Cauce',
    ],
  },
  {
    id: 'in-00009',
    offsetMs: 26 * 3600 * 1000,
    sender: S.tomas,
    subject: 'Notas de la reunión del martes',
    labels: ['trabajo'],
    attachments: [{ name: 'notas-reunion.pdf', size: '420 KB', kind: 'pdf' }],
    paragraphs: [
      'Hola, Rosa:\n\nTe dejo por aquí las notas de la reunión del martes, que al final se alargó más de lo previsto.',
      'Acordamos retrasar el lanzamiento una semana para no pisarnos con la campaña de invierno. Marina se encarga de avisar a dirección y Nerea de reorganizar el calendario de contenidos. Lo nuestro queda libre hasta el día 8.',
      'He marcado en el documento las tres decisiones que todavía necesitan tu visto bueno. No corre prisa, pero me gustaría tenerlas cerradas antes del viernes.',
      'Nos vemos en la reunión del jueves. Si surge algo antes, ya sabes dónde encontrarme.\n\nUn abrazo,',
      'Tomás',
    ],
  },
  {
    id: 'in-00010',
    offsetMs: 28 * 3600 * 1000 + 20 * 60 * 1000,
    sender: S.marta,
    subject: 'Fotos del finde en la sierra',
    labels: ['personal'],
    attachments: [{ name: 'fotos-sierra.zip', size: '18,4 MB', kind: 'image' }],
    paragraphs: [
      'Holaaa:\n\nAcabo de llegar a casa y todavía me estoy riendo con lo de ayer. Te mando las fotos del finde en la sierra antes de que se me olvide.',
      'Al final nos quedamos hasta el domingo. Las fotos salieron preciosas, sobre todo las del atardecer desde el mirador. Te paso una selección y el resto las subo a la carpeta compartida esta noche.',
      'La próxima tenemos que volver con más comida y menos planes. Propongo repetir en enero, que ya sabemos dónde aparcar y qué chimenea funciona.',
      'Te llamo esta noche cuando salga del trabajo y lo hablamos con más calma.\n\nUn besote,',
      'Marta',
    ],
  },
];

function featuredToMessage(f: FeaturedInput, now: number, snippetOverride?: string): Message {
  const idx = Number(f.id.split('-')[1]) - 1;
  const cat = CATEGORIES.find((c) => f.labels.includes(c.id));
  const paragraphs = f.paragraphs;
  return {
    id: f.id,
    folder: f.folder ?? 'inbox',
    sender: f.sender,
    recipientName: f.recipientName,
    recipientEmail: f.recipientEmail,
    subject: f.subject,
    snippet:
      snippetOverride ??
      (idx === 1 && cat
        ? 'Ya puedes consultar el extracto de diciembre. Saldo disponible a cierre: 4.218,76 €.'
        : makeSnippet(paragraphs)),
    paragraphs,
    timestamp: now - f.offsetMs,
    unread: f.unread ?? false,
    starred: f.starred ?? false,
    labels: f.labels,
    attachments: f.attachments ?? [],
  };
}

/* ------------------------------------------------------------------ */
/*  Generadores auxiliares                                             */
/* ------------------------------------------------------------------ */

function generateInboxMessages(now: number, count: number): Message[] {
  const rng = mulberry32(20261221);
  const messages: Message[] = [];
  const generatedCount = count - FEATURED.length;

  for (let i = 0; i < generatedCount; i++) {
    const cat = pickCategory(rng);
    const s = pick(rng, cat.senders);
    const subject = pick(rng, cat.subjects);
    const paragraphs = bodyFromTemplate(cat, s, i + 3);
    const hasAttachment = rng() < 0.16;
    const attachmentTpl = pick(rng, cat.attachments);
    const timestamp =
      now - (26 * 60 + i * 12.5 + rng() * 4) * 60 * 1000;
    const secondLabel = rng() < 0.2 ? pick(rng, CATEGORIES).id : null;
    const labels: LabelId[] = secondLabel && secondLabel !== cat.id ? [cat.id, secondLabel] : [cat.id];

    messages.push({
      id: `in-${String(i + FEATURED.length + 1).padStart(5, '0')}`,
      folder: 'inbox',
      sender: s,
      subject,
      snippet: makeSnippet(paragraphs),
      paragraphs,
      timestamp,
      unread: rng() < 0.235,
      starred: rng() < 0.065,
      labels,
      attachments: hasAttachment ? [{ ...attachmentTpl }] : [],
    });
  }

  messages.sort((a, b) => b.timestamp - a.timestamp);
  return messages;
}

const SENT_SUBJECTS = [
  'Re: Revisión del plan trimestral',
  'Notas del proyecto · semana 51',
  'Gracias por el envío',
  'Propuesta de fechas para enero',
  'Presupuesto revisado',
  'Re: Identidad para la nueva temporada',
  'Confirmación de la reserva',
  'Lista de lecturas para el club',
  'Seguimiento de la entrega',
  'Comida del domingo: confirmado',
  'Re: Notas del taller de tipografía',
  'Documentación firmada',
  'Ideas para la próxima sesión',
  'Re: Tu viaje a Oaxaca',
  'Detalles del encuentro',
  'Facturas de noviembre',
];

const SENT_BODIES = [
  'Hola:\n\nTe escribo para confirmar que lo revisado en la reunión me parece bien. Podemos seguir adelante con el calendario tal y como lo planteamos.',
  'Adjunto la versión con los cambios que comentamos. He intentado dejarlo lo más claro posible; si hay algo que no encaja, dímelo y lo ajustamos.',
  'Muchas gracias por el envío y por la rapidez. Le echo un ojo esta tarde y te digo algo antes de que acabe el día.',
  'Quedo a la espera de tu respuesta. Cuando quieras lo vemos con calma y cerramos los últimos detalles.',
  'Un placer, como siempre. Nos vemos pronto.\n\nUn abrazo,',
];

function generateSentAndDrafts(now: number): Message[] {
  const rng = mulberry32(77123);
  const result: Message[] = [];
  const allSenders = CATEGORIES.flatMap((c) => c.senders);

  for (let i = 0; i < 128; i++) {
    const target = allSenders[Math.floor(rng() * allSenders.length)];
    const paragraphs = [SENT_BODIES[i % SENT_BODIES.length], SENT_BODIES[(i + 2) % SENT_BODIES.length], 'Rosa'];
    result.push({
      id: `se-${String(i + 1).padStart(4, '0')}`,
      folder: 'sent',
      sender: S.rosa,
      recipientName: target.name,
      recipientEmail: target.email,
      subject: SENT_SUBJECTS[i % SENT_SUBJECTS.length],
      snippet: makeSnippet(paragraphs),
      paragraphs,
      timestamp: now - (3.5 * 3600 * 1000 + i * 7.4 * 3600 * 1000 + rng() * 3600 * 1000),
      unread: false,
      starred: rng() < 0.08,
      labels: i % 5 === 0 ? ['trabajo'] : [],
      attachments: i % 9 === 0 ? [{ name: 'documento-adjunto.pdf', kind: 'pdf', size: '340 KB' }] : [],
    });
  }

  const drafts = [
    {
      to: S.marina,
      subject: 'Objetivos de retención · borrador',
      body: 'Hola, Marina:\n\nTe mando mi lectura de los objetivos antes de la reunión del miércoles. Hay un par de matices que todavía quiero afinar…',
      labels: ['trabajo'] as LabelId[],
    },
    {
      to: S.lucia,
      subject: 'Re: Comida el domingo en casa',
      body: '¡Me apunto! Llevo el vino y una sorpresa para el postre. ¿Necesitas que llegue antes para ayudar con algo?',
      labels: ['personal'] as LabelId[],
    },
    {
      to: S.clara,
      subject: 'Ideas para la revista de invierno',
      body: 'Clara, he estado dándole vueltas a la portada y creo que hay una manera sencilla de…',
      labels: ['diseno'] as LabelId[],
    },
    {
      to: S.travesia,
      subject: 'Consulta sobre el traslado',
      body: 'Hola, quería preguntar si es posible cambiar la hora del traslado de llegada al aeropuerto…',
      labels: ['viajes'] as LabelId[],
    },
    {
      to: S.hugo,
      subject: '(sin asunto)',
      body: 'Hugo, gracias por la propuesta. Me gustaría comentar la dirección editorial antes de que…',
      labels: ['diseno'] as LabelId[],
    },
  ];

  drafts.forEach((d, i) => {
    result.push({
      id: `dr-${String(i + 1).padStart(3, '0')}`,
      folder: 'drafts',
      sender: S.rosa,
      recipientName: d.to.name,
      recipientEmail: d.to.email,
      subject: d.subject,
      snippet: d.body.slice(0, 148) + (d.body.length > 148 ? '…' : ''),
      paragraphs: [d.body],
      timestamp: now - (i * 3.2 + 0.6) * 3600 * 1000,
      unread: false,
      starred: false,
      labels: d.labels,
      attachments: [],
    });
  });

  return result;
}

function generateArchive(now: number): Message[] {
  const rng = mulberry32(90817);
  const result: Message[] = [];
  for (let i = 0; i < 42; i++) {
    const cat = pickCategory(rng);
    const s = pick(rng, cat.senders);
    const subject = pick(rng, cat.subjects);
    const paragraphs = bodyFromTemplate(cat, s, i + 17);
    result.push({
      id: `ar-${String(i + 1).padStart(4, '0')}`,
      folder: 'archived',
      sender: s,
      subject,
      snippet: makeSnippet(paragraphs),
      paragraphs,
      timestamp: now - (3 + i * 1.35 + rng() * 0.8) * 24 * 3600 * 1000,
      unread: false,
      starred: rng() < 0.12,
      labels: [cat.id],
      attachments:
        rng() < 0.22 ? [{ ...pick(rng, cat.attachments) }] : [],
    });
  }
  return result;
}

function generateSpam(now: number): Message[] {
  const rng = mulberry32(424242);
  const spamSenders: Sender[] = [
    sender('Premios Relámpago', 'gana@premios-relampago.biz', 3),
    sender('Cripto Faro', 'alertas@criptofaro.io', 5),
    sender('Herencia Express', 'notificacion@herencia-express.top', 0),
    sender('Ofertas Increíbles', 'ofertas@increibles.shop', 6),
    sender('Soporte Técnico', 'ayuda@cuenta-verificacion.help', 1),
  ];
  const subjects = [
    '¡Has sido seleccionada para un premio de 2.000 €!',
    'Multiplica tus ahorros ×10 esta semana',
    'Tiene un paquete retenido en aduanas',
    'Últimas horas: 90 % de descuento',
    'Verifica tu cuenta en 24 horas o será suspendida',
    'Oferta exclusiva solo para ti',
  ];
  return Array.from({ length: 24 }, (_, i) => {
    const s = spamSenders[i % spamSenders.length];
    const paragraphs = [
      `Hola:\n\n${subjects[i % subjects.length]} No dejes pasar esta oportunidad única.`,
      'Nuestros clientes ya están disfrutando de beneficios exclusivos. Responde a este correo para reclamar tu acceso inmediato.',
      'Haz clic en el enlace antes de que caduque la promoción. Plazas limitadas.',
    ];
    return {
      id: `sp-${String(i + 1).padStart(3, '0')}`,
      folder: 'spam' as FolderId,
      sender: s,
      subject: subjects[i % subjects.length],
      snippet: paragraphs[0].replace(/\s+/g, ' '),
      paragraphs,
      timestamp: now - (i * 9.5 + rng() * 5) * 3600 * 1000,
      unread: true,
      starred: false,
      labels: (i % 2 === 0 ? ['alertas'] : ['finanzas']) as LabelId[],
      attachments: [],
    };
  });
}

/* ------------------------------------------------------------------ */
/*  API pública                                                        */
/* ------------------------------------------------------------------ */

export interface MailboxData {
  messages: Message[];
  generatedAt: number;
  generationMs: number;
}

/**
 * Construye el buzón completo: 10.000 mensajes en la bandeja de entrada
 * más enviados, borradores, archivados y spam. Es determinista.
 */
export function buildMailbox(now = Date.now(), inboxCount = 10000): MailboxData {
  const t0 = performance.now();
  const inbox = FEATURED.map((f) => featuredToMessage(f, now));
  inbox.push(...generateInboxMessages(now, inboxCount));
  inbox.sort((a, b) => b.timestamp - a.timestamp);

  // El primer mensaje se muestra abierto al entrar: lo marcamos como leído.
  if (inbox[0]) inbox[0].unread = false;

  const messages = [
    ...inbox,
    ...generateSentAndDrafts(now),
    ...generateArchive(now),
    ...generateSpam(now),
  ];

  return {
    messages,
    generatedAt: now,
    generationMs: performance.now() - t0,
  };
}
