// AsesorRepository (patrón Repository) — HU03.
// Intenta responder con el servicio de IA del backend; si falla, tarda demasiado
// o no hay API configurada (MODO_LOCAL), usa la estrategia alternativa local.
import * as Crypto from 'expo-crypto';
import ApiClient, { ASESOR_REMOTO, MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';
import {
  AVISO_RESPALDO,
  FUENTE,
  TIEMPO_MAX_IA_MS,
  conTiempoLimite,
  esPosibleEmergencia,
  mencionaTemaMedico,
  responderLocal,
  tiempoEscritura,
} from '../../domain/asesor';
import { fechaLocal } from '../../domain/progreso';

const MAX_MENSAJES_GUARDADOS = 200;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

export function crearMensaje(rol, texto, extra = {}) {
  return { id: Crypto.randomUUID(), rol, texto, fecha: new Date().toISOString(), ...extra };
}

// Datos del cliente que el asesor usa para personalizar la respuesta.
async function contextoDe(usuario, perfil) {
  const id = usuario.id;
  const [rutinas, progreso, nutricion, membresia, agua] = await Promise.all([
    LocalDataSource.obtenerRutinas(id).catch(() => null),
    LocalDataSource.obtenerProgreso(id).catch(() => null),
    LocalDataSource.obtenerNutricion(id).catch(() => null),
    LocalDataSource.obtenerMembresia(id).catch(() => null),
    LocalDataSource.obtenerAgua(id).catch(() => ({})),
  ]);
  const hoy = fechaLocal();
  return {
    nombre: usuario.nombre,
    perfil,
    hoy,
    rutina: rutinas?.actual ?? null,
    progreso: progreso ?? { entrenamientos: [], medidas: [] },
    nutricion,
    membresia,
    agua: { hoy: agua?.[hoy] ?? 0 },
  };
}

export const AsesorRepository = {
  async obtenerHistorial(idUsuario) {
    if (!MODO_LOCAL) {
      try {
        return await ApiClient.get(`/asesor/${idUsuario}/mensajes`);
      } catch {
        // Sin conexión: se muestra la copia local.
      }
    }
    return LocalDataSource.obtenerChat(idUsuario);
  },

  async guardarHistorial(idUsuario, mensajes) {
    await LocalDataSource.guardarChat(idUsuario, mensajes.slice(-MAX_MENSAJES_GUARDADOS));
  },

  async borrarHistorial(idUsuario) {
    await LocalDataSource.guardarChat(idUsuario, []);
  },

  // Regresa el mensaje del asesor: { texto, fuente, aviso?, sugerencias }.
  async responder({ texto, usuario, perfil, historial }) {
    const inicio = Date.now();
    const contexto = await contextoDe(usuario, perfil);

    // Filtro de seguridad (HU10): se aplica antes de llamar a la IA.
    if (!esPosibleEmergencia(texto) && !mencionaTemaMedico(texto) && (!MODO_LOCAL || ASESOR_REMOTO)) {
      try {
        const datos = await conTiempoLimite(
          ApiClient.post('/asesor/mensaje', {
            mensaje: texto,
            perfil,
            historial: historial.slice(-10).map(({ rol, texto: t }) => ({ rol, texto: t })),
          }),
          TIEMPO_MAX_IA_MS
        );
        if (datos?.respuesta) return crearMensaje('asesor', datos.respuesta, { fuente: FUENTE.ia });
      } catch {
        // Cae a la estrategia alternativa.
      }
    }

    const local = responderLocal(texto, contexto);
    // Pausa breve para que el indicador "escribiendo..." se perciba (siempre < 2 s).
    const restante = tiempoEscritura(local.texto) - (Date.now() - inicio);
    if (restante > 0) await esperar(restante);
    return crearMensaje('asesor', local.texto, {
      fuente: local.fuente,
      tema: local.tema,
      sugerencias: local.sugerencias ?? [],
      aviso: local.fuente === FUENTE.local ? AVISO_RESPALDO : undefined,
    });
  },
};
