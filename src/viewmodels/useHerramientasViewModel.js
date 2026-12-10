// ViewModels de las herramientas: calculadora de calorías, composición corporal y 1RM.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { SaludRepository } from '../data/repositories/SaludRepository';
import {
  actividadSugerida,
  calcularCalorias,
  calcularIMC,
  estimar1RM,
  indiceCinturaEstatura,
  tablaCargas,
  validarCalculadora,
} from '../domain/salud';
import { sinErrores } from '../domain/validaciones';

export function useCaloriasViewModel() {
  const { usuario, perfil, guardarPerfil } = useSesion();
  const [form, setForm] = useState({
    sexo: perfil?.sexo ?? null,
    edad: perfil?.edad ? String(perfil.edad) : '',
    peso: perfil?.peso ? String(perfil.peso) : '',
    estatura: perfil?.estatura ? String(perfil.estatura) : '',
    actividad: actividadSugerida(perfil?.dias?.length ?? 0),
    objetivo: perfil?.objetivo ?? 'salud_movilidad',
  });
  const [guardado, setGuardado] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    if (!usuario) return;
    SaludRepository.obtenerNutricion(usuario.id).then(setGuardado).catch(() => {});
  }, [usuario]);

  // Si el perfil termina de cargar después de abrir la pantalla, se rellenan los campos vacíos.
  useEffect(() => {
    if (!perfil) return;
    setForm((f) => ({
      ...f,
      sexo: f.sexo ?? perfil.sexo ?? null,
      edad: f.edad || (perfil.edad ? String(perfil.edad) : ''),
      peso: f.peso || (perfil.peso ? String(perfil.peso) : ''),
      estatura: f.estatura || (perfil.estatura ? String(perfil.estatura) : ''),
      ...(f.edad || f.peso ? {} : { actividad: actividadSugerida(perfil.dias?.length ?? 0), objetivo: perfil.objetivo ?? f.objetivo }),
    }));
  }, [perfil]);

  const errores = validarCalculadora(form);
  const valido = sinErrores(errores);
  const resultado = useMemo(() => (valido ? calcularCalorias(form) : null), [form, valido]);

  const cambiar = (campo) => (valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setMensaje(null);
  };

  async function guardar() {
    if (!resultado || !usuario) return;
    setGuardando(true);
    try {
      setGuardado(await SaludRepository.guardarNutricion(usuario.id, { ...resultado, actividad: form.actividad, objetivo: form.objetivo }));
      // El sexo se guarda en el perfil para no volver a pedirlo.
      if (perfil && perfil.sexo !== form.sexo) await guardarPerfil({ ...perfil, sexo: form.sexo });
      setMensaje('Plan guardado. Lo verás en tu inicio.');
    } catch {
      setMensaje(null);
    } finally {
      setGuardando(false);
    }
  }

  return { form, errores, resultado, guardado, guardando, mensaje, cambiar, guardar };
}

export function useComposicionViewModel() {
  const { usuario, perfil } = useSesion();
  const [medidas, setMedidas] = useState([]);

  useFocusEffect(
    useCallback(() => {
      if (!usuario) return;
      ProgresoRepository.obtener(usuario.id)
        .then((p) => setMedidas(p.medidas))
        .catch(() => {});
    }, [usuario])
  );

  const peso = medidas.find((m) => typeof m.peso === 'number')?.peso ?? perfil?.peso;
  const cintura = medidas.find((m) => typeof m.cintura === 'number')?.cintura ?? null;
  const estatura = perfil?.estatura;
  return {
    peso,
    cintura,
    estatura,
    imc: calcularIMC(peso, estatura),
    ice: cintura ? indiceCinturaEstatura(cintura, estatura) : null,
  };
}

export function useFuerzaViewModel() {
  const [peso, setPeso] = useState('');
  const [reps, setReps] = useState('');
  const rm = estimar1RM(peso, reps);
  const fueraDeRango = peso !== '' && reps !== '' && rm == null;
  return {
    peso,
    reps,
    setPeso,
    setReps,
    rm,
    error: fueraDeRango ? 'Usa un peso entre 1 y 500 kg y entre 1 y 12 repeticiones.' : null,
    tabla: rm ? tablaCargas(rm) : [],
  };
}
