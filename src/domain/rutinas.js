// Generación pura de rutinas según el perfil del cliente (HU04).
import { DIAS } from './constantes.js';
import { EJERCICIOS, ZONAS } from './ejercicios.js';
import { normalizar } from './texto.js';

export const MAX_HISTORIAL_RUTINAS = 20;

// Enfoques de sesión por objetivo. Cada día disponible toma el siguiente enfoque en ciclo.
// grupos: espacios de ejercicio en orden de prioridad (se recortan según el nivel).
const ENFOQUES = {
  perder_grasa: [
    { nombre: 'Cuerpo completo + cardio', grupos: ['pierna', 'empuje', 'tiron', 'cardio', 'core', 'pierna'] },
    { nombre: 'Tren inferior + cardio', grupos: ['pierna', 'pierna', 'cardio', 'core', 'pierna', 'core'] },
    { nombre: 'Tren superior + cardio', grupos: ['empuje', 'tiron', 'cardio', 'empuje', 'tiron', 'core'] },
  ],
  ganar_fuerza: [
    { nombre: 'Tren inferior', grupos: ['pierna', 'pierna', 'pierna', 'core', 'pierna', 'core'] },
    { nombre: 'Empuje (pecho, hombro y tríceps)', grupos: ['empuje', 'empuje', 'empuje', 'empuje', 'core', 'empuje'] },
    { nombre: 'Tirón (espalda y bíceps)', grupos: ['tiron', 'tiron', 'tiron', 'tiron', 'core', 'tiron'] },
  ],
  resistencia: [
    { nombre: 'Circuito cuerpo completo', grupos: ['cardio', 'pierna', 'empuje', 'tiron', 'core', 'pierna'] },
    { nombre: 'Cardio por intervalos + core', grupos: ['cardio', 'cardio', 'core', 'core', 'pierna', 'tiron'] },
    { nombre: 'Resistencia de tren inferior', grupos: ['cardio', 'pierna', 'pierna', 'core', 'pierna', 'cardio'] },
  ],
  salud_movilidad: [
    { nombre: 'Movilidad y core', grupos: ['movilidad', 'movilidad', 'core', 'core', 'movilidad', 'pierna'] },
    { nombre: 'Fuerza ligera cuerpo completo', grupos: ['movilidad', 'pierna', 'tiron', 'empuje', 'core', 'pierna'] },
    { nombre: 'Movilidad y cardio suave', grupos: ['cardio', 'movilidad', 'movilidad', 'core', 'movilidad', 'tiron'] },
  ],
};

const EJERCICIOS_POR_NIVEL = { principiante: 4, intermedio: 5, avanzado: 6 };

// Series, repeticiones y descanso (segundos) por objetivo y nivel.
const PRESCRIPCION = {
  perder_grasa: { principiante: [3, '12-15', 60], intermedio: [3, '12-15', 45], avanzado: [4, '12-15', 30] },
  ganar_fuerza: { principiante: [3, '8-10', 90], intermedio: [4, '6-8', 120], avanzado: [5, '4-6', 150] },
  resistencia: { principiante: [2, '15-20', 45], intermedio: [3, '15-20', 30], avanzado: [4, '20', 20] },
  salud_movilidad: { principiante: [2, '10-12', 60], intermedio: [3, '10-12', 60], avanzado: [3, '12', 45] },
};

const CARDIO_MIN = { principiante: '10 min', intermedio: '15 min', avanzado: '20 min' };

function prescribir(ejercicio, objetivo, nivel) {
  if (ejercicio.grupo === 'cardio') {
    return { series: 1, repeticiones: CARDIO_MIN[nivel], descansoSeg: 60 };
  }
  if (ejercicio.grupo === 'movilidad') {
    return { series: 2, repeticiones: '30 s por lado', descansoSeg: 30 };
  }
  const [series, repeticiones, descansoSeg] = PRESCRIPCION[objetivo][nivel];
  return { series, repeticiones, descansoSeg };
}

export function formatoDescanso(segundos) {
  if (segundos < 60) return `${segundos} s`;
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  return seg ? `${min} min ${seg} s` : `${min} min`;
}

// Detecta las zonas con limitación a partir del texto libre del perfil.
export function detectarLimitaciones(texto) {
  const palabras = normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
  const relleno = ` ${palabras.join(' ')} `;
  return ZONAS.filter((zona) =>
    zona.claves.some((clave) =>
      clave.includes(' ')
        ? relleno.includes(` ${clave} `)
        : palabras.some((p) => p === clave || (clave.length >= 4 && p.startsWith(clave)))
    )
  ).map((z) => z.id);
}

export const etiquetaZona = (id) => ZONAS.find((z) => z.id === id)?.etiqueta ?? id;

export function ejerciciosPermitidos(limitaciones) {
  return EJERCICIOS.filter((e) => !e.evitarEn.some((zona) => limitaciones.includes(zona)));
}

