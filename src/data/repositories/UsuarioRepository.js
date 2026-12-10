// UsuarioRepository (patrón Repository) — HU01.
// Expone registrar, iniciarSesion y cerrarSesion sin que el ViewModel sepa
// si los datos vienen de la API o del almacenamiento local.
import * as Crypto from 'expo-crypto';
import ApiClient, { MODO_LOCAL } from '../ApiClient';
import { LocalDataSource } from '../datasources/LocalDataSource';

// Protección contra fuerza bruta: tras 5 intentos fallidos seguidos el correo se bloquea 60 s.
export const MAX_INTENTOS = 5;
export const BLOQUEO_SEG = 60;

async function hashPassword(password, sal) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${sal}:${password}`);
}

const normalizarCorreo = (correo) => correo.trim().toLowerCase();

// Nunca se regresa el hash de la contraseña a la capa de presentación.
const usuarioPublico = ({ id, nombre, correo, rol, creadoEn }) => ({ id, nombre, correo, rol, creadoEn });

async function revisarBloqueo(correo) {
  const intentos = await LocalDataSource.obtenerIntentos();
  const registro = intentos[correo];
  if (registro?.bloqueadoHasta && registro.bloqueadoHasta > Date.now()) {
    const seg = Math.ceil((registro.bloqueadoHasta - Date.now()) / 1000);
    throw new Error(`Demasiados intentos fallidos. Espera ${seg} segundos e inténtalo de nuevo.`);
  }
}

async function registrarFallo(correo) {
  const intentos = await LocalDataSource.obtenerIntentos();
  const previo = intentos[correo];
  const vencido = previo?.bloqueadoHasta && previo.bloqueadoHasta <= Date.now();
  const fallos = (vencido ? 0 : previo?.fallos ?? 0) + 1;
  intentos[correo] = fallos >= MAX_INTENTOS ? { fallos: 0, bloqueadoHasta: Date.now() + BLOQUEO_SEG * 1000 } : { fallos };
  await LocalDataSource.guardarIntentos(intentos);
}

async function limpiarFallos(correo) {
  const intentos = await LocalDataSource.obtenerIntentos();
  if (intentos[correo]) {
    delete intentos[correo];
    await LocalDataSource.guardarIntentos(intentos);
  }
}

export const UsuarioRepository = {
  async registrar({ nombre, correo, password }) {
    if (!MODO_LOCAL) return ApiClient.post('/auth/registro', { nombre, correo, password });

    const usuarios = await LocalDataSource.obtenerUsuarios();
    const correoNorm = normalizarCorreo(correo);
    if (usuarios.some((u) => u.correo === correoNorm)) {
      throw new Error('Ya existe una cuenta con ese correo.');
    }
    const sal = Crypto.randomUUID();
    const nuevo = {
      id: Crypto.randomUUID(),
      nombre: nombre.trim().replace(/\s+/g, ' '),
      correo: correoNorm,
      rol: 'cliente',
      sal,
      hash: await hashPassword(password, sal),
      creadoEn: new Date().toISOString(),
    };
    // Se vuelve a leer justo antes de guardar para no duplicar la cuenta con toques repetidos.
    const actuales = await LocalDataSource.obtenerUsuarios();
    if (actuales.some((u) => u.correo === correoNorm)) {
      throw new Error('Ya existe una cuenta con ese correo.');
    }
    await LocalDataSource.guardarUsuarios([...actuales, nuevo]);
    return crearSesion(nuevo);
  },

  async iniciarSesion({ correo, password }) {
    if (!MODO_LOCAL) return ApiClient.post('/auth/login', { correo, password });

    const correoNorm = normalizarCorreo(correo);
    await revisarBloqueo(correoNorm);
    const usuarios = await LocalDataSource.obtenerUsuarios();
    const usuario = usuarios.find((u) => u.correo === correoNorm);
    // Mismo mensaje para correo o contraseña incorrectos: no revela qué cuentas existen.
    const error = new Error('Correo o contraseña incorrectos.');
    if (!usuario || (await hashPassword(password, usuario.sal)) !== usuario.hash) {
      await registrarFallo(correoNorm);
      throw error;
    }
    await limpiarFallos(correoNorm);
    return crearSesion(usuario);
  },

  async sesionGuardada() {
    const sesion = await LocalDataSource.obtenerSesion();
    if (!sesion?.usuario?.id) return null;
    if (!MODO_LOCAL) return sesion;
    // La sesión solo es válida si la cuenta sigue existiendo.
    const usuarios = await LocalDataSource.obtenerUsuarios();
    const usuario = usuarios.find((u) => u.id === sesion.usuario.id);
    return usuario ? { ...sesion, usuario: usuarioPublico(usuario) } : null;
  },

  async cerrarSesion() {
    ApiClient.setToken(null);
    await LocalDataSource.borrarSesion();
  },

  async cambiarPassword(idUsuario, { actual, nueva }) {
    if (!MODO_LOCAL) return ApiClient.put('/auth/password', { actual, nueva });
    const usuarios = await LocalDataSource.obtenerUsuarios();
    const usuario = usuarios.find((u) => u.id === idUsuario);
    if (!usuario) throw new Error('La cuenta no existe.');
    if ((await hashPassword(actual, usuario.sal)) !== usuario.hash) {
      throw new Error('La contraseña actual no es correcta.');
    }
    // Nueva sal en cada cambio de contraseña.
    const sal = Crypto.randomUUID();
    const hash = await hashPassword(nueva, sal);
    await LocalDataSource.guardarUsuarios(usuarios.map((u) => (u.id === idUsuario ? { ...u, sal, hash } : u)));
  },

  async eliminarCuenta(idUsuario, password) {
    if (!MODO_LOCAL) return ApiClient.delete('/auth/cuenta');
    const usuarios = await LocalDataSource.obtenerUsuarios();
    const usuario = usuarios.find((u) => u.id === idUsuario);
    if (!usuario) throw new Error('La cuenta no existe.');
    if ((await hashPassword(password, usuario.sal)) !== usuario.hash) {
      throw new Error('La contraseña no es correcta.');
    }
    await LocalDataSource.guardarUsuarios(usuarios.filter((u) => u.id !== idUsuario));
    await LocalDataSource.borrarDatosDeUsuario(idUsuario);
    await this.cerrarSesion();
  },
};

async function crearSesion(usuario) {
  const sesion = { token: Crypto.randomUUID(), usuario: usuarioPublico(usuario) };
  await LocalDataSource.guardarSesion(sesion);
  return sesion;
}
