// PerfilRepository (patrón Repository) — HU02.
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';
import { aNumero } from '../../domain/texto';

export const PerfilRepository = {
  async obtener(idUsuario) {
    if (!MODO_LOCAL) return ApiClient.get(`/perfil/${idUsuario}`);
    const perfiles = await LocalDataSource.obtenerPerfiles();
    return perfiles[idUsuario] ?? null;
  },

  async guardar(idUsuario, datos) {
    const perfil = {
      objetivo: datos.objetivo,
      nivel: datos.nivel,
      dias: [...new Set(datos.dias)],
      edad: Number(String(datos.edad).trim()),
      peso: aNumero(datos.peso),
      estatura: aNumero(datos.estatura),
      limitaciones: (datos.limitaciones ?? '').trim().replace(/\s+/g, ' ').slice(0, 200),
      sexo: datos.sexo ?? null,
      actualizadoEn: new Date().toISOString(),
    };
    if (!MODO_LOCAL) return ApiClient.put(`/perfil/${idUsuario}`, perfil);

    const perfiles = await LocalDataSource.obtenerPerfiles();
    perfiles[idUsuario] = perfil;
    await LocalDataSource.guardarPerfiles(perfiles);
    return perfil;
  },
};