// Generador pseudoaleatorio con semilla (mulberry32) para poder repetir resultados en pruebas.
function aleatorio(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function perfilCompletoParaRutina(perfil) {
  return Boolean(perfil?.objetivo && perfil?.nivel && Array.isArray(perfil?.dias) && perfil.dias.length > 0);
}

// Genera una rutina con una sesión por cada día disponible del perfil.
export function generarRutina(perfil, { semilla = Date.now(), id, creadaEn = new Date().toISOString() } = {}) {
  if (!perfilCompletoParaRutina(perfil)) throw new Error('Completa tu perfil para generar una rutina.');
  const { objetivo, nivel } = perfil;
  const azar = aleatorio(semilla);
  const limitaciones = detectarLimitaciones(perfil.limitaciones);
  const permitidos = ejerciciosPermitidos(limitaciones);
  const enfoques = ENFOQUES[objetivo] ?? ENFOQUES.salud_movilidad;
  const cantidad = EJERCICIOS_POR_NIVEL[nivel] ?? 4;
  const diasOrdenados = DIAS.filter((d) => perfil.dias.includes(d.id));

  const sesiones = diasOrdenados.map((dia, i) => {
    const enfoque = enfoques[i % enfoques.length];
    const usados = new Set();
    const ejercicios = [];
    for (const grupo of enfoque.grupos.slice(0, cantidad)) {
      let candidatos = permitidos.filter((e) => e.grupo === grupo && !usados.has(e.id));
      // Si la limitación deja sin opciones al grupo, se sustituye por movilidad o core.
      if (candidatos.length === 0) {
        candidatos = permitidos.filter((e) => (e.grupo === 'movilidad' || e.grupo === 'core') && !usados.has(e.id));
      }
      if (candidatos.length === 0) continue;
      const elegido = candidatos[Math.floor(azar() * candidatos.length)];
      usados.add(elegido.id);
      ejercicios.push({ id: elegido.id, nombre: elegido.nombre, grupo: elegido.grupo, ...prescribir(elegido, objetivo, nivel) });
    }
    return { id: `${dia.id}-${i}`, dia: dia.id, nombreDia: dia.nombre, enfoque: enfoque.nombre, ejercicios };
  });

  return {
    id: id ?? `rutina-${semilla}`,
    creadaEn,
    objetivo,
    nivel,
    dias: diasOrdenados.map((d) => d.id),
    limitaciones,
    sesiones,
  };
}

// Al pedir una nueva sugerencia, la rutina actual pasa al inicio del historial.
export function agregarAlHistorial(estado, nueva) {
  const actual = estado?.actual ?? null;
  const historial = estado?.historial ?? [];
  return {
    actual: nueva,
    historial: actual ? [actual, ...historial].slice(0, MAX_HISTORIAL_RUTINAS) : historial,
  };
}

// Vuelve a usar una rutina del historial: la actual pasa al historial en su lugar.
export function restaurarDelHistorial(estado, id) {
  const historial = estado?.historial ?? [];
  const elegida = historial.find((r) => r.id === id);
  if (!elegida) return estado;
  const resto = historial.filter((r) => r.id !== id);
  const actual = estado?.actual ?? null;
  return {
    actual: elegida,
    historial: actual ? [actual, ...resto].slice(0, MAX_HISTORIAL_RUTINAS) : resto,
  };
}

// Texto con el que se registra una sesión en el progreso ("Lunes · Tren superior").
export const etiquetaSesion = (sesion) => `${sesion.nombreDia} · ${sesion.enfoque}`;

// Indica si la rutina ya no corresponde al perfil actual (cambió objetivo, nivel, días o limitaciones).
export function rutinaDesactualizada(rutina, perfil) {
  if (!rutina || !perfil) return false;
  const dias = DIAS.filter((d) => perfil.dias.includes(d.id)).map((d) => d.id);
  return (
    rutina.objetivo !== perfil.objetivo ||
    rutina.nivel !== perfil.nivel ||
    rutina.dias.join(',') !== dias.join(',') ||
    rutina.limitaciones.join(',') !== detectarLimitaciones(perfil.limitaciones).join(',')
  );
}

export const GRUPOS = {
  pierna: 'Pierna y glúteo',
  empuje: 'Pecho, hombro y tríceps',
  tiron: 'Espalda y bíceps',
  core: 'Core',
  cardio: 'Cardio',
  movilidad: 'Movilidad',
};

const DIA_POR_INDICE = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];

export function diaIdDeFecha(fechaTexto) {
  const [a, m, d] = fechaTexto.split('-').map(Number);
  return DIA_POR_INDICE[new Date(a, m - 1, d).getDay()];
}

// Sesión que toca hoy, o null si es día de descanso.
export function sesionDeHoy(rutina, fechaTexto) {
  if (!rutina) return null;
  const dia = diaIdDeFecha(fechaTexto);
  return rutina.sesiones.find((s) => s.dia === dia) ?? null;
}

// Siguiente sesión después de hoy (dando la vuelta a la semana).
export function proximaSesion(rutina, fechaTexto) {
  if (!rutina || rutina.sesiones.length === 0) return null;
  const orden = DIAS.map((d) => d.id);
  const hoy = orden.indexOf(diaIdDeFecha(fechaTexto));
  for (let i = 1; i <= 7; i++) {
    const dia = orden[(hoy + i) % 7];
    const sesion = rutina.sesiones.find((s) => s.dia === dia);
    if (sesion) return sesion;
  }
  return null;
}

// Volumen estimado de una sesión: series totales y minutos aproximados.
export function resumenSesion(sesion) {
  const series = sesion.ejercicios.reduce((t, e) => t + e.series, 0);
  const segundos = sesion.ejercicios.reduce((t, e) => {
    if (e.grupo === 'cardio') return t + parseInt(e.repeticiones, 10) * 60;
    return t + e.series * (45 + e.descansoSeg);
  }, 0);
  return { series, minutos: Math.round(segundos / 60 / 5) * 5 || 5 };
}
