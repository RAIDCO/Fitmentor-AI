// API de FitMentor IA (Express).
// Expone el asesor virtual (HU03), la generación de rutinas (HU04) y la calculadora de
// calorías usando las mismas reglas de dominio que la app móvil (src/domain).
import express from 'express';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { MAX_CARACTERES_MENSAJE, responderLocal, validarMensaje } from '../../src/domain/asesor.js';
import { generarRutina, perfilCompletoParaRutina } from '../../src/domain/rutinas.js';
import { calcularCalorias, calcularIMC, validarCalculadora } from '../../src/domain/salud.js';
import { FAQ, GIMNASIO } from '../../src/domain/gimnasio.js';
import { DIAS, NIVELES, OBJETIVOS } from '../../src/domain/constantes.js';
import { registro } from './registro.js';
import { medirPeticiones, registroMetricas, respuestasAsesor, rutinasGeneradas } from './metricas.js';

const VERSION = process.env.APP_VERSION || '1.2.1';
const tracer = trace.getTracer('fitmentor-api');

// Ejecuta la regla de dominio dentro de un span propio para verla en la traza.
function enSpan(nombre, atributos, fn) {
  return tracer.startActiveSpan(nombre, { attributes: atributos }, (span) => {
    try {
      const r = fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return r;
    } catch (e) {
      span.recordException(e);
      span.setStatus({ code: SpanStatusCode.ERROR, message: e.message });
      throw e;
    } finally {
      span.end();
    }
  });
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

export function crearApp({ caos = {} } = {}) {
  const app = express();
  const inicio = Date.now();
  // Inyección de fallas controlada (pruebas de resiliencia y de alarmas).
  const estadoCaos = {
    tasaFallos: Number(caos.tasaFallos ?? process.env.CAOS_TASA_FALLOS ?? 0),
    latenciaMs: Number(caos.latenciaMs ?? process.env.CAOS_LATENCIA_MS ?? 0),
  };

  app.disable('x-powered-by');
  app.use(medirPeticiones);
  app.use(express.json({ limit: '20kb' }));

  // CORS: la versión web de la app consume la API desde otro origen.
  app.use(function cors(req, res, next) {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  // Registro de acceso: una línea JSON por petición con su duración.
  app.use(function registroAcceso(req, res, next) {
    if (req.path === '/metrics' || req.path === '/salud') return next();
    const t0 = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      const nivel = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
      registro[nivel]({ metodo: req.method, ruta: req.originalUrl, codigo: res.statusCode, duracion_ms: Math.round(ms * 10) / 10 }, 'petición atendida');
    });
    next();
  });

  // ---------- Operación ----------
  app.get('/salud', (req, res) => {
    res.json({ estado: 'ok', servicio: 'fitmentor-api', version: VERSION, ambiente: process.env.AMBIENTE || 'desarrollo', activoSeg: Math.round((Date.now() - inicio) / 1000) });
  });

  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', registroMetricas.contentType);
    res.end(await registroMetricas.metrics());
  });

  if (process.env.CAOS_HABILITADO === 'true') {
    app.post('/admin/caos', (req, res) => {
      const { tasaFallos, latenciaMs } = req.body ?? {};
      if (tasaFallos !== undefined) estadoCaos.tasaFallos = Math.min(1, Math.max(0, Number(tasaFallos) || 0));
      if (latenciaMs !== undefined) estadoCaos.latenciaMs = Math.min(15000, Math.max(0, Number(latenciaMs) || 0));
      registro.warn({ caos: estadoCaos }, 'inyección de fallas actualizada');
      res.json(estadoCaos);
    });
  }

  // Receptor de Alertmanager: cada alarma disparada o resuelta queda en los logs centralizados.
  app.post('/admin/alertas', (req, res) => {
    for (const a of req.body?.alerts ?? []) {
      const nivel = a.status === 'firing' ? 'error' : 'info';
      registro[nivel](
        { alerta: a.labels?.alertname, severidad: a.labels?.severity, estado: a.status, resumen: a.annotations?.summary },
        a.status === 'firing' ? 'ALARMA DISPARADA' : 'alarma resuelta'
      );
    }
    res.sendStatus(204);
  });

  // ---------- API v1 ----------
  const v1 = express.Router();

  v1.use(async function inyeccionFallas(req, res, next) {
    if (estadoCaos.latenciaMs > 0) await esperar(estadoCaos.latenciaMs);
    if (estadoCaos.tasaFallos > 0 && Math.random() < estadoCaos.tasaFallos) {
      registro.error({ ruta: req.originalUrl }, 'falla inyectada');
      return res.status(503).json({ mensaje: 'Servicio no disponible temporalmente.' });
    }
    next();
  });

  v1.get('/gimnasio', (req, res) => {
    res.json({ gimnasio: GIMNASIO, temas: FAQ.map((f) => ({ id: f.id, respuesta: f.respuesta() })) });
  });

  // HU03: asesor virtual. Aplica el mismo filtro de seguridad médica (HU10) que la app.
  v1.post('/asesor/mensaje', (req, res) => {
    const { mensaje, perfil, nombre } = req.body ?? {};
    const error = validarMensaje(typeof mensaje === 'string' ? mensaje : '');
    if (error) return res.status(400).json({ mensaje: error, maxCaracteres: MAX_CARACTERES_MENSAJE });
    const r = enSpan('asesor.responder', { 'asesor.longitud_mensaje': mensaje.length }, (span) => {
      const salida = responderLocal(mensaje, { perfil: perfil ?? null, nombre });
      span.setAttribute('asesor.tema', salida.tema);
      span.setAttribute('asesor.fuente', salida.fuente);
      return salida;
    });
    const fuente = r.fuente === 'seguridad' ? 'seguridad' : 'servidor';
    respuestasAsesor.inc({ fuente, tema: r.tema });
    res.json({ respuesta: r.texto, fuente, tema: r.tema, sugerencias: r.sugerencias ?? [] });
  });

  // HU04: rutina según objetivo, nivel, días y limitaciones del perfil.
  v1.post('/rutinas/generar', (req, res) => {
    const perfil = req.body?.perfil;
    const valido =
      perfilCompletoParaRutina(perfil) &&
      OBJETIVOS.some((o) => o.id === perfil.objetivo) &&
      NIVELES.some((n) => n.id === perfil.nivel) &&
      perfil.dias.every((d) => DIAS.some((x) => x.id === d));
    if (!valido) {
      return res.status(422).json({ mensaje: 'Completa tu perfil (objetivo, nivel y días) para generar una rutina.' });
    }
    try {
      const rutina = enSpan('rutinas.generar', { 'rutina.objetivo': perfil.objetivo, 'rutina.nivel': perfil.nivel, 'rutina.dias': perfil.dias.length }, () => generarRutina(perfil));
      rutinasGeneradas.inc({ objetivo: perfil.objetivo, nivel: perfil.nivel });
      res.status(201).json(rutina);
    } catch (e) {
      res.status(422).json({ mensaje: e.message });
    }
  });

  // Calculadora de calorías (Mifflin-St Jeor) e IMC.
  v1.post('/salud/calorias', (req, res) => {
    const datos = req.body ?? {};
    const errores = validarCalculadora(datos);
    if (Object.keys(errores).length > 0) return res.status(422).json({ mensaje: 'Datos inválidos.', errores });
    const calorias = enSpan('salud.calcular_calorias', { 'salud.actividad': datos.actividad }, () => calcularCalorias(datos));
    res.json({ ...calorias, imc: calcularIMC(datos.peso, datos.estatura) });
  });

  app.use('/v1', v1);

  app.use((req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada.' }));

  // Errores no controlados y JSON mal formado.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ mensaje: 'El cuerpo de la petición no es JSON válido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ mensaje: 'La petición es demasiado grande.' });
    registro.error({ err, ruta: req.originalUrl }, 'error no controlado');
    res.status(500).json({ mensaje: 'Error interno del servidor.' });
  });

  return app;
}
