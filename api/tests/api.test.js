// Pruebas de integración de la API (se levanta el servidor en un puerto libre).
// Se ejecutan con: npm test (dentro de api/)
process.env.NODE_ENV = 'test';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const { crearApp } = await import('../src/app.js');

let servidor;
let base;
before(async () => {
  servidor = crearApp().listen(0);
  await new Promise((r) => servidor.once('listening', r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

const post = (ruta, cuerpo) =>
  fetch(base + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

const PERFIL = { objetivo: 'ganar_fuerza', nivel: 'intermedio', dias: ['lun', 'mie', 'vie'], limitaciones: 'rodilla' };

test('GET /salud responde ok con la versión', async () => {
  const r = await fetch(base + '/salud');
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.estado, 'ok');
  assert.ok(d.version);
});

test('HU03: el asesor responde el horario con la información del gimnasio', async () => {
  const r = await post('/v1/asesor/mensaje', { mensaje: '¿A qué hora abren?' });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.fuente, 'servidor');
  assert.equal(d.tema, 'horario');
  assert.match(d.respuesta, /horario/i);
});

test('HU03: mensaje vacío o de más de 500 caracteres se rechaza con 400', async () => {
  assert.equal((await post('/v1/asesor/mensaje', { mensaje: '   ' })).status, 400);
  assert.equal((await post('/v1/asesor/mensaje', { mensaje: 'a'.repeat(501) })).status, 400);
  assert.equal((await post('/v1/asesor/mensaje', {})).status, 400);
});

test('HU10: con dolor o lesión no da ejercicios y recomienda a un profesional', async () => {
  const d = await (await post('/v1/asesor/mensaje', { mensaje: 'me duele la rodilla, qué ejercicio hago?' })).json();
  assert.equal(d.fuente, 'seguridad');
  assert.match(d.respuesta, /profesional|médico|entrenador/i);
});

test('HU04: genera una sesión por día y excluye ejercicios de la limitación', async () => {
  const r = await post('/v1/rutinas/generar', { perfil: PERFIL });
  assert.equal(r.status, 201);
  const rutina = await r.json();
  assert.equal(rutina.sesiones.length, 3);
  assert.deepEqual(rutina.limitaciones, ['rodilla']);
});

test('HU04: perfil incompleto responde 422', async () => {
  assert.equal((await post('/v1/rutinas/generar', { perfil: { objetivo: 'bajar_grasa' } })).status, 422);
});

test('Calorías: datos válidos calculan meta e IMC; inválidos responden 422', async () => {
  const ok = await post('/v1/salud/calorias', { sexo: 'hombre', edad: 25, peso: 75, estatura: 175, actividad: 'moderado', objetivo: 'ganar_fuerza' });
  assert.equal(ok.status, 200);
  const d = await ok.json();
  assert.ok(d.meta > d.tmb);
  assert.ok(d.imc);
  assert.equal((await post('/v1/salud/calorias', { sexo: 'hombre', edad: 5, peso: 10 })).status, 422);
});

test('JSON mal formado responde 400 y ruta desconocida 404', async () => {
  const r = await fetch(base + '/v1/asesor/mensaje', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{malo' });
  assert.equal(r.status, 400);
  assert.equal((await fetch(base + '/v1/no-existe')).status, 404);
});

test('/metrics expone CPU, memoria, tráfico y tiempo de respuesta', async () => {
  const texto = await (await fetch(base + '/metrics')).text();
  for (const m of ['process_cpu_seconds_total', 'process_resident_memory_bytes', 'http_requests_total', 'http_request_duration_seconds_bucket', 'fitmentor_asesor_respuestas_total']) {
    assert.ok(texto.includes(m), `falta la métrica ${m}`);
  }
  assert.match(texto, /http_requests_total\{[^}]*ruta="\/v1\/asesor\/mensaje"/);
});

test('HU04: objetivo, nivel o día inexistentes responden 422', async () => {
  assert.equal((await post('/v1/rutinas/generar', { perfil: { ...PERFIL, objetivo: 'volar' } })).status, 422);
  assert.equal((await post('/v1/rutinas/generar', { perfil: { ...PERFIL, dias: ['xyz'] } })).status, 422);
});
