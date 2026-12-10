// Reglas puras de la membresía del cliente (HU09).
import { GIMNASIO } from './gimnasio.js';
import { fechaLocal } from './progreso.js';

export const DIAS_AVISO_RENOVACION = 5;

export const planPorId = (id) => GIMNASIO.planes.find((p) => p.id === id) ?? null;

function sumarMeses(fechaTexto, meses) {
  const [a, m, d] = fechaTexto.split('-').map(Number);
  const fecha = new Date(a, m - 1 + meses, d);
  // Si el día no existe en el mes destino (31 → 30), se usa el último día del mes.
  if (fecha.getDate() !== d) fecha.setDate(0);
  return fechaLocal(fecha);
}

// Membresía con la que inicia un cliente nuevo en modo local: plan mensual desde su registro.
export function crearMembresiaInicial(fechaInicio, planId = 'mensual') {
  return { planId, inicio: fechaInicio, renovacionAutomatica: true };
}

// Próxima fecha de renovación: el siguiente ciclo del plan que sea hoy o después.
export function proximaRenovacion(membresia, hoy = fechaLocal()) {
  const plan = planPorId(membresia.planId);
  if (!plan || plan.meses === 0) return membresia.inicio;
  let ciclos = 1;
  let fecha = sumarMeses(membresia.inicio, plan.meses);
  while (membresia.renovacionAutomatica && fecha < hoy && ciclos < 1200) {
    ciclos += 1;
    fecha = sumarMeses(membresia.inicio, plan.meses * ciclos);
  }
  return fecha;
}

export function estadoMembresia(membresia, hoy = fechaLocal()) {
  const renovacion = proximaRenovacion(membresia, hoy);
  if (renovacion < hoy) return { estado: 'vencida', etiqueta: 'Vencida', renovacion, diasRestantes: 0 };
  const [a, m, d] = hoy.split('-').map(Number);
  const [ra, rm, rd] = renovacion.split('-').map(Number);
  const diasRestantes = Math.round((new Date(ra, rm - 1, rd) - new Date(a, m - 1, d)) / 86400000);
  if (diasRestantes <= DIAS_AVISO_RENOVACION) {
    return { estado: 'por_vencer', etiqueta: 'Por renovar', renovacion, diasRestantes };
  }
  return { estado: 'activa', etiqueta: 'Activa', renovacion, diasRestantes };
}
