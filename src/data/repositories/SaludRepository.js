// SaludRepository (patrón Repository): hidratación diaria y plan de calorías.
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';

const MAX_DIAS_AGUA = 90;

export const SaludRepository = {
  // Regresa el mapa { fecha: vasos }.
  async obtenerAgua(idUsuario) {
    if (!MODO_LOCAL) return ApiClient.get(`/salud/${idUsuario}/agua`);
    return LocalDataSource.obtenerAgua(idUsuario);
  },

  async guardarVasos(idUsuario, fecha, vasos) {
    if (!MODO_LOCAL) return ApiClient.put(`/salud/${idUsuario}/agua/${fecha}`, { vasos });
    const registro = await LocalDataSource.obtenerAgua(idUsuario);
    registro[fecha] = Math.max(0, vasos);
    // Se conservan solo los últimos 90 días.
    const fechas = Object.keys(registro).sort().reverse();
    const recortado = Object.fromEntries(fechas.slice(0, MAX_DIAS_AGUA).map((f) => [f, registro[f]]));
    await LocalDataSource.guardarAgua(idUsuario, recortado);
    return recortado;
  },

  async obtenerNutricion(idUsuario) {
    if (!MODO_LOCAL) return ApiClient.get(`/salud/${idUsuario}/nutricion`);
    return LocalDataSource.obtenerNutricion(idUsuario);
  },

  async guardarNutricion(idUsuario, datos) {
    const registro = { ...datos, calculadoEn: new Date().toISOString() };
    if (!MODO_LOCAL) return ApiClient.put(`/salud/${idUsuario}/nutricion`, registro);
    await LocalDataSource.guardarNutricion(idUsuario, registro);
    return registro;
  },
};
