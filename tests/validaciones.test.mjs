// Pruebas unitarias de las reglas de validación (HU01 y HU02).
// Se ejecutan con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarRegistro, validarLogin, validarPerfil, sinErrores } from '../src/domain/validaciones.js';

test('HU01: registro válido no regresa errores', () => {
  const e = validarRegistro({ nombre: 'Ana López', correo: 'ana@correo.com', password: 'Fitness2026', confirmacion: 'Fitness2026' });
  assert.ok(sinErrores(e));
});

test('HU01: rechaza correo inválido, contraseña corta y confirmación distinta', () => {
  const e = validarRegistro({ nombre: 'Ana', correo: 'ana@correo', password: 'abc', confirmacion: 'abcd' });
  assert.ok(e.correo);
  assert.ok(e.password);
  assert.ok(e.confirmacion);
});

test('HU01: la contraseña debe incluir letras y números', () => {
  const e = validarRegistro({ nombre: 'Ana López', correo: 'ana@correo.com', password: 'soloLetras', confirmacion: 'soloLetras' });
  assert.match(e.password, /letras y números/);
});

test('HU01: login exige correo y contraseña', () => {
  const e = validarLogin({ correo: '', password: '' });
  assert.ok(e.correo && e.password);
});

test('HU02: perfil completo es válido', () => {
  const e = validarPerfil({ objetivo: 'perder_grasa', nivel: 'principiante', dias: ['lun'], edad: '24', peso: '78.5', estatura: '172' });
  assert.ok(sinErrores(e));
});

test('HU02: exige objetivo, nivel, al menos un día y datos en rango', () => {
  const e = validarPerfil({ objetivo: null, nivel: null, dias: [], edad: '8', peso: '500', estatura: 'abc' });
  assert.deepEqual(Object.keys(e).sort(), ['dias', 'edad', 'estatura', 'nivel', 'objetivo', 'peso']);
});

test('HU02: acepta peso con coma decimal', () => {
  const e = validarPerfil({ objetivo: 'resistencia', nivel: 'intermedio', dias: ['mar', 'jue'], edad: '30', peso: '70,5', estatura: '165' });
  assert.ok(sinErrores(e));
});
