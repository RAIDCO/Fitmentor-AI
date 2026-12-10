// ViewModel del entrenamiento guiado en vivo: series, temporizador de descanso y registro final.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import { useSesion } from '../context/SessionContext';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { RutinaRepository } from '../data/repositories/RutinaRepository';
import { fechaLocal } from '../domain/progreso';
import { etiquetaSesion } from '../domain/rutinas';

export function useEntrenarViewModel(sesionId) {
  const { usuario } = useSesion();
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [hechas, setHechas] = useState({}); // { idEjercicio: series completadas }
  const [inicio] = useState(() => Date.now());
  const [ahora, setAhora] = useState(() => Date.now());
  const [descanso, setDescanso] = useState(null); // { fin, total, ejercicio }
  const [terminado, setTerminado] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [yaHechaHoy, setYaHechaHoy] = useState(false);
  const vibro = useRef(false);
  const guardandoRef = useRef(false);

  useEffect(() => {
    if (!usuario) return;
    (async () => {
      try {
        const r = await RutinaRepository.obtener(usuario.id);
        const s = r?.actual?.sesiones.find((x) => x.id === sesionId) ?? null;
        setSesion(s);
        if (s) {
          const p = await ProgresoRepository.obtener(usuario.id).catch(() => null);
          const hoy = fechaLocal();
          setYaHechaHoy(Boolean(p?.entrenamientos?.some((e) => e.fecha === hoy && e.sesion === etiquetaSesion(s))));
        }
      } catch {
        setSesion(null);
      } finally {
        setCargando(false);
      }
    })();
  }, [usuario, sesionId]);

  // Reloj: un tick cada 250 ms basado en marcas de tiempo (no se desfasa).
  useEffect(() => {
    if (terminado) return undefined;
    const t = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(t);
  }, [terminado]);

  const restante = descanso ? Math.max(0, Math.ceil((descanso.fin - ahora) / 1000)) : 0;

  useEffect(() => {
    if (descanso && restante === 0 && !vibro.current) {
      vibro.current = true;
      Vibration.vibrate([0, 300, 150, 300]);
      setDescanso(null);
    }
  }, [descanso, restante]);

  function marcarSerie(ejercicio) {
    const actuales = hechas[ejercicio.id] ?? 0;
    if (actuales >= ejercicio.series) {
      // Tocar un ejercicio completo reinicia su conteo.
      setHechas((h) => ({ ...h, [ejercicio.id]: 0 }));
      return;
    }
    setHechas((h) => ({ ...h, [ejercicio.id]: actuales + 1 }));
    vibro.current = false;
    setDescanso({ fin: Date.now() + ejercicio.descansoSeg * 1000, total: ejercicio.descansoSeg, ejercicio: ejercicio.nombre });
  }

  const ajustarDescanso = (seg) =>
    setDescanso((d) => (d ? { ...d, fin: d.fin + seg * 1000, total: Math.max(1, d.total + seg) } : d));
  const saltarDescanso = () => setDescanso(null);

  const totales = useMemo(() => {
    if (!sesion) return { series: 0, hechas: 0 };
    return sesion.ejercicios.reduce(
      (t, e) => ({ series: t.series + e.series, hechas: t.hechas + Math.min(e.series, hechas[e.id] ?? 0) }),
      { series: 0, hechas: 0 }
    );
  }, [sesion, hechas]);

  async function terminar() {
    // Evita guardar el mismo entrenamiento dos veces con toques repetidos.
    if (!sesion || !usuario || guardandoRef.current || terminado) return;
    const completados = sesion.ejercicios.filter((e) => (hechas[e.id] ?? 0) > 0);
    if (completados.length === 0) {
      setError('Marca al menos una serie antes de terminar.');
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    setError(null);
    const duracionSeg = Math.round((Date.now() - inicio) / 1000);
    try {
      await ProgresoRepository.guardarEntrenamiento(usuario.id, {
        fecha: fechaLocal(),
        sesion: etiquetaSesion(sesion),
        ejercicios: completados.map((e) => e.nombre),
        duracionSeg,
        series: totales.hechas,
      });
      setDescanso(null);
      setTerminado({ duracionSeg, series: totales.hechas, ejercicios: completados.length });
    } catch {
      setError('No se pudo guardar el entrenamiento.');
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  return {
    cargando,
    sesion,
    yaHechaHoy,
    hechas,
    transcurridoSeg: Math.round((ahora - inicio) / 1000),
    descanso: descanso ? { ...descanso, restante } : null,
    totales,
    terminado,
    guardando,
    error,
    marcarSerie,
    ajustarDescanso,
    saltarDescanso,
    terminar,
  };
}
