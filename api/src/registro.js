// Registros (logs) estructurados en JSON con pino.
// Siempre se escriben en la salida estándar; si LOKI_URL está definido también se envían
// a Grafana Loki para centralizarlos. Cada línea incluye trace_id/span_id (PinoInstrumentation).
import pino from 'pino';

const destinos = [{ target: 'pino/file', options: { destination: 1 }, level: 'info' }];
if (process.env.LOKI_URL) {
  destinos.push({
    target: 'pino-loki',
    level: 'info',
    options: {
      host: process.env.LOKI_URL,
      batching: true,
      interval: 2,
      labels: { app: 'fitmentor-api', ambiente: process.env.AMBIENTE || 'desarrollo' },
      replaceTimestamp: true,
    },
  });
}

export const registro = pino(
  {
    level: process.env.NIVEL_LOG || 'info',
    base: { servicio: 'fitmentor-api', version: process.env.APP_VERSION || '1.2.1' },
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  process.env.NODE_ENV === 'test' ? undefined : pino.transport({ targets: destinos })
);
