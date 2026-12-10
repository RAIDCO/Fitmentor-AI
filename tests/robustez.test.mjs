// Pruebas de robustez: datos de entrada extremos, validaciones reforzadas y el asesor mejorado.
// Se ejecutan con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aEntero, aNumero, limpiarDecimal, limpiarEntero } from '../src/domain/texto.js';
import { fuerzaPassword, validarCambioPassword, validarPerfil, validarRegistro, sinErrores } from '../src/domain/validaciones.js';
import { validarEntrenamiento, validarMedidas } from '../src/domain/progreso.js';
import { buscarEjercicio, detectarTemas, esPosibleEmergencia, responderLocal, tiempoEscritura, validarMensaje } from '../src/domain/asesor.js';
import { generarRutina } from '../src/domain/rutinas.js';

const HOY = '2026-12-09';

test('Números: rechaza notación científica, signos y textos raros', () => {
  for (const v of ['1e2', '-5', '+80', '80kg', '8 0', '..', '80,', ',5', '', '   ', 'NaN', 'Infinity', '0x50']) {
    assert.ok(Number.isNaN(aNumero(v)), v);
  }
  assert.equal(aNumero(' 78,5 '), 78.5);
  assert.equal(aNumero('80'), 80);
  assert.equal(aEntero('24'), 24);
  assert.ok(Number.isNaN(aEntero('24.5')));
});

test('Limpieza al escribir: solo dígitos y un separador decimal', () => {
  assert.equal(limpiarDecimal('7a8,5,3kg'), '78,53');
  assert.equal(limpiarDecimal('80.555'), '80.55');
  assert.equal(limpiarDecimal('12345'), '1234');
  assert.equal(limpiarEntero('2a4b', 2), '24');
});

test('HU01: el nombre necesita 3 letras reales y solo letras/espacios', () => {
  assert.ok(validarRegistro({ nombre: '123', correo: 'a@b.com', password: 'Fitness1', confirmacion: 'Fitness1' }).nombre);
  assert.ok(validarRegistro({ nombre: '   ', correo: 'a@b.com', password: 'Fitness1', confirmacion: 'Fitness1' }).nombre);
  assert.match(validarRegistro({ nombre: 'Ana<script>', correo: 'a@b.com', password: 'Fitness1', confirmacion: 'Fitness1' }).nombre, /solo puede contener/);
  assert.ok(sinErrores(validarRegistro({ nombre: "María José O'Neil-Peña", correo: 'mj@correo.mx', password: 'Fitness1', confirmacion: 'Fitness1' })));
  assert.ok(validarRegistro({ nombre: 'A'.repeat(61), correo: 'a@b.com', password: 'Fitness1', confirmacion: 'Fitness1' }).nombre);
});

test('HU01: contraseña con límites, confirmación vacía y correos extremos', () => {
  assert.match(validarRegistro({ nombre: 'Carlos', correo: 'c@x.com', password: '12345678', confirmacion: '12345678' }).password, /letras y números/);
  assert.match(validarRegistro({ nombre: 'Carlos', correo: 'c@x.com', password: 'Fit1234', confirmacion: 'Fit1234' }).password, /8 caracteres/);
  assert.ok(validarRegistro({ nombre: 'Carlos', correo: 'c@x.com', password: `A1${'x'.repeat(70)}`, confirmacion: 'x' }).password);
  assert.match(validarRegistro({ nombre: 'Carlos', correo: 'c@x.com', password: 'FitMentor123', confirmacion: '' }).confirmacion, /Confirma/);
  assert.ok(validarRegistro({ nombre: 'Carlos', correo: `${'a'.repeat(95)}@x.com`, password: 'FitMentor123', confirmacion: 'FitMentor123' }).correo);
  assert.ok(validarRegistro({ nombre: 'Carlos', correo: 'cliente QA@x.com', password: 'FitMentor123', confirmacion: 'FitMentor123' }).correo);
});

test('Cambio de contraseña: exige la actual, reglas de HU01 y que sea distinta', () => {
  const e = validarCambioPassword({ actual: '', nueva: 'abc', confirmacion: 'x' });
  assert.ok(e.actual && e.nueva && e.confirmacion);
  assert.match(validarCambioPassword({ actual: 'Fitness1', nueva: 'Fitness1', confirmacion: 'Fitness1' }).nueva, /distinta/);
  assert.deepEqual(validarCambioPassword({ actual: 'Fitness1', nueva: 'Fitness22', confirmacion: 'Fitness22' }), {});
  assert.ok(fuerzaPassword('Fit12345') < fuerzaPassword('FitMentor#2026'));
});

