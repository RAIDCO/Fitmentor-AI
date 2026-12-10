// Catálogo de ejercicios para generar rutinas (HU04).
// grupo: tipo de movimiento que cubre en una sesión.
// evitarEn: zonas con limitación física para las que NO se recomienda.

export const ZONAS = [
  { id: 'rodilla', etiqueta: 'Rodilla', claves: ['rodilla', 'menisco', 'ligamento', 'rotula'] },
  { id: 'espalda', etiqueta: 'Espalda', claves: ['espalda', 'lumbar', 'columna', 'hernia', 'ciatica', 'cintura baja'] },
  { id: 'hombro', etiqueta: 'Hombro', claves: ['hombro', 'manguito', 'clavicula'] },
  { id: 'muneca', etiqueta: 'Muñeca', claves: ['muneca', 'mano', 'tunel carpiano'] },
  { id: 'tobillo', etiqueta: 'Tobillo', claves: ['tobillo', 'pie', 'talon', 'aquiles'] },
  { id: 'cuello', etiqueta: 'Cuello', claves: ['cuello', 'cervical'] },
  { id: 'cadera', etiqueta: 'Cadera', claves: ['cadera'] },
];

export const EJERCICIOS = [
  // Pierna
  { id: 'sentadilla', nombre: 'Sentadilla con barra', grupo: 'pierna', evitarEn: ['rodilla', 'espalda', 'cadera'], tecnica: 'Pies al ancho de hombros, pecho alto y baja como si te sentaras; rodillas en línea con la punta de los pies.' },
  { id: 'sentadilla_goblet', nombre: 'Sentadilla goblet con mancuerna', grupo: 'pierna', evitarEn: ['rodilla', 'cadera'], tecnica: 'Sostén la mancuerna pegada al pecho, baja con la espalda recta y sube empujando con los talones.' },
  { id: 'prensa', nombre: 'Prensa de pierna', grupo: 'pierna', evitarEn: ['rodilla'], tecnica: 'Espalda baja apoyada en el respaldo; baja hasta 90° de rodilla sin despegar la cadera y sin bloquear al subir.' },
  { id: 'zancadas', nombre: 'Zancadas alternas', grupo: 'pierna', evitarEn: ['rodilla', 'tobillo', 'cadera'], tecnica: 'Da un paso largo, baja hasta que ambas rodillas formen 90° y regresa empujando con el talón delantero.' },
  { id: 'extension_cuadriceps', nombre: 'Extensión de cuádriceps', grupo: 'pierna', evitarEn: ['rodilla'], tecnica: 'Ajusta el rodillo sobre el tobillo, extiende la rodilla de forma controlada y baja lento.' },
  { id: 'peso_muerto_rumano', nombre: 'Peso muerto rumano', grupo: 'pierna', evitarEn: ['espalda'], tecnica: 'Rodillas ligeramente flexionadas, lleva la cadera atrás con la barra pegada a las piernas y espalda neutra.' },
  { id: 'puente_gluteo', nombre: 'Puente de glúteo', grupo: 'pierna', evitarEn: [], tecnica: 'Acostado boca arriba, empuja con los talones y eleva la cadera apretando glúteos; sostén 1 s arriba.' },
  { id: 'curl_femoral', nombre: 'Curl femoral en máquina', grupo: 'pierna', evitarEn: [], tecnica: 'Ajusta el rodillo arriba del talón, flexiona la rodilla sin despegar la cadera y baja controlado.' },
  { id: 'abduccion', nombre: 'Abducción de cadera en máquina', grupo: 'pierna', evitarEn: ['cadera'], tecnica: 'Espalda apoyada, abre las piernas contra la resistencia y regresa lento sin golpear el peso.' },
  { id: 'elevacion_talones', nombre: 'Elevación de talones', grupo: 'pierna', evitarEn: ['tobillo'], tecnica: 'Sube sobre las puntas de los pies lo más alto posible, pausa y baja estirando la pantorrilla.' },
  // Empuje
  { id: 'press_banca', nombre: 'Press de banca con barra', grupo: 'empuje', evitarEn: ['hombro', 'muneca'], tecnica: 'Escápulas juntas, baja la barra a la mitad del pecho con codos a 45° y empuja sin despegar la cadera.' },
  { id: 'press_mancuernas', nombre: 'Press de pecho con mancuernas', grupo: 'empuje', evitarEn: ['hombro'], tecnica: 'Baja las mancuernas a los lados del pecho de forma controlada y súbelas juntándolas arriba.' },
  { id: 'press_maquina', nombre: 'Press de pecho en máquina', grupo: 'empuje', evitarEn: [], tecnica: 'Ajusta el asiento a la altura del pecho, empuja sin bloquear codos y regresa lento.' },
  { id: 'lagartijas', nombre: 'Lagartijas', grupo: 'empuje', evitarEn: ['muneca', 'hombro'], tecnica: 'Cuerpo en línea recta de cabeza a talones, baja el pecho cerca del suelo y empuja; apoya rodillas si es necesario.' },
  { id: 'press_militar', nombre: 'Press militar con mancuernas', grupo: 'empuje', evitarEn: ['hombro', 'cuello', 'espalda'], tecnica: 'Sentado con la espalda apoyada, empuja las mancuernas sobre la cabeza sin arquear la zona lumbar.' },
  { id: 'elevaciones_laterales', nombre: 'Elevaciones laterales', grupo: 'empuje', evitarEn: ['hombro'], tecnica: 'Codos ligeramente flexionados, eleva los brazos a los lados hasta la altura de los hombros.' },
  { id: 'extension_triceps', nombre: 'Extensión de tríceps en polea', grupo: 'empuje', evitarEn: [], tecnica: 'Codos pegados al cuerpo, extiende los brazos hacia abajo y regresa sin mover los hombros.' },
  { id: 'fondos', nombre: 'Fondos en banco', grupo: 'empuje', evitarEn: ['hombro', 'muneca'], tecnica: 'Manos en el banco detrás de ti, baja doblando codos hasta 90° y empuja; mantén la espalda cerca del banco.' },
  // Tirón
  { id: 'jalon_pecho', nombre: 'Jalón al pecho', grupo: 'tiron', evitarEn: ['hombro'], tecnica: 'Agarre un poco más ancho que los hombros, lleva la barra al pecho bajando los codos y saca el pecho.' },
  { id: 'remo_sentado', nombre: 'Remo sentado en polea', grupo: 'tiron', evitarEn: [], tecnica: 'Espalda recta, jala el agarre hacia el abdomen juntando las escápulas y regresa estirando los brazos.' },
  { id: 'remo_mancuerna', nombre: 'Remo con mancuerna a una mano', grupo: 'tiron', evitarEn: ['espalda'], tecnica: 'Apoya mano y rodilla en el banco, jala la mancuerna hacia la cadera con el codo pegado al cuerpo.' },
  { id: 'remo_barra', nombre: 'Remo con barra inclinado', grupo: 'tiron', evitarEn: ['espalda'], tecnica: 'Inclina el torso a 45° con espalda neutra y jala la barra hacia el ombligo.' },
  { id: 'dominadas', nombre: 'Dominadas asistidas', grupo: 'tiron', evitarEn: ['hombro', 'muneca'], tecnica: 'Agarra la barra, jala llevando el pecho hacia ella y baja controlado hasta extender los brazos.' },
  { id: 'face_pull', nombre: 'Face pull en polea', grupo: 'tiron', evitarEn: ['cuello'], tecnica: 'Cuerda a la altura de la cara, jala separando las manos hacia las orejas con codos altos.' },
  { id: 'curl_biceps', nombre: 'Curl de bíceps con mancuernas', grupo: 'tiron', evitarEn: ['muneca'], tecnica: 'Codos fijos a los costados, sube las mancuernas girando las palmas hacia arriba y baja lento.' },
  { id: 'curl_martillo', nombre: 'Curl martillo', grupo: 'tiron', evitarEn: [], tecnica: 'Palmas mirando hacia el cuerpo, sube las mancuernas sin balancear el torso.' },
  // Core
  { id: 'plancha', nombre: 'Plancha frontal', grupo: 'core', evitarEn: ['hombro', 'muneca'], tecnica: 'Antebrazos bajo los hombros, cuerpo en línea recta, abdomen y glúteos apretados; respira normal.' },
  { id: 'dead_bug', nombre: 'Dead bug', grupo: 'core', evitarEn: [], tecnica: 'Boca arriba, brazos y piernas arriba; extiende brazo y pierna contrarios sin despegar la espalda baja.' },
  { id: 'bird_dog', nombre: 'Bird dog', grupo: 'core', evitarEn: ['muneca'], tecnica: 'En cuatro puntos, extiende brazo y pierna contrarios manteniendo la cadera nivelada.' },
  { id: 'crunch', nombre: 'Crunch abdominal', grupo: 'core', evitarEn: ['cuello', 'espalda'], tecnica: 'Rodillas flexionadas, eleva hombros del suelo contrayendo el abdomen sin jalar el cuello.' },
  { id: 'pallof', nombre: 'Press Pallof en polea', grupo: 'core', evitarEn: [], tecnica: 'De lado a la polea, empuja el agarre al frente y resiste la rotación con el abdomen.' },
  { id: 'elevacion_piernas', nombre: 'Elevación de piernas acostado', grupo: 'core', evitarEn: ['espalda', 'cadera'], tecnica: 'Boca arriba con manos bajo la cadera, sube las piernas juntas y baja sin tocar el suelo.' },
  // Cardio
  { id: 'bicicleta', nombre: 'Bicicleta estática', grupo: 'cardio', evitarEn: [], tecnica: 'Ajusta el asiento a la altura de la cadera y mantén un ritmo constante en el que puedas hablar con esfuerzo.' },
  { id: 'eliptica', nombre: 'Elíptica', grupo: 'cardio', evitarEn: [], tecnica: 'Postura erguida, empuja con piernas y brazos a ritmo constante.' },
  { id: 'caminadora', nombre: 'Caminata inclinada en caminadora', grupo: 'cardio', evitarEn: ['tobillo'], tecnica: 'Inclinación de 6 a 12%, paso firme sin sujetarte de los barandales.' },
  { id: 'remo_ergometro', nombre: 'Remo ergómetro', grupo: 'cardio', evitarEn: ['espalda'], tecnica: 'Empuja primero con las piernas, luego inclina el torso y al final jala con los brazos.' },
  { id: 'saltar_cuerda', nombre: 'Saltar la cuerda', grupo: 'cardio', evitarEn: ['rodilla', 'tobillo'], tecnica: 'Saltos pequeños sobre la punta de los pies, giro de la cuerda con las muñecas.' },
  { id: 'burpees', nombre: 'Burpees', grupo: 'cardio', evitarEn: ['rodilla', 'muneca', 'hombro', 'espalda', 'tobillo'], tecnica: 'Baja a plancha, haz una lagartija, regresa los pies y salta; mantén el abdomen firme.' },
  // Movilidad
  { id: 'gato_camello', nombre: 'Gato-camello', grupo: 'movilidad', evitarEn: [], tecnica: 'En cuatro puntos, alterna redondear y arquear la espalda lentamente siguiendo la respiración.' },
  { id: 'movilidad_cadera', nombre: 'Movilidad de cadera 90/90', grupo: 'movilidad', evitarEn: [], tecnica: 'Sentado con ambas rodillas a 90°, gira las piernas de un lado a otro con el torso erguido.' },
  { id: 'rotacion_toracica', nombre: 'Rotación torácica en el suelo', grupo: 'movilidad', evitarEn: [], tecnica: 'De lado con rodillas flexionadas, abre el brazo de arriba rotando el pecho hacia el techo.' },
  { id: 'circulos_hombro', nombre: 'Círculos de hombro con banda', grupo: 'movilidad', evitarEn: [], tecnica: 'Con la banda tensa, lleva los brazos de adelante hacia atrás sobre la cabeza de forma controlada.' },
  { id: 'estiramiento_isquios', nombre: 'Estiramiento de isquiotibiales', grupo: 'movilidad', evitarEn: [], tecnica: 'Pierna extendida sobre un banco, inclina el torso al frente con la espalda recta y sostén 30 s.' },
];
