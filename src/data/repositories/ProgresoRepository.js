// ProgresoRepository (patrón Repository) — HU06.
// Guarda entrenamientos y medidas del cliente; cada operación regresa el progreso completo
// para que el resumen (HU07) se recalcule de inmediato.
import * as Crypto from 'expo-crypto';
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';
import { crearMedida, eliminarRegistro, guardarRegistro, ordenarRecientes } from '../../domain/progreso';

const COLECCION = { entrenamiento: 'entrenamientos', medida: 'medidas' };

async function actualizar(idUsuario, tipo, cambio) {
  const progreso = await LocalDataSource.obtenerProgreso(idUsuario);
  const clave = COLECCION[tipo];
  const nuevo = { ...progreso, [clave]: cambio(progreso[clave] ?? []) };
  await LocalDataSource.guardarProgreso(idUsuario, nuevo);
  return nuevo;
}

export const ProgresoRepository = {
  async obtener(idUsuario) {
    const progreso = MODO_LOCAL
      ? await LocalDataSource.obtenerProgreso(idUsuario)
      : await ApiClient.get(`/progreso/${idUsuario}`);
    return {
      entrenamientos: ordenarRecientes(progreso.entrenamientos ?? []),
      medidas: ordenarRecientes(progreso.medidas ?? []),
    };
  },

  async guardarEntrenamiento(idUsuario, { id, fecha, sesion, ejercicios, registradoEn, duracionSeg, series }) {
    const registro = {
      id: id ?? Crypto.randomUUID(),
      fecha,
      sesion: sesion.trim(),
      ejercicios,
      // Solo los entrenamientos guiados (modo en vivo) guardan duración y series.
      ...(duracionSeg ? { duracionSeg, series } : {}),
      registradoEn: registradoEn ?? new Date().toISOString(),
    };
    if (!MODO_LOCAL) return ApiClient.put(`/progreso/${idUsuario}/entrenamientos/${registro.id}`, registro);
    return actualizar(idUsuario, 'entrenamiento', (lista) => guardarRegistro(lista, registro));
  },

  async guardarMedida(idUsuario, datos) {
    const registro = crearMedida({ ...datos, id: datos.id ?? Crypto.randomUUID(), registradoEn: datos.registradoEn ?? new Date().toISOString() });
    if (!MODO_LOCAL) return ApiClient.put(`/progreso/${idUsuario}/medidas/${registro.id}`, registro);
    return actualizar(idUsuario, 'medida', (lista) => guardarRegistro(lista, registro));
  },

  // tipo: 'entrenamiento' | 'medida'
  async eliminar(idUsuario, tipo, id) {
    if (!MODO_LOCAL) return ApiClient.delete(`/progreso/${idUsuario}/${COLECCION[tipo]}/${id}`);
    return actualizar(idUsuario, tipo, (lista) => eliminarRegistro(lista, id));
  },
};
