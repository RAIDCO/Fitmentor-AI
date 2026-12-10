// Reglas puras del registro de entrenamientos y medidas (HU06) y su resumen (HU07).
// Las fechas se manejan como texto local "AAAA-MM-DD".
import { aNumero } from './texto.js';

export const RANGO_PESO = { min: 30, max: 250 };
export const RANGO_CINTURA = { min: 40, max: 200 };
// No se aceptan registros anteriores a esta fecha (evita capturas erróneas como 1900).
export const FECHA_MINIMA = '2000-01-01';
export const MAX_EJERCICIOS_REGISTRO = 30;

const dosDigitos = (n) => String(n).padStart(2, '0');

export function fechaLocal(fecha = new Date()) {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

export function sumarDias(fechaTexto, dias) {
  const [a, m, d] = fechaTexto.split('-').map(Number);
  return fechaLocal(new Date(a, m - 1, d + dias));
}

export function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto ?? '')) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const fecha = new Date(a, m - 1, d);
  return fecha.getFullYear() === a && fecha.getMonth() === m - 1 && fecha.getDate() === d;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function fechaLegible(texto) {
  if (!esFechaValida(texto)) return texto ?? '';
  const [a, m, d] = texto.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${a}`;
}

function validarFecha(fecha, hoy) {
  if (!fecha) return 'Selecciona la fecha.';
  if (!esFechaValida(fecha)) return 'La fecha no es válida.';
  if (fecha > hoy) return 'No se permiten fechas futuras.';
  if (fecha < FECHA_MINIMA) return 'La fecha es demasiado antigua.';
  return null;
}

export function validarEntrenamiento({ fecha, sesion, ejercicios }, hoy = fechaLocal()) {
  const errores = {};
  const errFecha = validarFecha(fecha, hoy);
  if (errFecha) errores.fecha = errFecha;
  if (!sesion?.trim()) errores.sesion = 'Selecciona la sesión de rutina realizada.';
  if (!ejercicios || ejercicios.length === 0) errores.ejercicios = 'Marca al menos un ejercicio completado.';
  else if (ejercicios.length > MAX_EJERCICIOS_REGISTRO) errores.ejercicios = `Máximo ${MAX_EJERCICIOS_REGISTRO} ejercicios por registro.`;
  return errores;
}

export function validarMedidas({ fecha, peso, cintura }, hoy = fechaLocal()) {
  const errores = {};
  const errFecha = validarFecha(fecha, hoy);
  if (errFecha) errores.fecha = errFecha;
  const hayPeso = String(peso ?? '').trim() !== '';
  const hayCintura = String(cintura ?? '').trim() !== '';
  if (!hayPeso && !hayCintura) {
    errores.peso = 'Registra tu peso, tu cintura o ambos.';
    return errores;
  }
  const p = aNumero(peso);
  if (hayPeso && !(p >= RANGO_PESO.min && p <= RANGO_PESO.max)) {
    errores.peso = `El peso está fuera del rango permitido (${RANGO_PESO.min} a ${RANGO_PESO.max} kg).`;
  }
  const c = aNumero(cintura);
  if (hayCintura && !(c >= RANGO_CINTURA.min && c <= RANGO_CINTURA.max)) {
    errores.cintura = `La cintura está fuera del rango permitido (${RANGO_CINTURA.min} a ${RANGO_CINTURA.max} cm).`;
  }
  return errores;
}

// Convierte el formulario de medidas en un registro listo para guardar.
export function crearMedida({ id, fecha, peso, cintura, registradoEn = new Date().toISOString() }) {
  const p = aNumero(peso);
  const c = aNumero(cintura);
  return {
    id,
    fecha,
    peso: Number.isNaN(p) ? null : Math.round(p * 10) / 10,
    cintura: Number.isNaN(c) ? null : Math.round(c * 10) / 10,
    registradoEn,
  };
}

// Del más reciente al más antiguo; si la fecha empata, el último capturado primero.
export function ordenarRecientes(lista) {
  return [...lista].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
    return (b.registradoEn ?? '').localeCompare(a.registradoEn ?? '');
  });
}

// Inserta un registro nuevo o reemplaza el que tenga el mismo id.
export function guardarRegistro(lista, registro) {
  const existe = lista.some((r) => r.id === registro.id);
  const nueva = existe ? lista.map((r) => (r.id === registro.id ? { ...r, ...registro } : r)) : [...lista, registro];
  return ordenarRecientes(nueva);
}

export function eliminarRegistro(lista, id) {
  return lista.filter((r) => r.id !== id);
}

const redondear = (n) => Math.round(n * 10) / 10;

function primeraYUltima(medidas, campo) {
  const conValor = ordenarRecientes(medidas).filter((m) => typeof m[campo] === 'number');
  if (conValor.length === 0) return { actual: null, cambio: null };
  const actual = conValor[0][campo];
  const inicial = conValor[conValor.length - 1][campo];
  return { actual, cambio: conValor.length > 1 ? redondear(actual - inicial) : null };
}

// Resumen que se recalcula cada vez que se agrega, edita o elimina un registro.
export function calcularResumen({ entrenamientos = [], medidas = [] }, hoy = fechaLocal()) {
  const hace7 = sumarDias(hoy, -6);
  const peso = primeraYUltima(medidas, 'peso');
  const cintura = primeraYUltima(medidas, 'cintura');
  const recientes = ordenarRecientes(entrenamientos);
  return {
    totalEntrenamientos: entrenamientos.length,
    entrenamientosSemana: entrenamientos.filter((e) => e.fecha >= hace7 && e.fecha <= hoy).length,
    ultimoEntrenamiento: recientes[0]?.fecha ?? null,
    pesoActual: peso.actual,
    cambioPeso: peso.cambio,
    cinturaActual: cintura.actual,
    cambioCintura: cintura.cambio,
  };
}
