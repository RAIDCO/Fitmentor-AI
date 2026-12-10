// Pruebas de las herramientas nuevas: calorías, IMC, 1RM, hidratación, logros, racha,
// temporizador por intervalos y sesión del día.
// Se ejecutan con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  actividadSugerida,
  calcularCalorias,
  calcularIMC,
  estimar1RM,
  indiceCinturaEstatura,
  metaVasos,
  tablaCargas,
  validarCalculadora,
} from '../src/domain/salud.js';
import { calcularLogros, diasSemana, entrenamientosPorSemana, inicioSemana, rachaSemanas } from '../src/domain/logros.js';
import { duracionTotal, formatoReloj, generarFases, validarIntervalos } from '../src/domain/intervalos.js';
import { diaIdDeFecha, generarRutina, proximaSesion, resumenSesion, sesionDeHoy } from '../src/domain/rutinas.js';

const BASE = { sexo: 'hombre', edad: '30', peso: '80', estatura: '180', actividad: 'moderado' };

test('Calorías: Mifflin-St Jeor y ajuste según objetivo', () => {
  // TMB hombre = 10*80 + 6.25*180 - 5*30 + 5 = 1780
  const r = calcularCalorias({ ...BASE, objetivo: 'resistencia' });
  assert.equal(r.tmb, 1780);
  assert.equal(r.mantenimiento, 2760); // 1780 * 1.55 = 2759 → 2760
  assert.equal(r.meta, r.mantenimiento);
  const deficit = calcularCalorias({ ...BASE, objetivo: 'perder_grasa' });
  const superavit = calcularCalorias({ ...BASE, objetivo: 'ganar_fuerza' });
  assert.ok(deficit.meta < r.meta && superavit.meta > r.meta);
  assert.equal(deficit.macros.proteina, 160); // 2 g/kg
  const mujer = calcularCalorias({ ...BASE, sexo: 'mujer', objetivo: 'resistencia' });
  assert.equal(mujer.tmb, 1610); // 1780 - 166 = 1614 → 1610
});

test('Calorías: la meta nunca baja de la TMB y los macros suman la meta', () => {
  const r = calcularCalorias({ ...BASE, actividad: 'sedentario', objetivo: 'perder_grasa' });
  assert.ok(r.meta >= r.tmb);
  const kcal = r.macros.proteina * 4 + r.macros.carbohidratos * 4 + r.macros.grasa * 9;
  assert.ok(Math.abs(kcal - r.meta) < 30, `${kcal} vs ${r.meta}`);
});

test('Calorías: valida datos y sugiere actividad por días de entrenamiento', () => {
  const e = validarCalculadora({ sexo: null, edad: '5', peso: '20', estatura: '300', actividad: 'x' });
  assert.deepEqual(Object.keys(e).sort(), ['actividad', 'edad', 'estatura', 'peso', 'sexo']);
  assert.deepEqual(validarCalculadora({ ...BASE, peso: '80,5' }), {});
  assert.equal(actividadSugerida(0), 'sedentario');
  assert.equal(actividadSugerida(3), 'moderado');
  assert.equal(actividadSugerida(7), 'muy_intenso');
});

test('IMC, rango saludable e índice cintura-estatura', () => {
  const r = calcularIMC('80', '180');
  assert.equal(r.imc, 24.7);
  assert.equal(r.categoria.id, 'normal');
  assert.equal(calcularIMC(95, 175).categoria.id, 'obesidad');
  assert.equal(calcularIMC(50, 175).categoria.id, 'bajo');
  assert.deepEqual(r.pesoSaludable, { min: 59.9, max: 80.7 });
  assert.equal(calcularIMC('', 180), null);
  assert.deepEqual(indiceCinturaEstatura(85, 180), { valor: 0.47, saludable: true });
  assert.equal(indiceCinturaEstatura(95, 170).saludable, false);
});

test('1RM: fórmulas, límites y tabla de cargas', () => {
  assert.equal(estimar1RM(100, 1), 100);
  const rm = estimar1RM(100, 5); // Epley 116.7, Brzycki 112.5
  assert.ok(rm > 112 && rm < 117);
  assert.equal(estimar1RM(100, 15), null);
  assert.equal(estimar1RM(0, 5), null);
  const tabla = tablaCargas(100);
  assert.equal(tabla[0].carga, 95);
  assert.ok(tabla.every((f) => f.carga % 2.5 === 0));
});

