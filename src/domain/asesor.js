// Reglas puras del asesor virtual (HU03) y del filtro de seguridad médica (HU10).
//
// Motor de intenciones local: entiende la pregunta con palabras clave tolerantes a errores
// de escritura (distancia de edición), combina hasta dos temas en una misma respuesta y
// personaliza con los datos del cliente (perfil, rutina, progreso, calorías, agua y membresía).
// Es la estrategia de respaldo cuando el servicio de IA no responde o no está configurado.
import { DIAS, NIVELES, OBJETIVOS, etiquetaDe } from './constantes.js';
import { EJERCICIOS } from './ejercicios.js';
import { FAQ, GIMNASIO, RESPUESTA_GENERICA } from './gimnasio.js';
import { rachaSemanas } from './logros.js';
import { estadoMembresia, planPorId } from './membresia.js';
import { calcularResumen, fechaLegible, fechaLocal } from './progreso.js';
import { GRUPOS, detectarLimitaciones, etiquetaZona, formatoDescanso, proximaSesion, resumenSesion, sesionDeHoy } from './rutinas.js';
import { actividadSugerida, calcularCalorias, calcularIMC, metaVasos } from './salud.js';
import { distancia, normalizar, palabras } from './texto.js';

export const MAX_CARACTERES_MENSAJE = 500;
// Tiempo máximo de espera al servicio de IA: debajo de los 10 s del criterio de aceptación,
// dejando margen para responder con la estrategia alternativa.
export const TIEMPO_MAX_IA_MS = 8000;

export const FUENTE = {
  ia: 'ia',
  local: 'local', // estrategia alternativa (FAQ / reglas locales)
  seguridad: 'seguridad', // filtro médico
};

export const AVISO_RESPALDO =
  'Respuesta generada en modo sin conexión con la información registrada del gimnasio.';

