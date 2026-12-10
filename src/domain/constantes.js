// Catálogos usados por el perfil del cliente (HU02).
export const OBJETIVOS = [
  { id: 'perder_grasa', etiqueta: 'Perder grasa' },
  { id: 'ganar_fuerza', etiqueta: 'Ganar fuerza y masa' },
  { id: 'resistencia', etiqueta: 'Mejorar resistencia' },
  { id: 'salud_movilidad', etiqueta: 'Salud y movilidad' },
];

export const NIVELES = [
  { id: 'principiante', etiqueta: 'Principiante' },
  { id: 'intermedio', etiqueta: 'Intermedio' },
  { id: 'avanzado', etiqueta: 'Avanzado' },
];

export const DIAS = [
  { id: 'lun', etiqueta: 'L', nombre: 'Lunes' },
  { id: 'mar', etiqueta: 'M', nombre: 'Martes' },
  { id: 'mie', etiqueta: 'X', nombre: 'Miércoles' },
  { id: 'jue', etiqueta: 'J', nombre: 'Jueves' },
  { id: 'vie', etiqueta: 'V', nombre: 'Viernes' },
  { id: 'sab', etiqueta: 'S', nombre: 'Sábado' },
  { id: 'dom', etiqueta: 'D', nombre: 'Domingo' },
];

export const etiquetaDe = (lista, id) => lista.find((x) => x.id === id)?.etiqueta ?? '—';
