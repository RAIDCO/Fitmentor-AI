// MembresiaRepository (patrón Repository) — HU09.
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';
import { crearMembresiaInicial } from '../../domain/membresia';
import { fechaLocal } from '../../domain/progreso';

export const MembresiaRepository = {
  // En modo local, la primera consulta crea el plan mensual a partir de la fecha de registro.
  async obtener(usuario) {
    if (!MODO_LOCAL) return ApiClient.get(`/membresias/${usuario.id}`);
    const guardada = await LocalDataSource.obtenerMembresia(usuario.id);
    if (guardada) return guardada;
    const inicio = usuario.creadoEn ? fechaLocal(new Date(usuario.creadoEn)) : fechaLocal();
    const nueva = crearMembresiaInicial(inicio);
    await LocalDataSource.guardarMembresia(usuario.id, nueva);
    return nueva;
  },
};
