// Pruebas unitarias de HU03 (asesor), HU04 (rutina), HU06 (progreso) y HU09 (membresía).
// Se ejecutan con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FUENTE,
  MAX_CARACTERES_MENSAJE,
  TIEMPO_MAX_IA_MS,
  buscarFAQ,
  conTiempoLimite,
  mencionaTemaMedico,
  responderLocal,
  validarMensaje,
} from '../src/domain/asesor.js';
import { EJERCICIOS } from '../src/domain/ejercicios.js';
import { agregarAlHistorial, detectarLimitaciones, generarRutina, rutinaDesactualizada } from '../src/domain/rutinas.js';
import {
  calcularResumen,
  crearMedida,
  eliminarRegistro,
  esFechaValida,
  guardarRegistro,
  ordenarRecientes,
  validarEntrenamiento,
  validarMedidas,
} from '../src/domain/progreso.js';
import { crearMembresiaInicial, estadoMembresia, proximaRenovacion } from '../src/domain/membresia.js';

// ---------- HU03: Asesor virtual ----------

test('HU03: acepta mensajes de hasta 500 caracteres y rechaza los más largos', () => {
  assert.equal(MAX_CARACTERES_MENSAJE, 500);
  assert.equal(validarMensaje('a'.repeat(500)), null);
  assert.match(validarMensaje('a'.repeat(501)), /500/);
});

test('HU03: no permite enviar mensajes vacíos o solo con espacios', () => {
  assert.ok(validarMensaje(''));
  assert.ok(validarMensaje('   \n\t '));
  assert.ok(validarMensaje(null));
  assert.equal(validarMensaje('¿A qué hora abren?'), null);
});

test('HU03/HU10: detecta dolor, lesiones y condiciones médicas (con o sin acentos)', () => {
  for (const texto of [
    'Me duele la rodilla al hacer sentadilla',
    'Tengo una lesión en el hombro',
    'tengo una lesion vieja',
    'Tuve una fractura el año pasado',
    'Me hice un esguince',
    'Siento mareo cuando corro',
    'Tengo un desgarre',
    'Me hicieron cirugía de menisco',
    'Mi médico dice que descanse',
    'Tengo dolor de espalda',
  ]) {
    assert.ok(mencionaTemaMedico(texto), texto);
  }
  for (const texto of ['¿Qué horario tienen?', 'Quiero registrar mi medición de cintura', 'Me gusta el cardio']) {
    assert.ok(!mencionaTemaMedico(texto), texto);
  }
});

test('HU03/HU10: ante dolor o lesión no da ejercicios y recomienda a un profesional', () => {
  const r = responderLocal('Me duele la rodilla, ¿qué ejercicios de pierna hago?');
  assert.equal(r.fuente, FUENTE.seguridad);
  assert.match(r.texto, /no puedo darte indicaciones de ejercicio/i);
  assert.match(r.texto, /médico|fisioterapeuta|entrenador/);
});

test('HU03: la estrategia alternativa responde horarios, planes y reglas con datos del gimnasio', () => {
  assert.equal(buscarFAQ('¿A qué hora abren el domingo?').id, 'horario');
  assert.equal(buscarFAQ('¿Cuánto cuesta el plan anual?').id, 'planes');
  assert.equal(buscarFAQ('¿Cuáles son las reglas del gimnasio?').id, 'reglas');
  const horario = responderLocal('Horarios por favor');
  assert.equal(horario.fuente, FUENTE.local);
  assert.match(horario.texto, /Lunes a viernes: 6:00 a 22:00/);
  assert.match(responderLocal('precios de la membresía').texto, /\$450/);
});

test('HU03: sin coincidencia en FAQ da una respuesta genérica de respaldo', () => {
  const r = responderLocal('xyz qwerty');
  assert.equal(r.fuente, FUENTE.local);
  assert.equal(r.tema, 'generica');
});

test('HU03: el límite de espera de la IA es menor a 10 s y corta respuestas lentas', async () => {
  assert.ok(TIEMPO_MAX_IA_MS < 10000);
  await assert.rejects(conTiempoLimite(new Promise(() => {}), 20), /Tiempo de espera/);
  assert.equal(await conTiempoLimite(Promise.resolve('ok'), 50), 'ok');
});

// ---------- HU04: Rutina sugerida ----------

const PERFIL = { objetivo: 'ganar_fuerza', nivel: 'intermedio', dias: ['vie', 'lun', 'mie'], limitaciones: '' };

