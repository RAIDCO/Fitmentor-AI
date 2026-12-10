// Trazas distribuidas con OpenTelemetry.
// Se carga antes que el servidor (node --import ./src/instrumentacion.js src/servidor.js)
// para que las librerías http, express y pino queden instrumentadas.
// Las trazas se envían por OTLP/HTTP a Jaeger (OTEL_EXPORTER_OTLP_ENDPOINT).
import { register } from 'node:module';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { PinoInstrumentation } from '@opentelemetry/instrumentation-pino';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';

// Permite instrumentar módulos ESM (import) además de CommonJS.
register('@opentelemetry/instrumentation/hook.mjs', import.meta.url);

if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'fitmentor-api',
      [ATTR_SERVICE_VERSION]: process.env.APP_VERSION || '1.2.1',
      'deployment.environment': process.env.AMBIENTE || 'desarrollo',
    }),
    traceExporter: new OTLPTraceExporter(),
    instrumentations: [
      new HttpInstrumentation({
        // No se trazan las consultas de Prometheus ni las sondas de salud.
        ignoreIncomingRequestHook: (req) => req.url === '/metrics' || req.url === '/salud',
      }),
      new ExpressInstrumentation(),
      new PinoInstrumentation(),
    ],
  });
  sdk.start();
  const cerrar = () => sdk.shutdown().finally(() => process.exit(0));
  process.on('SIGTERM', cerrar);
  process.on('SIGINT', cerrar);
}
