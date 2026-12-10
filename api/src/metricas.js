// Métricas en formato Prometheus (GET /metrics).
// - Métricas por defecto del proceso: CPU, memoria residente, heap, retraso del event loop.
// - Tráfico y tiempo de respuesta por ruta, método y código HTTP.
// - Métricas de negocio: respuestas del asesor por fuente y rutinas generadas.
import client from 'prom-client';

export const registroMetricas = new client.Registry();
registroMetricas.setDefaultLabels({ app: 'fitmentor-api', ambiente: process.env.AMBIENTE || 'desarrollo' });
client.collectDefaultMetrics({ register: registroMetricas });

export const duracionPeticiones = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Tiempo de respuesta de las peticiones HTTP en segundos',
  labelNames: ['metodo', 'ruta', 'codigo'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.3, 0.5, 1, 2.5, 5, 10],
  registers: [registroMetricas],
});

export const totalPeticiones = new client.Counter({
  name: 'http_requests_total',
  help: 'Total de peticiones HTTP atendidas',
  labelNames: ['metodo', 'ruta', 'codigo'],
  registers: [registroMetricas],
});

export const peticionesEnCurso = new client.Gauge({
  name: 'http_requests_en_curso',
  help: 'Peticiones HTTP que se están atendiendo en este momento',
  registers: [registroMetricas],
});

export const respuestasAsesor = new client.Counter({
  name: 'fitmentor_asesor_respuestas_total',
  help: 'Respuestas del asesor virtual por fuente (servidor, seguridad) y tema',
  labelNames: ['fuente', 'tema'],
  registers: [registroMetricas],
});

export const rutinasGeneradas = new client.Counter({
  name: 'fitmentor_rutinas_generadas_total',
  help: 'Rutinas generadas por objetivo y nivel',
  labelNames: ['objetivo', 'nivel'],
  registers: [registroMetricas],
});

// Middleware: mide cada petición usando la ruta declarada (no la URL) para no disparar la cardinalidad.
export function medirPeticiones(req, res, next) {
  if (req.path === '/metrics') return next();
  const fin = duracionPeticiones.startTimer();
  peticionesEnCurso.inc();
  res.on('finish', () => {
    const ruta = req.route?.path ? `${req.baseUrl}${req.route.path}` : 'no_encontrada';
    const etiquetas = { metodo: req.method, ruta, codigo: String(res.statusCode) };
    fin(etiquetas);
    totalPeticiones.inc(etiquetas);
    peticionesEnCurso.dec();
  });
  next();
}
