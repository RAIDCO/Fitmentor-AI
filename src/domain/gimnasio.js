// Información registrada del gimnasio (negocio) que usa el asesor virtual (HU03)
// y la pantalla de membresía (HU09) mientras MODO_LOCAL = true.
// Cuando exista el backend, estos datos vendrán de la colección "negocio".

export const GIMNASIO = {
  nombre: 'FitMentor Gym',
  direccion: 'Av. Universidad 1001, Col. Centro',
  telefono: '449 123 4567',
  correo: 'contacto@fitmentor.example',
  horarios: [
    { dias: 'Lunes a viernes', horas: '6:00 a 22:00' },
    { dias: 'Sábado', horas: '7:00 a 15:00' },
    { dias: 'Domingo y días festivos', horas: '8:00 a 13:00' },
  ],
  planes: [
    { id: 'visita', nombre: 'Visita', precio: 60, periodo: 'día', meses: 0, incluye: 'Acceso al área de pesas y cardio por un día.' },
    { id: 'mensual', nombre: 'Mensual', precio: 450, periodo: 'mes', meses: 1, incluye: 'Acceso ilimitado, clases grupales y asesor virtual.' },
    { id: 'trimestral', nombre: 'Trimestral', precio: 1200, periodo: '3 meses', meses: 3, incluye: 'Todo lo del plan mensual con 11% de ahorro.' },
    { id: 'anual', nombre: 'Anual', precio: 4300, periodo: 'año', meses: 12, incluye: 'Todo lo del plan mensual, 2 pases de invitado al mes y valoración física trimestral.' },
  ],
  reglas: [
    'Presentar tu credencial o código de acceso al entrar.',
    'Usar toalla en los aparatos y limpiarlos después de usarlos.',
    'Regresar pesas y discos a su lugar.',
    'Usar ropa y calzado deportivo cerrado.',
    'Prohibido introducir alimentos y bebidas en envases de vidrio.',
    'Respetar los turnos en los aparatos (máximo 20 min en cardio en horas pico).',
    'Menores de 15 años solo acompañados por un adulto.',
  ],
  clases: 'Clases grupales incluidas en tu plan: spinning (L-M-V 7:00 y 19:00), funcional (M-J 8:00 y 20:00) y yoga (sábado 9:00).',
  servicios: 'Regaderas, lockers (trae tu candado), estacionamiento gratuito y bebedero de agua filtrada.',
};

export const resumenHorario = () => GIMNASIO.horarios.map((h) => `${h.dias}: ${h.horas}`).join('\n');

const resumenPlanes = () =>
  GIMNASIO.planes.map((p) => `• ${p.nombre}: $${p.precio} por ${p.periodo}. ${p.incluye}`).join('\n');

const resumenReglas = () => GIMNASIO.reglas.map((r) => `• ${r}`).join('\n');

// Preguntas frecuentes: cada entrada tiene palabras clave (sin acentos) y su respuesta.
// El asesor elige la entrada con más coincidencias.
export const FAQ = [
  {
    id: 'horario',
    claves: ['horario', 'hora', 'abren', 'abre', 'cierran', 'cierra', 'abierto', 'domingo', 'sabado', 'festivo'],
    respuesta: () => `El horario de ${GIMNASIO.nombre} es:\n${resumenHorario()}`,
  },
  {
    id: 'planes',
    claves: ['plan', 'planes', 'precio', 'precios', 'costo', 'cuesta', 'cuanto', 'membresia', 'mensualidad', 'pagar', 'pago', 'anual', 'trimestral', 'visita'],
    respuesta: () => `Estos son nuestros planes:\n${resumenPlanes()}\nPuedes ver el estado de tu plan en "Mi membresía".`,
  },
  {
    id: 'reglas',
    claves: ['regla', 'reglas', 'reglamento', 'norma', 'normas', 'permitido', 'prohibido', 'puedo llevar', 'vestimenta', 'ropa', 'toalla', 'menores', 'nino'],
    respuesta: () => `Reglamento del gimnasio:\n${resumenReglas()}`,
  },
  {
    id: 'clases',
    claves: ['clase', 'clases', 'spinning', 'yoga', 'funcional', 'grupal', 'grupales'],
    respuesta: () => GIMNASIO.clases,
  },
  {
    id: 'servicios',
    claves: ['regadera', 'regaderas', 'locker', 'lockers', 'estacionamiento', 'servicio', 'servicios', 'agua', 'bano'],
    respuesta: () => `Servicios disponibles: ${GIMNASIO.servicios}`,
  },
  {
    id: 'contacto',
    claves: ['direccion', 'donde', 'ubicacion', 'ubicados', 'telefono', 'contacto', 'correo', 'llamar'],
    respuesta: () => `Estamos en ${GIMNASIO.direccion}. Teléfono: ${GIMNASIO.telefono}. Correo: ${GIMNASIO.correo}.`,
  },
  {
    id: 'calentamiento',
    claves: ['calentar', 'calentamiento', 'estirar', 'estiramiento', 'estiramientos'],
    respuesta: () =>
      'Antes de entrenar calienta 5-10 minutos: cardio suave (caminadora o bici) y movilidad articular de hombros, cadera y tobillos. Al terminar, estira 5 minutos los músculos trabajados.',
  },
  {
    id: 'descanso',
    claves: ['descanso', 'descansar', 'dormir', 'recuperacion', 'recuperar', 'cuantos dias'],
    respuesta: () =>
      'Descansa al menos 48 horas antes de volver a trabajar fuerte el mismo grupo muscular y procura dormir 7-9 horas. Entre series, sigue el tiempo de descanso indicado en tu rutina.',
  },
  {
    id: 'hiit',
    claves: ['hiit', 'tabata', 'intervalos', 'temporizador', 'cronometro'],
    respuesta: () =>
      'Tienes un temporizador de intervalos en la pestaña "Más" con modos Tabata, HIIT 40/20 y EMOM, o puedes configurar el tuyo.',
  },
  {
    id: 'alimentacion',
    claves: ['comer', 'comida', 'dieta', 'proteina', 'proteinas', 'alimentacion', 'nutricion', 'suplemento', 'suplementos', 'creatina', 'agua'],
    respuesta: () =>
      'Como recomendación general: prioriza proteína en cada comida, verduras, frutas y agua suficiente. Para un plan de alimentación o suplementos, consulta a un nutriólogo; nuestro asesor no sustituye su valoración.',
  },
  {
    id: 'grasa',
    claves: ['bajar de peso', 'perder peso', 'adelgazar', 'grasa', 'quemar', 'abdomen', 'panza'],
    respuesta: () =>
      'Para perder grasa combina entrenamiento de fuerza 3-4 veces por semana, cardio moderado y un ligero déficit calórico sostenible. Registra tu peso y cintura en "Progreso" para ver tu avance.',
  },
  {
    id: 'musculo',
    claves: ['masa muscular', 'musculo', 'ganar masa', 'hipertrofia', 'fuerza', 'crecer'],
    respuesta: () =>
      'Para ganar fuerza y masa: entrena cada grupo muscular 2 veces por semana, aumenta poco a poco el peso (sobrecarga progresiva), come suficiente proteína y descansa bien.',
  },
];

export const RESPUESTA_GENERICA =
  'Puedo decirte qué entrenamiento te toca hoy, explicarte la técnica de un ejercicio, resumir tu progreso, calcular tus calorías y resolver dudas del gimnasio (horarios, planes, reglamento, clases y servicios). ¿Qué te gustaría saber?';
