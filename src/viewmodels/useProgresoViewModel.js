// ViewModel del registro de entrenamientos y medidas (HU06) con resumen (HU07).
import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { RutinaRepository } from '../data/repositories/RutinaRepository';
import { calcularResumen, fechaLocal, ordenarRecientes, validarEntrenamiento, validarMedidas } from '../domain/progreso';
import { entrenamientosPorSemana, rachaSemanas } from '../domain/logros';
import { detectarLimitaciones, ejerciciosPermitidos } from '../domain/rutinas';
import { sinErrores } from '../domain/validaciones';
import { limpiarDecimal } from '../domain/texto';

export const SESION_LIBRE = { id: 'libre', nombre: 'Sesión libre' };

const entrenoVacio = () => ({ id: null, registradoEn: null, fecha: fechaLocal(), sesionId: null, sesion: '', ejercicios: [] });
const medidaVacia = () => ({ id: null, registradoEn: null, fecha: fechaLocal(), peso: '', cintura: '' });

export function useProgresoViewModel() {
  const { usuario, perfil } = useSesion();
  const [progreso, setProgreso] = useState({ entrenamientos: [], medidas: [] });
  const [rutina, setRutina] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [pestana, setPestana] = useState('entrenamiento');
  const [entreno, setEntreno] = useState(entrenoVacio);
  const [medida, setMedida] = useState(medidaVacia);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const [actualizando, setActualizando] = useState(false);
  const cargar = useCallback(async () => {
    if (!usuario) return;
    try {
      const [p, r] = await Promise.all([ProgresoRepository.obtener(usuario.id), RutinaRepository.obtener(usuario.id).catch(() => null)]);
      setProgreso(p);
      setRutina(r?.actual ?? null);
    } catch {
      setErrorGeneral('No se pudo cargar tu progreso.');
    } finally {
      setCargando(false);
    }
  }, [usuario]);

  // Se recarga al enfocar la pestaña (p. ej. tras un entrenamiento guiado). Si no se está
  // editando un registro, la fecha del formulario vuelve a ser la de hoy.
  useFocusEffect(
    useCallback(() => {
      cargar();
      setEntreno((f) => (f.id ? f : { ...f, fecha: fechaLocal() }));
      setMedida((f) => (f.id ? f : { ...f, fecha: fechaLocal() }));
    }, [cargar])
  );

  async function recargar() {
    setActualizando(true);
    await cargar();
    setActualizando(false);
  }

  // Sesiones disponibles: las de la rutina actual más una sesión libre.
  const sesiones = useMemo(() => {
    const deRutina = (rutina?.sesiones ?? []).map((s) => ({
      id: s.id,
      nombre: `${s.nombreDia} · ${s.enfoque}`,
      ejercicios: s.ejercicios.map((e) => e.nombre),
    }));
    const libres = ejerciciosPermitidos(detectarLimitaciones(perfil?.limitaciones)).map((e) => e.nombre);
    return [...deRutina, { ...SESION_LIBRE, ejercicios: libres }];
  }, [rutina, perfil]);

  const sesionElegida = sesiones.find((s) => s.id === entreno.sesionId) ?? null;
  // Al editar, se conservan ejercicios guardados aunque ya no estén en la sesión.
  const opcionesEjercicio = sesionElegida
    ? [...new Set([...sesionElegida.ejercicios, ...entreno.ejercicios])]
    : [];

  const resumen = useMemo(() => calcularResumen(progreso), [progreso]);
  const graficas = useMemo(() => {
    const conPeso = ordenarRecientes(progreso.medidas).filter((m) => typeof m.peso === 'number').slice(0, 8).reverse();
    const conCintura = ordenarRecientes(progreso.medidas).filter((m) => typeof m.cintura === 'number').slice(0, 8).reverse();
    const punto = (campo) => (m) => ({ etiqueta: `${Number(m.fecha.slice(8))}/${Number(m.fecha.slice(5, 7))}`, valor: m[campo] });
    return {
      semanas: entrenamientosPorSemana(progreso.entrenamientos, 8),
      peso: conPeso.map(punto('peso')),
      cintura: conCintura.map(punto('cintura')),
      racha: rachaSemanas(progreso.entrenamientos),
      minutos: Math.round(progreso.entrenamientos.reduce((t, e) => t + (e.duracionSeg ?? 0), 0) / 60),
    };
  }, [progreso]);

  function limpiarAvisos(campo) {
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setMensaje(null);
    setErrorGeneral(null);
  }

  // La fecha se valida en cuanto se elige: una fecha futura se identifica de inmediato.
  function avisoFecha(fecha) {
    if (fecha && fecha > fechaLocal()) setErrores((e) => ({ ...e, fecha: 'No se permiten fechas futuras.' }));
  }

  const cambiarEntreno = (campo) => (valor) => {
    setEntreno((f) => ({ ...f, [campo]: valor }));
    limpiarAvisos(campo);
    if (campo === 'fecha') avisoFecha(valor);
  };

  function elegirSesion(sesion) {
    setEntreno((f) => ({ ...f, sesionId: sesion.id, sesion: sesion.nombre, ejercicios: [...sesion.ejercicios] }));
    limpiarAvisos('sesion');
    limpiarAvisos('ejercicios');
  }

  function alternarEjercicio(nombre) {
    setEntreno((f) => ({
      ...f,
      ejercicios: f.ejercicios.includes(nombre) ? f.ejercicios.filter((e) => e !== nombre) : [...f.ejercicios, nombre],
    }));
    limpiarAvisos('ejercicios');
  }

  const cambiarMedida = (campo) => (valor) => {
    const limpio = campo === 'peso' || campo === 'cintura' ? limpiarDecimal(valor) : valor;
    setMedida((f) => ({ ...f, [campo]: limpio }));
    limpiarAvisos(campo);
    if (campo === 'fecha') avisoFecha(valor);
  };

  const ponerFecha = (dias) => {
    const hoy = new Date();
    hoy.setDate(hoy.getDate() + dias);
    const fecha = fechaLocal(hoy);
    if (pestana === 'entrenamiento') cambiarEntreno('fecha')(fecha);
    else cambiarMedida('fecha')(fecha);
  };

  const ocupado = useRef(false);
  async function ejecutar(accion, textoExito) {
    if (ocupado.current) return false;
    ocupado.current = true;
    setGuardando(true);
    setErrorGeneral(null);
    try {
      const nuevo = await accion();
      setProgreso(await ProgresoRepository.obtener(usuario.id).catch(() => nuevo));
      setMensaje(textoExito);
      return true;
    } catch {
      setErrorGeneral('No se pudo guardar el cambio. Intenta de nuevo.');
      return false;
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  }

  async function guardarEntreno() {
    if (ocupado.current) return;
    const encontrados = validarEntrenamiento(entreno, fechaLocal());
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    const editando = Boolean(entreno.id);
    const ok = await ejecutar(
      () => ProgresoRepository.guardarEntrenamiento(usuario.id, entreno),
      editando ? 'Entrenamiento actualizado.' : 'Entrenamiento registrado.'
    );
    if (ok) setEntreno(entrenoVacio());
  }

  async function guardarMedida() {
    if (ocupado.current) return;
    const encontrados = validarMedidas(medida, fechaLocal());
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    const editando = Boolean(medida.id);
    const ok = await ejecutar(
      () => ProgresoRepository.guardarMedida(usuario.id, medida),
      editando ? 'Medidas actualizadas.' : 'Medidas registradas.'
    );
    if (ok) setMedida(medidaVacia());
  }

  function editar(tipo, registro) {
    setErrores({});
    setMensaje(null);
    setPestana(tipo);
    if (tipo === 'entrenamiento') {
      const sesion = sesiones.find((s) => s.nombre === registro.sesion);
      setEntreno({
        id: registro.id,
        registradoEn: registro.registradoEn,
        fecha: registro.fecha,
        sesionId: sesion?.id ?? SESION_LIBRE.id,
        sesion: registro.sesion,
        ejercicios: [...registro.ejercicios],
      });
    } else {
      setMedida({
        id: registro.id,
        registradoEn: registro.registradoEn,
        fecha: registro.fecha,
        peso: registro.peso == null ? '' : String(registro.peso),
        cintura: registro.cintura == null ? '' : String(registro.cintura),
      });
    }
  }

  function cancelarEdicion() {
    setErrores({});
    if (pestana === 'entrenamiento') setEntreno(entrenoVacio());
    else setMedida(medidaVacia());
  }

  async function eliminar(tipo, id) {
    await ejecutar(
      () => ProgresoRepository.eliminar(usuario.id, tipo, id),
      tipo === 'entrenamiento' ? 'Entrenamiento eliminado.' : 'Medida eliminada.'
    );
    // Si se borra el registro que se estaba editando, se limpia el formulario.
    if (tipo === 'entrenamiento' && entreno.id === id) setEntreno(entrenoVacio());
    if (tipo === 'medida' && medida.id === id) setMedida(medidaVacia());
  }

  function cambiarPestana(nueva) {
    setPestana(nueva);
    setErrores({});
    setMensaje(null);
  }

  return {
    hoy: fechaLocal(),
    actualizando,
    recargar,
    cargando,
    guardando,
    pestana,
    cambiarPestana,
    resumen,
    graficas,
    entrenamientos: progreso.entrenamientos,
    medidas: progreso.medidas,
    hayRutina: Boolean(rutina),
    sesiones,
    entreno,
    opcionesEjercicio,
    medida,
    errores,
    errorGeneral,
    mensaje,
    cambiarEntreno,
    elegirSesion,
    alternarEjercicio,
    cambiarMedida,
    ponerFecha,
    guardarEntreno,
    guardarMedida,
    editar,
    cancelarEdicion,
    eliminar,
  };
}
