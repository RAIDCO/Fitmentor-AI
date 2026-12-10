// ViewModel del temporizador por intervalos (HIIT / Tabata).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import { PRESETS_INTERVALOS, duracionTotal, generarFases, validarIntervalos } from '../domain/intervalos';
import { sinErrores } from '../domain/validaciones';

const inicial = PRESETS_INTERVALOS[0];

export function useIntervalosViewModel() {
  const [config, setConfig] = useState({
    trabajo: String(inicial.trabajo),
    descanso: String(inicial.descanso),
    rondas: String(inicial.rondas),
  });
  const [preset, setPreset] = useState(inicial.id);
  const [errores, setErrores] = useState({});
  // ejecucion: { fases, indice, fin (timestamp) | null, pausaRestante (ms) | null }
  const [ejecucion, setEjecucion] = useState(null);
  const [ahora, setAhora] = useState(Date.now());
  const fasesVista = useMemo(() => (sinErrores(validarIntervalos(config)) ? generarFases(config) : []), [config]);

  const enCurso = Boolean(ejecucion && ejecucion.fin);
  useEffect(() => {
    if (!enCurso) return undefined;
    const t = setInterval(() => setAhora(Date.now()), 200);
    return () => clearInterval(t);
  }, [enCurso]);

  // Avanza de fase al terminar el tiempo.
  const avanzando = useRef(false);
  useEffect(() => {
    if (!ejecucion?.fin || ahora < ejecucion.fin || avanzando.current) return;
    avanzando.current = true;
    const siguiente = ejecucion.indice + 1;
    if (siguiente >= ejecucion.fases.length) {
      Vibration.vibrate([0, 500, 200, 500, 200, 500]);
      setEjecucion((e) => ({ ...e, fin: null, terminado: true }));
    } else {
      Vibration.vibrate(ejecucion.fases[siguiente].tipo === 'trabajo' ? [0, 400] : [0, 150, 100, 150]);
      setEjecucion((e) => ({ ...e, indice: siguiente, fin: e.fin + e.fases[siguiente].duracion * 1000 }));
    }
    avanzando.current = false;
  }, [ahora, ejecucion]);

  function cambiar(campo) {
    return (valor) => {
      setConfig((c) => ({ ...c, [campo]: valor.replace(/[^0-9]/g, '') }));
      setErrores((e) => ({ ...e, [campo]: undefined }));
      setPreset(null);
    };
  }

  function elegirPreset(p) {
    setPreset(p.id);
    setConfig({ trabajo: String(p.trabajo), descanso: String(p.descanso), rondas: String(p.rondas) });
    setErrores({});
  }

  function iniciar() {
    const encontrados = validarIntervalos(config);
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    const fases = generarFases(config);
    const t = Date.now();
    setAhora(t);
    setEjecucion({ fases, indice: 0, fin: t + fases[0].duracion * 1000, pausaRestante: null });
  }

  function pausarReanudar() {
    if (!ejecucion || ejecucion.terminado) return;
    const t = Date.now();
    if (ejecucion.fin) {
      setEjecucion({ ...ejecucion, fin: null, pausaRestante: ejecucion.fin - t });
    } else {
      setAhora(t);
      setEjecucion({ ...ejecucion, fin: t + ejecucion.pausaRestante, pausaRestante: null });
    }
  }

  const detener = () => setEjecucion(null);

  let estado = null;
  if (ejecucion) {
    const fase = ejecucion.fases[ejecucion.indice];
    const restanteMs = ejecucion.terminado ? 0 : ejecucion.fin ? ejecucion.fin - ahora : ejecucion.pausaRestante;
    const restanteFase = Math.max(0, Math.ceil(restanteMs / 1000));
    const posteriores = duracionTotal(ejecucion.fases.slice(ejecucion.indice + 1));
    estado = {
      fase,
      siguiente: ejecucion.fases[ejecucion.indice + 1] ?? null,
      restanteFase,
      avanceFase: fase.duracion ? 1 - restanteMs / 1000 / fase.duracion : 1,
      restanteTotal: restanteFase + posteriores,
      rondas: Number(config.rondas),
      pausado: !ejecucion.fin && !ejecucion.terminado,
      terminado: Boolean(ejecucion.terminado),
    };
  }

  return {
    presets: PRESETS_INTERVALOS,
    preset,
    config,
    errores,
    duracionSeg: duracionTotal(fasesVista),
    estado,
    cambiar,
    elegirPreset,
    iniciar,
    pausarReanudar,
    detener,
  };
}
