// Calculadoras puras de salud: calorías y macros, IMC, índice cintura-estatura,
// fuerza máxima estimada (1RM) e hidratación.
import { aNumero } from './texto.js';

export const SEXOS = [
  { id: 'hombre', etiqueta: 'Hombre' },
  { id: 'mujer', etiqueta: 'Mujer' },
];

export const NIVELES_ACTIVIDAD = [
  { id: 'sedentario', etiqueta: 'Sedentario', detalle: 'Poco o nada de ejercicio', factor: 1.2 },
  { id: 'ligero', etiqueta: 'Ligero', detalle: '1-2 días por semana', factor: 1.375 },
  { id: 'moderado', etiqueta: 'Moderado', detalle: '3-4 días por semana', factor: 1.55 },
  { id: 'intenso', etiqueta: 'Intenso', detalle: '5-6 días por semana', factor: 1.725 },
  { id: 'muy_intenso', etiqueta: 'Muy intenso', detalle: 'Diario o trabajo físico', factor: 1.9 },
];

export function actividadSugerida(diasPorSemana = 0) {
  if (diasPorSemana <= 0) return 'sedentario';
  if (diasPorSemana <= 2) return 'ligero';
  if (diasPorSemana <= 4) return 'moderado';
  if (diasPorSemana <= 6) return 'intenso';
  return 'muy_intenso';
}

// Ajuste calórico y proteína (g por kg) según el objetivo del perfil.
const AJUSTE_OBJETIVO = {
  perder_grasa: { factor: 0.8, proteina: 2.0, etiqueta: 'Déficit del 20%' },
  ganar_fuerza: { factor: 1.1, proteina: 1.8, etiqueta: 'Superávit del 10%' },
  resistencia: { factor: 1.0, proteina: 1.6, etiqueta: 'Mantenimiento' },
  salud_movilidad: { factor: 1.0, proteina: 1.6, etiqueta: 'Mantenimiento' },
};

export function validarCalculadora({ sexo, edad, peso, estatura, actividad }) {
  const errores = {};
  if (!sexo) errores.sexo = 'Selecciona tu sexo biológico.';
  const e = aNumero(edad);
  if (!(e >= 14 && e <= 90)) errores.edad = 'Edad entre 14 y 90 años.';
  const p = aNumero(peso);
  if (!(p >= 30 && p <= 250)) errores.peso = 'Peso entre 30 y 250 kg.';
  const h = aNumero(estatura);
  if (!(h >= 120 && h <= 230)) errores.estatura = 'Estatura entre 120 y 230 cm.';
  if (!NIVELES_ACTIVIDAD.some((n) => n.id === actividad)) errores.actividad = 'Selecciona tu nivel de actividad.';
  return errores;
}

const redondear = (n, paso = 1) => Math.round(n / paso) * paso;

// Fórmula de Mifflin-St Jeor para la tasa metabólica basal (TMB).
export function calcularCalorias({ sexo, edad, peso, estatura, actividad, objetivo }) {
  const e = aNumero(edad);
  const p = aNumero(peso);
  const h = aNumero(estatura);
  const tmb = 10 * p + 6.25 * h - 5 * e + (sexo === 'mujer' ? -161 : 5);
  const factor = NIVELES_ACTIVIDAD.find((n) => n.id === actividad)?.factor ?? 1.2;
  const mantenimiento = tmb * factor;
  const ajuste = AJUSTE_OBJETIVO[objetivo] ?? AJUSTE_OBJETIVO.salud_movilidad;
  // Nunca se recomienda bajar de la TMB.
  const meta = Math.max(mantenimiento * ajuste.factor, tmb);

  const proteina = p * ajuste.proteina;
  const grasa = Math.max(p * 0.8, (meta * 0.25) / 9);
  const carbohidratos = Math.max(0, (meta - proteina * 4 - grasa * 9) / 4);

  return {
    tmb: redondear(tmb, 10),
    mantenimiento: redondear(mantenimiento, 10),
    meta: redondear(meta, 10),
    estrategia: ajuste.etiqueta,
    macros: {
      proteina: redondear(proteina),
      grasa: redondear(grasa),
      carbohidratos: redondear(carbohidratos),
    },
  };
}

export const CATEGORIAS_IMC = [
  { id: 'bajo', etiqueta: 'Bajo peso', max: 18.5 },
  { id: 'normal', etiqueta: 'Peso saludable', max: 25 },
  { id: 'sobrepeso', etiqueta: 'Sobrepeso', max: 30 },
  { id: 'obesidad', etiqueta: 'Obesidad', max: Infinity },
];

export function calcularIMC(peso, estaturaCm) {
  const p = aNumero(peso);
  const m = aNumero(estaturaCm) / 100;
  if (!(p > 0 && m > 0)) return null;
  const imc = Math.round((p / (m * m)) * 10) / 10;
  const categoria = CATEGORIAS_IMC.find((c) => imc < c.max);
  return {
    imc,
    categoria,
    pesoSaludable: { min: Math.round(18.5 * m * m * 10) / 10, max: Math.round(24.9 * m * m * 10) / 10 },
  };
}

// Índice cintura-estatura: por debajo de 0.5 se asocia a menor riesgo cardiometabólico.
export function indiceCinturaEstatura(cintura, estaturaCm) {
  const c = aNumero(cintura);
  const h = aNumero(estaturaCm);
  if (!(c > 0 && h > 0)) return null;
  const valor = Math.round((c / h) * 100) / 100;
  return { valor, saludable: valor < 0.5 };
}

// 1RM: promedio de las fórmulas de Epley y Brzycki (válidas hasta ~12 repeticiones).
export function estimar1RM(peso, repeticiones) {
  const p = aNumero(peso);
  const r = Math.round(aNumero(repeticiones));
  if (!(p > 0 && p <= 500) || !(r >= 1 && r <= 12)) return null;
  if (r === 1) return Math.round(p * 10) / 10;
  const epley = p * (1 + r / 30);
  const brzycki = p * (36 / (37 - r));
  return Math.round(((epley + brzycki) / 2) * 10) / 10;
}

export const ZONAS_FUERZA = [
  { pct: 95, reps: '1-2', uso: 'Fuerza máxima' },
  { pct: 90, reps: '3-4', uso: 'Fuerza máxima' },
  { pct: 85, reps: '5-6', uso: 'Fuerza' },
  { pct: 80, reps: '7-8', uso: 'Fuerza / hipertrofia' },
  { pct: 75, reps: '9-10', uso: 'Hipertrofia' },
  { pct: 70, reps: '11-12', uso: 'Hipertrofia' },
  { pct: 60, reps: '15+', uso: 'Resistencia muscular' },
];

export function tablaCargas(rm) {
  return ZONAS_FUERZA.map((z) => ({ ...z, carga: Math.round((rm * z.pct) / 100 / 2.5) * 2.5 }));
}

export const ML_POR_VASO = 250;

// Meta de agua: 35 ml por kg de peso, expresada en vasos de 250 ml (entre 6 y 16).
export function metaVasos(peso) {
  const p = aNumero(peso);
  if (!(p > 0)) return 8;
  return Math.min(16, Math.max(6, Math.round((p * 35) / ML_POR_VASO)));
}
