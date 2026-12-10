// RutinaRepository (patrón Repository) — HU04.
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';
import { agregarAlHistorial, generarRutina, restaurarDelHistorial } from '../../domain/rutinas';

export const RutinaRepository = {
  // Regresa { actual, historial }.
  async obtener(idUsuario) {
    if (!MODO_LOCAL) return ApiClient.get(`/rutinas/${idUsuario}`);
    return LocalDataSource.obtenerRutinas(idUsuario);
  },

  // Genera una nueva sugerencia; la rutina anterior pasa al historial.
  async generarNueva(idUsuario, perfil) {
    if (!MODO_LOCAL) return ApiClient.post(`/rutinas/${idUsuario}/generar`, {});
    const estado = await LocalDataSource.obtenerRutinas(idUsuario);
    const nueva = generarRutina(perfil, { semilla: Date.now() });
    const actualizado = agregarAlHistorial(estado, nueva);
    await LocalDataSource.guardarRutinas(idUsuario, actualizado);
    return actualizado;
  },

  // Vuelve a usar una rutina guardada en el historial.
  async restaurar(idUsuario, idRutina) {
    if (!MODO_LOCAL) return ApiClient.post(`/rutinas/${idUsuario}/restaurar`, { id: idRutina });
    const estado = await LocalDataSource.obtenerRutinas(idUsuario);
    const actualizado = restaurarDelHistorial(estado, idRutina);
    await LocalDataSource.guardarRutinas(idUsuario, actualizado);
    return actualizado;
  },
};
