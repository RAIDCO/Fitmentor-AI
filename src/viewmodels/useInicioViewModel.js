// ViewModel del panel de inicio: sesión de hoy, semana, racha, hidratación y calorías.
import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { RutinaRepository } from '../data/repositories/RutinaRepository';
import { SaludRepository } from '../data/repositories/SaludRepository';
import { DIAS } from '../domain/constantes';
import { diasSemana, rachaSemanas } from '../domain/logros';
import { calcularResumen, fechaLocal } from '../domain/progreso';
import { diaIdDeFecha, proximaSesion, resumenSesion, sesionDeHoy } from '../domain/rutinas';
import { metaVasos } from '../domain/salud';

export function useInicioViewModel() {
  const { usuario, perfil } = useSesion();
  const [rutina, setRutina] = useState(null);
  const [progreso, setProgreso] = useState({ entrenamientos: [], medidas: [] });
  const [agua, setAgua] = useState({});
  const [nutricion, setNutricion] = useState(null);
  const hoy = fechaLocal();

  const [actualizando, setActualizando] = useState(false);
  const cargar = useCallback(async () => {
    if (!usuario) return;
    const [r, p, a, n] = await Promise.all([
      RutinaRepository.obtener(usuario.id).catch(() => null),
      ProgresoRepository.obtener(usuario.id).catch(() => null),
      SaludRepository.obtenerAgua(usuario.id).catch(() => ({})),
      SaludRepository.obtenerNutricion(usuario.id).catch(() => null),
    ]);
    setRutina(r?.actual ?? null);
    if (p) setProgreso(p);
    setAgua(a ?? {});
    setNutricion(n);
  }, [usuario]);

  // Se recarga cada vez que la pestaña recibe el foco (p. ej. al volver de un entrenamiento).
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  async function recargar() {
    setActualizando(true);
    await cargar();
    setActualizando(false);
  }

  const datos = useMemo(() => {
    const fechasEntrenadas = new Set(progreso.entrenamientos.map((e) => e.fecha));
    const semana = diasSemana(hoy).map((fecha) => {
      const id = diaIdDeFecha(fecha);
      return {
        fecha,
        etiqueta: DIAS.find((d) => d.id === id)?.etiqueta ?? '',
        numero: Number(fecha.slice(8)),
        esHoy: fecha === hoy,
        entrenado: fechasEntrenadas.has(fecha),
        planeado: perfil?.dias?.includes(id) ?? false,
      };
    });
    const sesionHoy = sesionDeHoy(rutina, hoy);
    return {
      semana,
      entrenadosSemana: semana.filter((d) => d.entrenado).length,
      sesionHoy,
      entrenadoHoy: fechasEntrenadas.has(hoy),
      resumenHoy: sesionHoy ? resumenSesion(sesionHoy) : null,
      proxima: sesionHoy ? null : proximaSesion(rutina, hoy),
      racha: rachaSemanas(progreso.entrenamientos, hoy),
      resumen: calcularResumen(progreso, hoy),
    };
  }, [progreso, rutina, perfil, hoy]);

  const vasos = agua[hoy] ?? 0;
  const meta = metaVasos(datos.resumen.pesoActual ?? perfil?.peso);
  // Valor actual en un ref: varios toques rápidos suman correctamente.
  const vasosRef = useRef(vasos);
  vasosRef.current = vasos;

  async function cambiarVasos(delta) {
    if (!usuario) return;
    const nuevo = Math.max(0, Math.min(30, vasosRef.current + delta));
    if (nuevo === vasosRef.current) return;
    vasosRef.current = nuevo;
    setAgua((a) => ({ ...a, [hoy]: nuevo }));
    try {
      await SaludRepository.guardarVasos(usuario.id, hoy, nuevo);
    } catch {
      // Si no se pudo guardar se conserva el valor en pantalla; se reintenta en el siguiente toque.
    }
  }

  return {
    usuario,
    perfil,
    hoy,
    hayRutina: Boolean(rutina),
    ...datos,
    diasMeta: perfil?.dias?.length ?? 0,
    vasos,
    metaVasos: meta,
    nutricion,
    cambiarVasos,
    actualizando,
    recargar,
  };
}