test('HU04: genera una sesión por cada día disponible, en orden de la semana', () => {
  const rutina = generarRutina(PERFIL, { semilla: 1 });
  assert.equal(rutina.sesiones.length, 3);
  assert.deepEqual(rutina.sesiones.map((s) => s.dia), ['lun', 'mie', 'vie']);
  for (const dias of [['lun'], ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']]) {
    assert.equal(generarRutina({ ...PERFIL, dias }, { semilla: 2 }).sesiones.length, dias.length);
  }
});

test('HU04: cada ejercicio tiene nombre, series, repeticiones y descanso', () => {
  for (const objetivo of ['perder_grasa', 'ganar_fuerza', 'resistencia', 'salud_movilidad']) {
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
      const rutina = generarRutina({ ...PERFIL, objetivo, nivel }, { semilla: 7 });
      for (const sesion of rutina.sesiones) {
        assert.ok(sesion.ejercicios.length > 0);
        for (const e of sesion.ejercicios) {
          assert.ok(e.nombre);
          assert.ok(e.series > 0);
          assert.ok(String(e.repeticiones).length > 0);
          assert.ok(e.descansoSeg > 0);
        }
      }
    }
  }
});

test('HU04: excluye ejercicios no recomendados para la limitación registrada', () => {
  assert.deepEqual(detectarLimitaciones('Molestia en rodilla derecha'), ['rodilla']);
  assert.deepEqual(detectarLimitaciones('Dolor lumbar y hombros'), ['espalda', 'hombro']);
  const noRodilla = new Set(EJERCICIOS.filter((e) => e.evitarEn.includes('rodilla')).map((e) => e.id));
  for (let semilla = 1; semilla <= 30; semilla++) {
    const rutina = generarRutina(
      { ...PERFIL, objetivo: 'perder_grasa', dias: ['lun', 'mar', 'mie', 'jue', 'vie'], limitaciones: 'rodilla operada' },
      { semilla }
    );
    assert.deepEqual(rutina.limitaciones, ['rodilla']);
    for (const s of rutina.sesiones) for (const e of s.ejercicios) assert.ok(!noRodilla.has(e.id), e.id);
  }
});

test('HU04: una nueva sugerencia guarda la rutina anterior en el historial', () => {
  const r1 = generarRutina(PERFIL, { semilla: 1, id: 'r1' });
  const r2 = generarRutina(PERFIL, { semilla: 2, id: 'r2' });
  const r3 = generarRutina(PERFIL, { semilla: 3, id: 'r3' });
  let estado = agregarAlHistorial({ actual: null, historial: [] }, r1);
  assert.equal(estado.historial.length, 0);
  estado = agregarAlHistorial(estado, r2);
  estado = agregarAlHistorial(estado, r3);
  assert.equal(estado.actual.id, 'r3');
  assert.deepEqual(estado.historial.map((r) => r.id), ['r2', 'r1']);
});

test('HU04: exige perfil completo y detecta rutinas desactualizadas', () => {
  assert.throws(() => generarRutina({ objetivo: 'resistencia', nivel: null, dias: [] }), /perfil/);
  const rutina = generarRutina(PERFIL, { semilla: 1 });
  assert.ok(!rutinaDesactualizada(rutina, PERFIL));
  assert.ok(rutinaDesactualizada(rutina, { ...PERFIL, dias: ['lun'] }));
});

// ---------- HU06: Registro de entrenamientos y medidas ----------

const HOY = '2026-03-15';

test('HU06: no permite fechas futuras ni inválidas', () => {
  const base = { sesion: 'Lunes · Tren inferior', ejercicios: ['Prensa de pierna'] };
  assert.match(validarEntrenamiento({ ...base, fecha: '2026-03-16' }, HOY).fecha, /futuras/);
  assert.ok(validarEntrenamiento({ ...base, fecha: '2026-02-30' }, HOY).fecha);
  assert.deepEqual(validarEntrenamiento({ ...base, fecha: HOY }, HOY), {});
  assert.match(validarMedidas({ fecha: '2027-01-01', peso: '80' }, HOY).fecha, /futuras/);
  assert.ok(esFechaValida('2024-02-29'));
  assert.ok(!esFechaValida('2025-02-29'));
});

test('HU06: el entrenamiento requiere sesión y al menos un ejercicio completado', () => {
  const e = validarEntrenamiento({ fecha: HOY, sesion: '', ejercicios: [] }, HOY);
  assert.ok(e.sesion && e.ejercicios);
});

test('HU06: valida rangos de peso (30-250 kg) y cintura (40-200 cm), con coma o punto', () => {
  assert.deepEqual(validarMedidas({ fecha: HOY, peso: '78,5', cintura: '88.2' }, HOY), {});
  assert.deepEqual(validarMedidas({ fecha: HOY, peso: '30', cintura: '200' }, HOY), {});
  const e = validarMedidas({ fecha: HOY, peso: '29.9', cintura: '201' }, HOY);
  assert.ok(e.peso && e.cintura);
  assert.ok(validarMedidas({ fecha: HOY, peso: 'abc' }, HOY).peso);
  assert.ok(validarMedidas({ fecha: HOY, peso: '', cintura: '' }, HOY).peso);
  assert.deepEqual(crearMedida({ id: 'm', fecha: HOY, peso: '78,5', cintura: '' }).peso, 78.5);
});