test('HU02: rangos estrictos, edad entera y límite de limitaciones', () => {
  const base = { objetivo: 'resistencia', nivel: 'avanzado', dias: ['lun'], edad: '30', peso: '70', estatura: '170' };
  assert.ok(validarPerfil({ ...base, edad: '30.5' }).edad);
  assert.ok(validarPerfil({ ...base, peso: '1e2' }).peso);
  assert.ok(validarPerfil({ ...base, estatura: '231' }).estatura);
  assert.ok(validarPerfil({ ...base, limitaciones: 'x'.repeat(201) }).limitaciones);
  assert.ok(sinErrores(validarPerfil({ ...base, edad: '14', peso: '30', estatura: '120' })));
  assert.ok(sinErrores(validarPerfil({ ...base, edad: '90', peso: '250', estatura: '230' })));
});

test('HU06: fechas inválidas, muy antiguas y demasiados ejercicios', () => {
  const base = { sesion: 'Libre', ejercicios: ['Plancha frontal'] };
  assert.ok(validarEntrenamiento({ ...base, fecha: '' }, HOY).fecha);
  assert.ok(validarEntrenamiento({ ...base, fecha: '1999-12-31' }, HOY).fecha);
  assert.ok(validarEntrenamiento({ ...base, fecha: '2026-13-01' }, HOY).fecha);
  assert.ok(validarEntrenamiento({ ...base, ejercicios: Array.from({ length: 31 }, (_, i) => `E${i}`), fecha: HOY }, HOY).ejercicios);
  assert.match(validarEntrenamiento({ ...base, fecha: '2026-12-10' }, HOY).fecha, /No se permiten fechas futuras/);
  assert.match(validarMedidas({ fecha: HOY, peso: '251' }, HOY).peso, /fuera del rango permitido/);
  assert.match(validarMedidas({ fecha: HOY, cintura: '39.9' }, HOY).cintura, /fuera del rango permitido/);
});

test('HU03: mensajes extremos (solo espacios, saltos de línea, emojis, 500 exactos)', () => {
  assert.ok(validarMensaje('\n\n\t  '));
  assert.equal(validarMensaje('💪'.repeat(10)), null);
  assert.equal(validarMensaje('a'.repeat(500)), null);
  // Un texto muy largo o sin sentido no rompe el asesor.
  for (const t of ['💪🔥', '?????', 'a'.repeat(500), '<script>alert(1)</script>', 'SELECT * FROM usuarios;']) {
    const r = responderLocal(t);
    assert.ok(r.texto.length > 0);
  }
});

test('HU03/HU10: posibles emergencias tienen prioridad y nunca dan ejercicios', () => {
  assert.ok(esPosibleEmergencia('me duele el pecho y no puedo respirar'));
  const r = responderLocal('Siento dolor de pecho, ¿sigo con mi rutina?');
  assert.equal(r.tema, 'emergencia');
  assert.match(r.texto, /911/);
});

test('HU03: tolera errores de escritura y combina dos temas', () => {
  assert.equal(detectarTemas('a que ora abren')[0].id, 'horario');
  assert.equal(detectarTemas('reglamneto del gimnasio')[0].id, 'reglas');
  const r = responderLocal('¿Cuál es el horario y los precios?');
  assert.match(r.texto, /Lunes a viernes/);
  assert.match(r.texto, /\$450/);
});

test('HU03: respuestas personalizadas con los datos del cliente', () => {
  const perfil = { objetivo: 'ganar_fuerza', nivel: 'principiante', dias: ['lun', 'jue'], edad: 25, peso: 70, estatura: 175, limitaciones: 'rodilla', sexo: 'mujer' };
  const rutina = generarRutina(perfil, { semilla: 9 });
  const ctx = { perfil, nombre: 'Ana López', rutina, hoy: '2026-12-07', progreso: { entrenamientos: [{ fecha: '2026-12-01' }], medidas: [] } };
  const hoy = responderLocal('¿qué me toca hoy?', ctx);
  assert.equal(hoy.tema, 'rutina_hoy');
  assert.match(hoy.texto, /Tren inferior/);
  const descanso = responderLocal('que me toca hoy', { ...ctx, hoy: '2026-12-08' });
  assert.match(descanso.texto, /descanso/);
  assert.match(responderLocal('cuantas calorias debo comer', ctx).texto, /kcal/);
  assert.match(responderLocal('mi racha', ctx).texto, /semana/);
  assert.ok(responderLocal('hola', ctx).texto.includes('Ana'));
  assert.ok(responderLocal('mi progreso', ctx).sugerencias.length > 0);
});

test('HU03: explica la técnica y advierte si el ejercicio no conviene por la limitación', () => {
  assert.equal(buscarEjercicio('como se hace el press de banca').id, 'press_banca');
  assert.equal(buscarEjercicio('tecnica de la sentadilla goblet').id, 'sentadilla_goblet');
  const r = responderLocal('¿cómo hago zancadas?', { perfil: { limitaciones: 'me molesta la rodilla', objetivo: 'resistencia' } });
  assert.equal(r.tema, 'tecnica');
  assert.match(r.texto, /no se recomienda/);
});

test('HU03: el tiempo de "escribiendo" siempre es menor a 10 s', () => {
  assert.ok(tiempoEscritura('a'.repeat(5000)) < 10000);
  assert.ok(tiempoEscritura('') >= 500);
});
