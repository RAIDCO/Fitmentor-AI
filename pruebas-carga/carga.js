// Prueba de carga y estrés de la API de FitMentor IA con k6.
// Escenario: calentamiento -> carga normal -> pico -> estrés -> recuperación.
//   docker compose run --rm k6   (o ver scripts/prueba-carga.sh)
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE = __ENV.API_URL || 'http://api:3000';
const PERFIL = { objetivo: 'ganar_fuerza', nivel: 'intermedio', dias: ['lun', 'mie', 'vie'], limitaciones: 'rodilla' };
const PREGUNTAS = [
  '¿A qué hora abren el sábado?',
  '¿Cuánto cuesta el plan mensual?',
  '¿Cuáles son las reglas del gimnasio?',
  '¿Cuántas calorías debo comer para ganar músculo?',
  'Hola, ¿qué me toca hoy?',
  'Me duele la rodilla, ¿qué hago?',
  '¿Cómo hago una sentadilla?',
];

const tiempoAsesor = new Trend('tiempo_asesor', true);
const respuestasValidas = new Rate('respuestas_validas');

export const options = {
  scenarios: {
    carga: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: __ENV.CORTA ? '10s' : '30s', target: 10 }, // calentamiento
        { duration: __ENV.CORTA ? '20s' : '2m', target: 25 }, // carga normal
        { duration: __ENV.CORTA ? '10s' : '30s', target: 100 }, // pico
        { duration: __ENV.CORTA ? '20s' : '1m', target: 100 }, // estrés sostenido
        { duration: __ENV.CORTA ? '10s' : '30s', target: 0 }, // recuperación
      ],
    },
  },
  // Umbrales = SLO de la API: si no se cumplen, k6 termina con error (falla el pipeline).
  thresholds: {
    http_req_failed: ['rate<0.005'],
    'http_req_duration{tipo:asesor}': ['p(95)<300'],
    http_req_duration: ['p(99)<1000'],
    respuestas_validas: ['rate>0.995'],
  },
};

export default function () {
  const n = Math.random();
  let r;
  if (n < 0.6) {
    const mensaje = PREGUNTAS[Math.floor(Math.random() * PREGUNTAS.length)];
    r = http.post(`${BASE}/v1/asesor/mensaje`, JSON.stringify({ mensaje, perfil: PERFIL }), {
      headers: { 'Content-Type': 'application/json' },
      tags: { tipo: 'asesor' },
    });
    tiempoAsesor.add(r.timings.duration);
    respuestasValidas.add(check(r, { 'asesor 200': (x) => x.status === 200, 'trae respuesta': (x) => !!x.json('respuesta') }));
  } else if (n < 0.85) {
    r = http.post(`${BASE}/v1/rutinas/generar`, JSON.stringify({ perfil: PERFIL }), {
      headers: { 'Content-Type': 'application/json' },
      tags: { tipo: 'rutina' },
    });
    respuestasValidas.add(check(r, { 'rutina 201': (x) => x.status === 201, '3 sesiones': (x) => x.json('sesiones').length === 3 }));
  } else if (n < 0.95) {
    r = http.post(
      `${BASE}/v1/salud/calorias`,
      JSON.stringify({ sexo: 'mujer', edad: 30, peso: 62, estatura: 165, actividad: 'moderado', objetivo: 'perder_grasa' }),
      { headers: { 'Content-Type': 'application/json' }, tags: { tipo: 'calorias' } }
    );
    respuestasValidas.add(check(r, { 'calorias 200': (x) => x.status === 200 }));
  } else {
    r = http.get(`${BASE}/v1/gimnasio`, { tags: { tipo: 'gimnasio' } });
    respuestasValidas.add(check(r, { 'gimnasio 200': (x) => x.status === 200 }));
  }
  sleep(0.2 + Math.random() * 0.6);
}

export function handleSummary(datos) {
  return {
    stdout: textoResumen(datos),
    '/resultados/resumen-carga.json': JSON.stringify(datos, null, 2),
  };
}

function textoResumen(d) {
  const m = d.metrics;
  const f = (x) => (x === undefined ? '-' : x.toFixed(1));
  return [
    '',
    '=== Resumen de la prueba de carga FitMentor IA ===',
    `Peticiones totales: ${m.http_reqs.values.count} (${f(m.http_reqs.values.rate)} req/s)`,
    `Errores: ${(m.http_req_failed.values.rate * 100).toFixed(3)} %`,
    `Tiempo de respuesta: p50 ${f(m.http_req_duration.values.med)} ms | p95 ${f(m.http_req_duration.values['p(95)'])} ms | máx ${f(m.http_req_duration.values.max)} ms`,
    `Asesor: p95 ${f(m.tiempo_asesor.values['p(95)'])} ms`,
    `Usuarios virtuales máx.: ${m.vus_max.values.max}`,
    '',
  ].join('\n');
}