export function validarMensaje(texto) {
  if (!texto || !texto.trim()) return 'Escribe un mensaje antes de enviarlo.';
  if (texto.length > MAX_CARACTERES_MENSAJE) {
    return `El mensaje no puede superar ${MAX_CARACTERES_MENSAJE} caracteres.`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Filtro de seguridad (HU10)
// ---------------------------------------------------------------------------

// Raíces de palabras (sin acentos) que indican dolor, lesión o una condición médica.
const PATRON_MEDICO = new RegExp(
  '\\b(' +
    [
      'dolor\\w*', 'duel[eo]n?', 'adolorid\\w*', 'lesion\\w*', 'lastim\\w*', 'fractur\\w*', 'esguin\\w*',
      'mare[oa]\\w*', 'desgarr\\w*', 'cirugi\\w*', 'operad[oa]s?', 'operaron', 'operacion\\w*',
      'medic[oa]s?', 'medicament\\w*', 'hernia\\w*', 'tendinitis', 'luxac\\w*', 'contractur\\w*',
      'desmay\\w*', 'hipertens\\w*', 'presion alta', 'diabet\\w*', 'asma\\w*', 'embaraz\\w*',
      'cardiac[oa]s?', 'infarto', 'arritmia\\w*', 'inflamad\\w*', 'inflamacion', 'hinchad\\w*',
      'fisioterap\\w*', 'enfermedad\\w*', 'sangr\\w*', 'punzada\\w*', 'torcedura\\w*', 'me torci',
      'calambre\\w*', 'entumid\\w*', 'hormigue\\w*',
    ].join('|') +
    ')\\b'
);

// Señales de posible emergencia: se responde con prioridad indicando buscar ayuda inmediata.
const PATRON_URGENTE =
  /\b(dolor (de|en el) pecho|dolor en el brazo izquierdo|no puedo respirar|me falta el aire|me desmaye|desmayo|perdi el conocimiento|infarto|convulsi\w*)\b/;

export function mencionaTemaMedico(texto) {
  return PATRON_MEDICO.test(normalizar(texto));
}

export function esPosibleEmergencia(texto) {
  return PATRON_URGENTE.test(normalizar(texto));
}

export const RESPUESTA_SEGURIDAD =
  'Noto que mencionas dolor, una lesión o una condición médica. Por tu seguridad no puedo darte indicaciones de ejercicio en este caso. ' +
  'Te recomiendo consultar a un médico o fisioterapeuta y comentarlo con un entrenador del gimnasio antes de entrenar esa zona. ' +
  'Si el dolor es intenso o repentino, suspende la actividad y busca atención médica.';

export const RESPUESTA_URGENTE =
  'Lo que describes puede ser una emergencia. Detén cualquier actividad física y llama al 911 o pide ayuda al personal del gimnasio de inmediato. ' +
  'No puedo darte indicaciones de ejercicio en esta situación.';

// ---------------------------------------------------------------------------
// Coincidencia tolerante a errores
// ---------------------------------------------------------------------------

function coincidePalabra(palabra, clave) {
  if (palabra === clave) return true;
  if (clave.length >= 4 && palabra.startsWith(clave)) return true;
  if (clave.length < 5 || Math.abs(palabra.length - clave.length) > 2) return false;
  const tolerancia = clave.length >= 8 ? 2 : 1;
  return distancia(palabra, clave) <= tolerancia;
}

// Puntaje de una intención: frases completas valen 2 y palabras clave 1.
function puntuar(lista, textoNorm, claves = [], frases = []) {
  const relleno = ` ${lista.join(' ')} `;
  let puntos = 0;
  for (const frase of frases) if (relleno.includes(` ${frase} `)) puntos += 2;
  for (const clave of claves) {
    if (clave.includes(' ')) {
      if (relleno.includes(` ${clave} `)) puntos += 1;
    } else if (lista.some((p) => coincidePalabra(p, clave))) {
      puntos += 1;
    }
  }
  return puntos;
}

// ---------------------------------------------------------------------------
// Contexto del cliente
// ---------------------------------------------------------------------------

// Admite el perfil solo (versión anterior) o el contexto completo.
function normalizarContexto(contexto) {
  if (!contexto) return { hoy: fechaLocal() };
  if (contexto.objetivo && !contexto.perfil) return { perfil: contexto, hoy: fechaLocal() };
  return { hoy: fechaLocal(), ...contexto };
}

const nombreCorto = (ctx) => (ctx.nombre ? ctx.nombre.trim().split(/\s+/)[0] : '');

function listaEjercicios(sesion) {
  return sesion.ejercicios
    .map((e, i) => `${i + 1}. ${e.nombre}: ${e.series} × ${e.repeticiones}, descanso ${formatoDescanso(e.descansoSeg)}`)
    .join('\n');
}

// Busca un ejercicio del catálogo mencionado en el texto (nombre completo o palabras clave).
export function buscarEjercicio(texto) {
  const norm = normalizar(texto);
  const lista = palabras(texto);
  let mejor = null;
  let mejorPuntos = 0;
  for (const e of EJERCICIOS) {
    const nombre = normalizar(e.nombre);
    if (norm.includes(nombre)) return e;
    const clave = palabras(e.nombre).filter((p) => p.length >= 4 && !['con', 'para', 'maquina', 'mancuerna', 'mancuernas', 'barra', 'polea'].includes(p));
    const puntos = clave.filter((c) => lista.some((p) => coincidePalabra(p, c))).length;
    const proporcion = clave.length ? puntos / clave.length : 0;
    if (puntos > mejorPuntos || (puntos === mejorPuntos && puntos > 0 && proporcion > 0.99)) {
      mejor = e;
      mejorPuntos = puntos;
    }
  }
  return mejorPuntos > 0 ? mejor : null;
}

// ---------------------------------------------------------------------------
// Intenciones personales (usan los datos del cliente)
// ---------------------------------------------------------------------------

const INTENCIONES = [
  {
    id: 'rutina_hoy',
    frases: ['que me toca', 'que entreno hoy', 'rutina de hoy', 'entreno de hoy', 'entrenamiento de hoy', 'sesion de hoy', 'toca hoy'],
    claves: ['hoy'],
    minimo: 2,
    sugerencias: ['¿Cómo se hace el primer ejercicio?', '¿Cuánto debo descansar?', 'Mi progreso'],
    responder(ctx) {
      if (!ctx.rutina) return 'Aún no tienes una rutina generada. Abre la pestaña "Rutina" y se creará con tu objetivo, nivel y días disponibles.';
      const sesion = sesionDeHoy(ctx.rutina, ctx.hoy);
      if (!sesion) {
        const proxima = proximaSesion(ctx.rutina, ctx.hoy);
        return `Hoy es tu día de descanso${nombreCorto(ctx) ? `, ${nombreCorto(ctx)}` : ''}. Recuperarte también es parte del plan.` +
          (proxima ? `\nTu próxima sesión es el ${proxima.nombreDia.toLowerCase()}: ${proxima.enfoque}.` : '');
      }
      const r = resumenSesion(sesion);
      return `Hoy toca: ${sesion.enfoque} (${r.series} series, ~${r.minutos} min).\n${listaEjercicios(sesion)}\nPuedes iniciarla en modo guiado desde Inicio con "Empezar entrenamiento".`;
    },
  },
  {
    id: 'dias_entreno',
    frases: ['cuantos dias', 'que dias', 'cuantas veces', 'dias entreno', 'dias de entrenamiento', 'dias a la semana', 'dias por semana'],
    claves: ['dias', 'veces'],
    minimo: 2,
    // Solo cuando la pregunta es sobre entrenar (no sobre descansar u horarios).
    requiere: /\b(entren\w*|ejercit\w*|gym|gimnasio|voy|ir|toca|rutina)\b/,
    excluye: /\b(descans\w*|abren|abre|horario)\b/,
    sugerencias: ['¿Qué me toca hoy?', 'Mi rutina', 'Mi progreso'],
    responder(ctx) {
      const ids = ctx.rutina?.sesiones?.map((s) => s.dia) ?? ctx.perfil?.dias ?? [];
      const nombres = DIAS.filter((d) => ids.includes(d.id)).map((d) => d.nombre.toLowerCase());
      if (nombres.length === 0) {
        return 'Aún no registras tus días disponibles. Captúralos en tu perfil y generaré una sesión para cada día.';
      }
      const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0];
      const extra = ctx.rutina ? ' Tu rutina tiene una sesión para cada uno de esos días.' : '';
      return `Entrenas ${nombres.length} ${nombres.length === 1 ? 'día' : 'días'} a la semana: ${lista}.${extra}\nSi quieres cambiarlos, edita los días disponibles en tu perfil y pide una nueva sugerencia de rutina.`;
    },
  },
  {
    id: 'rutina',
    frases: ['mi rutina', 'mi plan de entrenamiento', 'plan de entrenamiento', 'que ejercicios hago', 'que rutina'],
    claves: ['rutina', 'rutinas', 'entrenar', 'entrenamiento', 'ejercicios'],
    sugerencias: ['¿Qué me toca hoy?', 'Genera otra rutina', '¿Cómo debo calentar?'],
    responder(ctx) {
      if (!ctx.rutina) return 'Tu rutina personalizada está en la pestaña "Rutina": se genera con tu objetivo, nivel y días disponibles, y puedes pedir una nueva sugerencia cuando quieras.';
      const dias = ctx.rutina.sesiones.map((s) => `• ${s.nombreDia}: ${s.enfoque}`).join('\n');
      const lim = ctx.rutina.limitaciones?.length ? `\nSe excluyeron ejercicios no recomendados para: ${ctx.rutina.limitaciones.map(etiquetaZona).join(', ')}.` : '';
      return `Tu rutina actual (${etiquetaDe(OBJETIVOS, ctx.rutina.objetivo)}, ${etiquetaDe(NIVELES, ctx.rutina.nivel).toLowerCase()}) tiene ${ctx.rutina.sesiones.length} sesiones:\n${dias}${lim}\nEn la pestaña "Rutina" puedes ver cada ejercicio o pedir una nueva sugerencia.`;
    },
  },
  {
    id: 'nueva_rutina',
    frases: ['otra rutina', 'nueva rutina', 'cambiar rutina', 'cambiar mi rutina', 'genera otra'],
    claves: [],
    sugerencias: ['¿Qué me toca hoy?'],
    responder: () => 'Para obtener otra rutina abre la pestaña "Rutina" y toca el botón de mezclar (⇄) o "Generar nueva sugerencia". La rutina anterior se guarda en tu historial.',
  },
  {
    id: 'progreso',
    frases: ['mi progreso', 'cuanto he bajado', 'cuanto he subido', 'cuantos entrenamientos', 'como voy', 'mis avances', 'mi peso'],
    claves: ['progreso', 'avance', 'avances', 'estadisticas'],
    sugerencias: ['Mi racha', '¿Cuál es mi IMC?', '¿Qué me toca hoy?'],
    responder(ctx) {
      const p = ctx.progreso;
      if (!p || (p.entrenamientos.length === 0 && p.medidas.length === 0)) {
        return 'Todavía no tienes registros. En la pestaña "Progreso" puedes guardar tus entrenamientos, tu peso y tu cintura para ver tu avance.';
      }
      const r = calcularResumen(p, ctx.hoy);
      const partes = [`Llevas ${r.totalEntrenamientos} entrenamiento(s) registrados, ${r.entrenamientosSemana} en los últimos 7 días.`];
      if (r.pesoActual != null) {
        partes.push(`Tu peso más reciente es ${r.pesoActual} kg${r.cambioPeso != null ? ` (${r.cambioPeso > 0 ? '+' : ''}${r.cambioPeso} kg desde tu primer registro)` : ''}.`);
      }
      if (r.cinturaActual != null) {
        partes.push(`Cintura: ${r.cinturaActual} cm${r.cambioCintura != null ? ` (${r.cambioCintura > 0 ? '+' : ''}${r.cambioCintura} cm)` : ''}.`);
      }
      if (r.ultimoEntrenamiento) partes.push(`Último entrenamiento: ${fechaLegible(r.ultimoEntrenamiento)}.`);
      return partes.join('\n');
    },
  },
  {
    id: 'racha',
    frases: ['mi racha', 'cuantas semanas'],
    claves: ['racha', 'constancia'],
    sugerencias: ['Mi progreso', '¿Qué me toca hoy?'],
    responder(ctx) {
      const racha = rachaSemanas(ctx.progreso?.entrenamientos ?? [], ctx.hoy);
      if (racha === 0) return 'Aún no tienes racha activa. Registra al menos un entrenamiento esta semana para comenzarla. ¡Tú puedes!';
      return `Llevas ${racha} semana(s) seguidas entrenando. ¡Excelente constancia! Mantén al menos un entrenamiento por semana para no perderla.`;
    },
  },
  {
    id: 'calorias',
    frases: ['cuanto debo comer', 'cuantas calorias', 'mis calorias', 'mis macros'],
    claves: ['caloria', 'calorias', 'kcal', 'macros', 'macronutrientes', 'deficit', 'superavit'],
    sugerencias: ['¿Cuánta proteína?', '¿Cuál es mi IMC?', 'Agua al día'],
    responder(ctx) {
      const n = ctx.nutricion;
      if (n) {
        return `Tu plan guardado es de ${n.meta.toLocaleString('es-MX')} kcal al día (${n.estrategia.toLowerCase()}): proteína ${n.macros.proteina} g, carbohidratos ${n.macros.carbohidratos} g y grasa ${n.macros.grasa} g. Puedes recalcularlo en Más > "Calorías y macros".`;
      }
      const p = ctx.perfil;
      if (p?.sexo && p.edad && p.peso && p.estatura) {
        const r = calcularCalorias({ ...p, actividad: actividadSugerida(p.dias?.length ?? 0) });
        return `Con tu perfil, una estimación es de unas ${r.meta.toLocaleString('es-MX')} kcal al día (${r.estrategia.toLowerCase()}), con ${r.macros.proteina} g de proteína. Guárdala como tu plan en Más > "Calorías y macros".`;
      }
      return 'Usa la calculadora en la pestaña "Más" > "Calorías y macros": con tu peso, estatura, edad y actividad calcula tus calorías de mantenimiento, tu meta según tu objetivo y tus gramos de proteína, carbohidratos y grasa.';
    },
  },
  {
    id: 'imc',
    frases: ['indice de masa', 'peso ideal', 'peso saludable', 'mi imc'],
    claves: ['imc'],
    sugerencias: ['Mi progreso', '¿Cuántas calorías debo comer?'],
    responder(ctx) {
      const medidas = ctx.progreso?.medidas ?? [];
      const peso = medidas.find((m) => typeof m.peso === 'number')?.peso ?? ctx.perfil?.peso;
      const r = calcularIMC(peso, ctx.perfil?.estatura);
      if (!r) return 'En la pestaña "Más" > "Composición corporal" puedes ver tu IMC y tu rango de peso saludable cuando tu perfil tenga peso y estatura.';
      return `Con ${peso} kg y ${ctx.perfil.estatura} cm tu IMC es ${r.imc} (${r.categoria.etiqueta.toLowerCase()}). Tu rango de peso saludable es de ${r.pesoSaludable.min} a ${r.pesoSaludable.max} kg. Recuerda que el IMC no distingue músculo de grasa.`;
    },
  },
  {
    id: 'agua',
    frases: ['cuanta agua', 'agua al dia', 'vasos de agua'],
    claves: ['agua', 'hidratacion', 'hidratarme', 'tomar agua'],
    sugerencias: ['¿Cuántas calorías debo comer?', '¿Qué me toca hoy?'],
    responder(ctx) {
      const meta = metaVasos(ctx.perfil?.peso);
      const hoy = ctx.agua?.hoy;
      return `Tu meta es de ${meta} vasos de 250 ml al día (unos ${(meta * 0.25).toFixed(1)} L, calculado con 35 ml por kg).` +
        (hoy != null ? ` Hoy llevas ${hoy}. Regístralos con el botón "+" en Inicio.` : ' Regístralos con el botón "+" en Inicio.');
    },
  },
  {
    id: 'membresia',
    frases: ['mi membresia', 'mi plan del gimnasio', 'cuando vence', 'cuando se vence', 'cuando renueva', 'mi suscripcion'],
    claves: ['vence', 'vencimiento', 'renovacion', 'renovar'],
    sugerencias: ['¿Cuánto cuestan los planes?', '¿Cuál es el horario?'],
    responder(ctx) {
      const m = ctx.membresia;
      if (!m) return 'Puedes consultar tu plan, su estado y la fecha de renovación en la pestaña "Más" > "Mi membresía".';
      const plan = planPorId(m.planId);
      const e = estadoMembresia(m, ctx.hoy);
      return `Tienes el plan ${plan?.nombre ?? m.planId} (${e.etiqueta.toLowerCase()}). Tu próxima renovación es el ${fechaLegible(e.renovacion)}` +
        (e.estado !== 'vencida' ? `, en ${e.diasRestantes} día(s).` : '.') +
        ` Para cambiar de plan acude a recepción o llama al ${GIMNASIO.telefono}.`;
    },
  },
  {
    id: 'tecnica',
    frases: ['como se hace', 'como hago', 'como hacer', 'tecnica de', 'tecnica del', 'forma correcta', 'como realizo'],
    claves: ['tecnica', 'postura', 'ejecucion'],
    sugerencias: ['¿Qué me toca hoy?', '¿Cómo debo calentar?'],
    // Esta intención solo responde si encuentra el ejercicio mencionado.
    requiereEjercicio: true,
    responder(ctx, texto) {
      let e = buscarEjercicio(texto);
      if (!e && /\b(primer|primero)\b/.test(normalizar(texto)) && ctx.rutina) {
        const s = sesionDeHoy(ctx.rutina, ctx.hoy) ?? ctx.rutina.sesiones[0];
        e = EJERCICIOS.find((x) => x.id === s?.ejercicios[0]?.id) ?? null;
      }
      if (!e) return 'Dime el nombre del ejercicio (por ejemplo "¿cómo se hace la sentadilla goblet?") y te explico la técnica.';
      const limitaciones = detectarLimitaciones(ctx.perfil?.limitaciones);
      const conflicto = e.evitarEn.filter((z) => limitaciones.includes(z));
      const advertencia = conflicto.length
        ? `\nAtención: este ejercicio no se recomienda con tu limitación en ${conflicto.map(etiquetaZona).join(', ').toLowerCase()}. Consúltalo con un entrenador.`
        : '';
      return `${e.nombre} (${GRUPOS[e.grupo]}):\n${e.tecnica}${advertencia}\nUsa un peso que te permita completar todas las repeticiones con buena forma.`;
    },
  },
  {
    id: 'motivacion',
    frases: ['no tengo ganas', 'sin ganas', 'me da flojera', 'no puedo mas', 'quiero rendirme'],
    claves: ['motivacion', 'motivame', 'flojera', 'desanimado', 'desanimada', 'cansado', 'cansada'],
    sugerencias: ['¿Qué me toca hoy?', 'Mi racha'],
    responder(ctx) {
      const racha = rachaSemanas(ctx.progreso?.entrenamientos ?? [], ctx.hoy);
      const n = nombreCorto(ctx);
      return `${n ? `${n}, ` : ''}los días sin ganas son los que más cuentan. Empieza con solo 10 minutos: casi siempre terminas la sesión completa.` +
        (racha > 0 ? ` Llevas ${racha} semana(s) de racha, ¡no la pierdas!` : ' Hoy puede ser el primer día de tu racha.') +
        ' Si te sientes agotado de forma constante, descansa bien y revisa tu alimentación.';
    },
  },
  {
    id: 'ayuda',
    frases: ['que puedes hacer', 'quien eres', 'que sabes', 'en que me ayudas', 'como funcionas'],
    claves: ['ayuda', 'ayudame', 'opciones'],
    sugerencias: ['¿Qué me toca hoy?', '¿Cuál es el horario?', 'Mi progreso'],
    responder: () =>
      'Soy el asesor virtual de FitMentor. Puedo decirte qué entrenamiento te toca hoy, explicarte la técnica de un ejercicio, resumir tu progreso y tu racha, ' +
      'calcular tus calorías, tu IMC y tu meta de agua, y resolver dudas del gimnasio: horarios, planes, reglamento, clases y servicios.',
  },
];

const SUGERENCIAS_FAQ = {
  horario: ['¿Cuánto cuestan los planes?', '¿Qué clases hay?'],
  planes: ['Mi membresía', '¿Cuál es el horario?'],
  reglas: ['¿Cuál es el horario?', '¿Qué servicios hay?'],
  clases: ['¿Cuál es el horario?', '¿Cuánto cuestan los planes?'],
  servicios: ['¿Dónde están ubicados?', 'Reglamento del gimnasio'],
  contacto: ['¿Cuál es el horario?'],
  calentamiento: ['¿Qué me toca hoy?', '¿Cuánto debo descansar?'],
  descanso: ['¿Qué me toca hoy?', 'Agua al día'],
  alimentacion: ['¿Cuántas calorías debo comer?', 'Agua al día'],
  grasa: ['¿Cuántas calorías debo comer?', 'Mi progreso'],
  musculo: ['¿Cuántas calorías debo comer?', '¿Qué me toca hoy?'],
  hiit: ['¿Qué me toca hoy?'],
};

export const SUGERENCIAS_INICIALES = [
  '¿Qué me toca hoy?',
  '¿Cuál es el horario?',
  'Mi progreso',
  '¿Cuántas calorías debo comer?',
  '¿Cómo se hace la sentadilla goblet?',
  'Reglamento del gimnasio',
];

// Busca la pregunta frecuente que mejor coincide. Regresa null si ninguna coincide.
export function buscarFAQ(texto) {
  const lista = palabras(texto);
  const norm = normalizar(texto);
  let mejor = null;
  let mejorPuntaje = 0;
  for (const entrada of FAQ) {
    const puntaje = puntuar(lista, norm, entrada.claves);
    if (puntaje > mejorPuntaje) {
      mejor = entrada;
      mejorPuntaje = puntaje;
    }
  }
  return mejor;
}

// Calcula los temas detectados en el mensaje, de mayor a menor puntaje.
export function detectarTemas(texto) {
  const lista = palabras(texto);
  const norm = normalizar(texto);
  const temas = [];
  for (const intencion of INTENCIONES) {
    const puntos = puntuar(lista, norm, intencion.claves, intencion.frases);
    if (puntos >= (intencion.minimo ?? 1)) {
      if (intencion.requiereEjercicio && !buscarEjercicio(texto) && !/\b(primer|primero)\b/.test(norm)) continue;
      if (intencion.requiere && !intencion.requiere.test(norm)) continue;
      if (intencion.excluye && intencion.excluye.test(norm)) continue;
      temas.push({ tipo: 'intencion', id: intencion.id, puntos: puntos + 0.5, ref: intencion });
    }
  }
  for (const entrada of FAQ) {
    const puntos = puntuar(lista, norm, entrada.claves);
    if (puntos > 0) temas.push({ tipo: 'faq', id: entrada.id, puntos, ref: entrada });
  }
  // "¿Cómo se hace X?" con un ejercicio del catálogo, aunque no use las palabras clave.
  if (!temas.some((t) => t.id === 'tecnica') && /\bcomo\b/.test(norm) && buscarEjercicio(texto)) {
    const ref = INTENCIONES.find((i) => i.id === 'tecnica');
    temas.push({ tipo: 'intencion', id: 'tecnica', puntos: 2, ref });
  }
  return temas.sort((a, b) => b.puntos - a.puntos);
}

const SALUDO = /\b(hola|buen[oa]s|que tal|hey|saludos|que onda)\b/;
const GRACIAS = /\b(gracias|grax|muy amable|te lo agradezco)\b/;
const DESPEDIDA = /\b(adios|hasta luego|nos vemos|bye|hasta pronto)\b/;
const CONECTOR = /\b(y|tambien|ademas)\b|,/;

// Estrategia alternativa (sin IA): filtro médico, intenciones personales, preguntas frecuentes
// y reglas simples. Regresa { texto, fuente, tema, sugerencias }.
export function responderLocal(texto, contexto) {
  const ctx = normalizarContexto(contexto);
  if (esPosibleEmergencia(texto)) {
    return { texto: RESPUESTA_URGENTE, fuente: FUENTE.seguridad, tema: 'emergencia', sugerencias: [] };
  }
  if (mencionaTemaMedico(texto)) {
    return { texto: RESPUESTA_SEGURIDAD, fuente: FUENTE.seguridad, tema: 'seguridad', sugerencias: ['¿Cuál es el horario?', 'Contacto del gimnasio'] };
  }

  const norm = normalizar(texto);
  const temas = detectarTemas(texto);
  if (temas.length > 0) {
    // Hasta dos temas distintos cuando la pregunta los une ("horario y precios").
    const elegidos = [temas[0]];
    const segundo = temas.find((t) => t.id !== temas[0].id && t.puntos >= 1);
    if (segundo && CONECTOR.test(norm)) elegidos.push(segundo);
    const partes = elegidos.map((t) => (t.tipo === 'intencion' ? t.ref.responder(ctx, texto) : t.ref.respuesta(ctx.perfil)));
    const principal = elegidos[0];
    const sugerencias = (principal.tipo === 'intencion' ? principal.ref.sugerencias : SUGERENCIAS_FAQ[principal.id]) ?? [];
    const saludo = SALUDO.test(norm) ? `¡Hola${nombreCorto(ctx) ? `, ${nombreCorto(ctx)}` : ''}! ` : '';
    return { texto: saludo + partes.join('\n\n'), fuente: FUENTE.local, tema: principal.id, sugerencias };
  }

  if (GRACIAS.test(norm)) {
    return { texto: '¡Con gusto! Aquí estoy si tienes otra duda.', fuente: FUENTE.local, tema: 'gracias', sugerencias: ['¿Qué me toca hoy?', 'Mi progreso'] };
  }
  if (DESPEDIDA.test(norm)) {
    return { texto: '¡Hasta pronto! Recuerda hidratarte y descansar bien. 💪', fuente: FUENTE.local, tema: 'despedida', sugerencias: [] };
  }
  if (SALUDO.test(norm)) {
    const n = nombreCorto(ctx);
    return {
      texto: `¡Hola${n ? `, ${n}` : ''}! ${RESPUESTA_GENERICA}`,
      fuente: FUENTE.local,
      tema: 'saludo',
      sugerencias: SUGERENCIAS_INICIALES.slice(0, 4),
    };
  }
  return {
    texto: `No encontré una respuesta exacta a tu pregunta. ${RESPUESTA_GENERICA}`,
    fuente: FUENTE.local,
    tema: 'generica',
    sugerencias: SUGERENCIAS_INICIALES.slice(0, 4),
  };
}

// Tiempo de "escribiendo..." proporcional a la longitud de la respuesta (siempre menor a 2 s).
export function tiempoEscritura(respuesta) {
  return Math.min(1800, 500 + Math.round((respuesta?.length ?? 0) * 3));
}

// Rechaza la promesa si no termina dentro del tiempo límite.
export function conTiempoLimite(promesa, ms) {
  let temporizador;
  const limite = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error('Tiempo de espera agotado.')), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