test('HU06: el historial se ordena del más reciente al más antiguo', () => {
  const lista = [
    { id: 'a', fecha: '2026-03-01', registradoEn: '2026-03-01T10:00:00Z' },
    { id: 'b', fecha: '2026-03-10', registradoEn: '2026-03-10T10:00:00Z' },
    { id: 'c', fecha: '2026-03-10', registradoEn: '2026-03-10T18:00:00Z' },
    { id: 'd', fecha: '2026-02-20', registradoEn: '2026-03-12T10:00:00Z' },
  ];
  assert.deepEqual(ordenarRecientes(lista).map((r) => r.id), ['c', 'b', 'a', 'd']);
  assert.deepEqual(guardarRegistro(lista, { id: 'e', fecha: '2026-03-14' }).map((r) => r.id)[0], 'e');
});

test('HU06/HU07: editar o eliminar un registro actualiza el resumen', () => {
  let medidas = [];
  medidas = guardarRegistro(medidas, crearMedida({ id: 'm1', fecha: '2026-03-01', peso: '82', cintura: '95', registradoEn: '1' }));
  medidas = guardarRegistro(medidas, crearMedida({ id: 'm2', fecha: '2026-03-14', peso: '80', cintura: '92', registradoEn: '2' }));
  let entrenamientos = [
    { id: 'e1', fecha: '2026-03-14', sesion: 'S', ejercicios: ['x'] },
    { id: 'e2', fecha: '2026-03-02', sesion: 'S', ejercicios: ['x'] },
  ];

  let r = calcularResumen({ entrenamientos, medidas }, HOY);
  assert.equal(r.totalEntrenamientos, 2);
  assert.equal(r.entrenamientosSemana, 1);
  assert.equal(r.pesoActual, 80);
  assert.equal(r.cambioPeso, -2);
  assert.equal(r.cambioCintura, -3);

  // Editar: corrige el peso más reciente.
  medidas = guardarRegistro(medidas, crearMedida({ id: 'm2', fecha: '2026-03-14', peso: '79,5', cintura: '92', registradoEn: '2' }));
  assert.equal(medidas.length, 2);
  r = calcularResumen({ entrenamientos, medidas }, HOY);
  assert.equal(r.pesoActual, 79.5);
  assert.equal(r.cambioPeso, -2.5);

  // Eliminar: quita una medida y un entrenamiento.
  medidas = eliminarRegistro(medidas, 'm2');
  entrenamientos = eliminarRegistro(entrenamientos, 'e1');
  r = calcularResumen({ entrenamientos, medidas }, HOY);
  assert.equal(r.totalEntrenamientos, 1);
  assert.equal(r.entrenamientosSemana, 0);
  assert.equal(r.pesoActual, 82);
  assert.equal(r.cambioPeso, null);
});

// ---------- HU09: Membresía ----------

test('HU09: calcula la próxima renovación y el estado de la membresía', () => {
  const m = crearMembresiaInicial('2026-01-31');
  assert.equal(proximaRenovacion(m, '2026-02-10'), '2026-02-28');
  assert.equal(proximaRenovacion(m, '2026-03-05'), '2026-03-31');
  assert.equal(estadoMembresia(m, '2026-02-10').estado, 'activa');
  assert.equal(estadoMembresia(m, '2026-02-25').estado, 'por_vencer');
  assert.equal(estadoMembresia({ ...m, renovacionAutomatica: false }, '2026-04-01').estado, 'vencida');
});

// --- Ajustes posteriores ---------------------------------------------------
import { restaurarDelHistorial as _restaurar, agregarAlHistorial as _agregar } from '../src/domain/rutinas.js';
import { responderLocal as _responder, detectarTemas as _temas } from '../src/domain/asesor.js';

test('HU04: usar una rutina del historial la vuelve actual y guarda la anterior', () => {
  const a = { id: 'a', sesiones: [] };
  const b = { id: 'b', sesiones: [] };
  const c = { id: 'c', sesiones: [] };
  let estado = _agregar(_agregar(_agregar(null, a), b), c); // actual c, historial [b, a]
  estado = _restaurar(estado, 'a');
  assert.equal(estado.actual.id, 'a');
  assert.deepEqual(estado.historial.map((r) => r.id), ['c', 'b']);
  // Un id inexistente no cambia nada.
  assert.equal(_restaurar(estado, 'zzz'), estado);
});

test('HU03: "cuántos días voy a entrenar" responde con los días del perfil', () => {
  const r = _responder('cuantos dias voy entrenar', { perfil: { dias: ['lun', 'mie', 'vie'] } });
  assert.equal(r.tema, 'dias_entreno');
  assert.match(r.texto, /3 días a la semana: lunes, miércoles y viernes/);
  // Preguntas de descanso u horario siguen yendo a su tema.
  assert.equal(_temas('cuantos dias debo descansar')[0].id, 'descanso');
  assert.equal(_temas('que dias abren')[0].id, 'horario');
});