test('Hidratación: 35 ml/kg en vasos de 250 ml, entre 6 y 16', () => {
  assert.equal(metaVasos(80), 11);
  assert.equal(metaVasos(30), 6);
  assert.equal(metaVasos(250), 16);
  assert.equal(metaVasos(''), 8);
});

test('Semana y racha: lunes como inicio y semanas consecutivas', () => {
  assert.equal(inicioSemana('2026-12-09'), '2026-12-07'); // miércoles → lunes
  assert.equal(inicioSemana('2026-12-13'), '2026-12-07'); // domingo → lunes anterior
  assert.equal(diasSemana('2026-12-09').length, 7);
  const e = (fecha) => ({ fecha });
  // Semana actual sin entrenar todavía no rompe la racha.
  assert.equal(rachaSemanas([e('2026-12-01'), e('2026-11-24'), e('2026-11-18')], '2026-12-09'), 3);
  assert.equal(rachaSemanas([e('2026-12-08'), e('2026-12-01'), e('2026-11-10')], '2026-12-09'), 2);
  assert.equal(rachaSemanas([e('2026-11-10')], '2026-12-09'), 0);
  const semanas = entrenamientosPorSemana([e('2026-12-08'), e('2026-12-09'), e('2026-12-01')], 3, '2026-12-09');
  assert.deepEqual(semanas.map((s) => s.valor), [0, 1, 2]);
});

test('Logros: se desbloquean con los datos del cliente', () => {
  const entrenamientos = Array.from({ length: 5 }, (_, i) => ({ fecha: `2026-12-0${i + 1}`, duracionSeg: i === 0 ? 1800 : undefined }));
  const logros = calcularLogros(
    { entrenamientos, medidas: [{}], diasMeta: 3, resumen: { cambioPeso: -2.5 }, metaAguaCumplida: false, tieneCalorias: true },
    '2026-12-09'
  );
  const hecho = (id) => logros.find((l) => l.id === id).logrado;
  assert.ok(hecho('primer_entreno') && hecho('cinco') && hecho('medida') && hecho('menos2') && hecho('calorias') && hecho('en_vivo'));
  assert.ok(hecho('semana_meta'));
  assert.ok(!hecho('diez') && !hecho('agua'));
  assert.equal(logros.find((l) => l.id === 'diez').progreso, 0.5);
});

test('Intervalos: fases, duración y validación', () => {
  const fases = generarFases({ trabajo: 20, descanso: 10, rondas: 8, preparacion: 10 });
  assert.equal(fases.filter((f) => f.tipo === 'trabajo').length, 8);
  assert.equal(fases.filter((f) => f.tipo === 'descanso').length, 7); // sin descanso al final
  assert.equal(duracionTotal(fases), 10 + 8 * 20 + 7 * 10);
  assert.ok(validarIntervalos({ trabajo: 2, descanso: 10, rondas: 0 }).trabajo);
  assert.equal(formatoReloj(75), '1:15');
  assert.equal(formatoReloj(3725), '1:02:05');
});

test('Rutina: sesión de hoy, próxima sesión y resumen', () => {
  const rutina = generarRutina({ objetivo: 'ganar_fuerza', nivel: 'principiante', dias: ['lun', 'jue'], limitaciones: '' }, { semilla: 3 });
  assert.equal(diaIdDeFecha('2026-12-07'), 'lun');
  assert.equal(sesionDeHoy(rutina, '2026-12-07').dia, 'lun');
  assert.equal(sesionDeHoy(rutina, '2026-12-09'), null);
  assert.equal(proximaSesion(rutina, '2026-12-09').dia, 'jue');
  assert.equal(proximaSesion(rutina, '2026-12-11').dia, 'lun'); // da la vuelta a la semana
  const r = resumenSesion(rutina.sesiones[0]);
  assert.ok(r.series > 0 && r.minutos > 0);
});
