// Reglas de validación puras (sin React) para poder probarlas por separado.
// Cada función regresa un objeto { campo: 'mensaje' } con los errores encontrados.
// Los mensajes de HU01 y HU02 son los documentados en el reporte del 2do parcial.
import { aEntero, aNumero } from './texto.js';

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Letras (con acentos y ñ), espacios, apóstrofo y guion.
const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/;

// Longitudes máximas de captura (también se usan como maxLength en los campos).
export const LIMITES = { nombre: 60, correo: 100, password: 64, limitaciones: 200 };

export function validarCorreo(correo) {
  const valor = correo?.trim() ?? '';
  if (!valor) return 'Ingresa tu correo electrónico.';
  if (valor.length > LIMITES.correo || !REGEX_CORREO.test(valor)) return 'El correo no tiene un formato válido.';
  return null;
}

function validarNombre(nombre) {
  const valor = nombre?.trim() ?? '';
  const letras = (valor.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) ?? []).length;
  if (!valor || letras < 3) return 'Escribe tu nombre (mínimo 3 letras).';
  if (!REGEX_NOMBRE.test(valor)) return 'El nombre solo puede contener letras y espacios.';
  if (valor.length > LIMITES.nombre) return `El nombre no puede superar ${LIMITES.nombre} caracteres.`;
  return null;
}

// Regla de contraseña de HU01: al menos 8 caracteres con letras y números.
export function validarPassword(password) {
  if (!password || password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (password.length > LIMITES.password) return `La contraseña no puede superar ${LIMITES.password} caracteres.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir letras y números.';
  return null;
}

export function validarRegistro({ nombre, correo, password, confirmacion }) {
  const errores = {};
  const errNombre = validarNombre(nombre);
  if (errNombre) errores.nombre = errNombre;
  const errCorreo = validarCorreo(correo);
  if (errCorreo) errores.correo = errCorreo;
  const errPassword = validarPassword(password);
  if (errPassword) errores.password = errPassword;
  if (!confirmacion) errores.confirmacion = 'Confirma tu contraseña.';
  else if (confirmacion !== password) errores.confirmacion = 'Las contraseñas no coinciden.';
  return errores;
}

export function validarLogin({ correo, password }) {
  const errores = {};
  const errCorreo = validarCorreo(correo);
  if (errCorreo) errores.correo = errCorreo;
  if (!password) errores.password = 'Ingresa tu contraseña.';
  return errores;
}

export function validarCambioPassword({ actual, nueva, confirmacion }) {
  const errores = {};
  if (!actual) errores.actual = 'Ingresa tu contraseña actual.';
  const errNueva = validarPassword(nueva);
  if (errNueva) errores.nueva = errNueva;
  else if (nueva === actual) errores.nueva = 'La nueva contraseña debe ser distinta a la actual.';
  if (!confirmacion) errores.confirmacion = 'Confirma tu nueva contraseña.';
  else if (confirmacion !== nueva) errores.confirmacion = 'Las contraseñas no coinciden.';
  return errores;
}

// Fuerza de la contraseña para el indicador visual del registro (0 a 4).
export function fuerzaPassword(password = '') {
  let puntos = 0;
  if (password.length >= 8) puntos++;
  if (password.length >= 12) puntos++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) puntos++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) puntos++;
  else if (/\d/.test(password) && /[A-Za-z]/.test(password) && puntos < 2) puntos++;
  return Math.min(4, puntos);
}

function numeroEnRango(valor, min, max, entero = false) {
  const n = entero ? aEntero(valor) : aNumero(valor);
  return !Number.isNaN(n) && n >= min && n <= max;
}

export function validarPerfil({ objetivo, nivel, dias, edad, peso, estatura, limitaciones }) {
  const errores = {};
  if (!objetivo) errores.objetivo = 'Selecciona tu objetivo.';
  if (!nivel) errores.nivel = 'Selecciona tu nivel.';
  if (!dias || dias.length === 0) errores.dias = 'Elige al menos un día para entrenar.';
  if (!numeroEnRango(edad, 14, 90, true)) errores.edad = 'Edad entre 14 y 90 años.';
  if (!numeroEnRango(peso, 30, 250)) errores.peso = 'Peso entre 30 y 250 kg.';
  if (!numeroEnRango(estatura, 120, 230)) errores.estatura = 'Estatura entre 120 y 230 cm.';
  if ((limitaciones ?? '').length > LIMITES.limitaciones) {
    errores.limitaciones = `Máximo ${LIMITES.limitaciones} caracteres.`;
  }
  return errores;
}

export const sinErrores = (errores) => Object.keys(errores).length === 0;
