// Temporizador por intervalos (HIIT / tabata): genera la secuencia de fases.

export const PRESETS_INTERVALOS = [
  { id: 'tabata', nombre: 'Tabata', trabajo: 20, descanso: 10, rondas: 8, preparacion: 10 },
  { id: 'hiit', nombre: 'HIIT 40/20', trabajo: 40, descanso: 20, rondas: 10, preparacion: 10 },
  { id: 'emom', nombre: 'EMOM 10', trabajo: 45, descanso: 15, rondas: 10, preparacion: 10 },
  { id: 'suave', nombre: 'Principiante', trabajo: 30, descanso: 30, rondas: 6, preparacion: 10 },
];

export function validarIntervalos({ trabajo, descanso, rondas }) {
  const errores = {};
  if (!(Number(trabajo) >= 5 && Number(trabajo) <= 600)) errores.trabajo = 'Trabajo entre 5 y 600 s.';
  if (!(Number(descanso) >= 0 && Number(descanso) <= 600)) errores.descanso = 'Descanso entre 0 y 600 s.';
  if (!(Number(rondas) >= 1 && Number(rondas) <= 50)) errores.rondas = 'Entre 1 y 50 rondas.';
  return errores;
}

// Lista de fases { tipo: 'preparacion'|'trabajo'|'descanso', duracion, ronda }.
// No se agrega descanso después de la última ronda.
export function generarFases({ trabajo, descanso, rondas, preparacion = 10 }) {
  const fases = [];
  if (preparacion > 0) fases.push({ tipo: 'preparacion', duracion: Number(preparacion), ronda: 0 });
  for (let r = 1; r <= Number(rondas); r++) {
    fases.push({ tipo: 'trabajo', duracion: Number(trabajo), ronda: r });
    if (r < Number(rondas) && Number(descanso) > 0) fases.push({ tipo: 'descanso', duracion: Number(descanso), ronda: r });
  }
  return fases;
}

export const duracionTotal = (fases) => fases.reduce((t, f) => t + f.duracion, 0);

export function formatoReloj(segundos) {
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${seg}` : `${m}:${seg}`;
}
