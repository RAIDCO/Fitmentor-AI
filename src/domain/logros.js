// Racha semanal, actividad de la semana y logros desbloqueables (motivación, HU07).
import { fechaLocal, sumarDias } from './progreso.js';

// Lunes de la semana de una fecha "AAAA-MM-DD".
export function inicioSemana(fechaTexto) {
  const [a, m, d] = fechaTexto.split('-').map(Number);
  const dia = new Date(a, m - 1, d).getDay(); // 0 = domingo
  return sumarDias(fechaTexto, dia === 0 ? -6 : 1 - dia);
}

// Fechas de lunes a domingo de la semana actual.
export function diasSemana(hoy = fechaLocal()) {
  const lunes = inicioSemana(hoy);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

// Semanas consecutivas con al menos un entrenamiento. La semana en curso
// solo rompe la racha cuando termina sin entrenar.
export function rachaSemanas(entrenamientos, hoy = fechaLocal()) {
  const semanas = new Set(entrenamientos.filter((e) => e.fecha <= hoy).map((e) => inicioSemana(e.fecha)));
  let semana = inicioSemana(hoy);
  if (!semanas.has(semana)) semana = sumarDias(semana, -7);
  let racha = 0;
  while (semanas.has(semana)) {
    racha += 1;
    semana = sumarDias(semana, -7);
  }
  return racha;
}

// Entrenamientos por semana de las últimas n semanas (para la gráfica).
export function entrenamientosPorSemana(entrenamientos, semanas = 8, hoy = fechaLocal()) {
  const actual = inicioSemana(hoy);
  return Array.from({ length: semanas }, (_, i) => {
    const inicio = sumarDias(actual, -7 * (semanas - 1 - i));
    const fin = sumarDias(inicio, 6);
    const [, m, d] = inicio.split('-').map(Number);
    return {
      inicio,
      etiqueta: `${d}/${m}`,
      valor: entrenamientos.filter((e) => e.fecha >= inicio && e.fecha <= fin).length,
    };
  });
}

export const LOGROS = [
  { id: 'primer_entreno', titulo: 'Primer paso', detalle: 'Registra tu primer entrenamiento', icono: 'footsteps', meta: (d) => d.total >= 1 },
  { id: 'cinco', titulo: 'Constancia', detalle: 'Completa 5 entrenamientos', icono: 'barbell', meta: (d) => d.total >= 5, progreso: (d) => d.total / 5 },
  { id: 'diez', titulo: 'Imparable', detalle: 'Completa 10 entrenamientos', icono: 'flame', meta: (d) => d.total >= 10, progreso: (d) => d.total / 10 },
  { id: 'veinticinco', titulo: 'Atleta', detalle: 'Completa 25 entrenamientos', icono: 'medal', meta: (d) => d.total >= 25, progreso: (d) => d.total / 25 },
  { id: 'cincuenta', titulo: 'Leyenda', detalle: 'Completa 50 entrenamientos', icono: 'trophy', meta: (d) => d.total >= 50, progreso: (d) => d.total / 50 },
  { id: 'racha4', titulo: 'Mes de hierro', detalle: '4 semanas seguidas entrenando', icono: 'calendar', meta: (d) => d.racha >= 4, progreso: (d) => d.racha / 4 },
  { id: 'semana_meta', titulo: 'Semana perfecta', detalle: 'Cumple tus días meta en una semana', icono: 'star', meta: (d) => d.semanaPerfecta },
  { id: 'medida', titulo: 'Punto de partida', detalle: 'Registra tus primeras medidas', icono: 'resize', meta: (d) => d.medidas >= 1 },
  { id: 'menos2', titulo: 'Progreso real', detalle: 'Baja 2 kg o 3 cm de cintura', icono: 'trending-down', meta: (d) => d.cambioPeso <= -2 || d.cambioCintura <= -3 },
  { id: 'agua', titulo: 'Hidratado', detalle: 'Cumple tu meta de agua un día', icono: 'water', meta: (d) => d.metaAguaCumplida },
  { id: 'calorias', titulo: 'Plan nutricional', detalle: 'Calcula tus calorías diarias', icono: 'nutrition', meta: (d) => d.tieneCalorias },
  { id: 'en_vivo', titulo: 'Modo bestia', detalle: 'Termina un entrenamiento guiado', icono: 'stopwatch', meta: (d) => d.entrenosGuiados >= 1 },
];

// datos: { entrenamientos, medidas, diasMeta, resumen, metaAguaCumplida, tieneCalorias }
export function calcularLogros({ entrenamientos = [], medidas = [], diasMeta = 0, resumen = {}, metaAguaCumplida = false, tieneCalorias = false }, hoy = fechaLocal()) {
  const porSemana = new Map();
  for (const e of entrenamientos) {
    const s = inicioSemana(e.fecha);
    porSemana.set(s, new Set([...(porSemana.get(s) ?? []), e.fecha]));
  }
  const datos = {
    total: entrenamientos.length,
    racha: rachaSemanas(entrenamientos, hoy),
    semanaPerfecta: diasMeta > 0 && [...porSemana.values()].some((dias) => dias.size >= diasMeta),
    medidas: medidas.length,
    cambioPeso: resumen.cambioPeso ?? 0,
    cambioCintura: resumen.cambioCintura ?? 0,
    metaAguaCumplida,
    tieneCalorias,
    entrenosGuiados: entrenamientos.filter((e) => e.duracionSeg > 0).length,
  };
  return LOGROS.map((l) => {
    const logrado = Boolean(l.meta(datos));
    return {
      id: l.id,
      titulo: l.titulo,
      detalle: l.detalle,
      icono: l.icono,
      logrado,
      progreso: logrado ? 1 : Math.min(1, l.progreso ? l.progreso(datos) : 0),
    };
  });
}
