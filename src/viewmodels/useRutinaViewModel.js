// ViewModel de la rutina sugerida (HU04).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { RutinaRepository } from '../data/repositories/RutinaRepository';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { fechaLocal } from '../domain/progreso';
import { detectarLimitaciones, etiquetaSesion, perfilCompletoParaRutina, rutinaDesactualizada } from '../domain/rutinas';

export function useRutinaViewModel() {
  const { usuario, perfil } = useSesion();
  const [estado, setEstado] = useState({ actual: null, historial: [] });
  const [cargando, setCargando] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState(null);
  const perfilCompleto = perfilCompletoParaRutina(perfil);
  const [hechasHoy, setHechasHoy] = useState([]); // etiquetas de sesiones registradas hoy

  // Al volver a la pestaña (por ejemplo, después de entrenar en vivo) se revisa lo hecho hoy.
  useFocusEffect(
    useCallback(() => {
      if (!usuario) return undefined;
      let activo = true;
      ProgresoRepository.obtener(usuario.id)
        .then((p) => {
          const hoy = fechaLocal();
          if (activo) setHechasHoy((p?.entrenamientos ?? []).filter((e) => e.fecha === hoy).map((e) => e.sesion));
        })
        .catch(() => {});
      return () => {
        activo = false;
      };
    }, [usuario])
  );

  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    (async () => {
      try {
        let datos = await RutinaRepository.obtener(usuario.id);
        // Primera visita: se genera la primera sugerencia automáticamente.
        if (!datos?.actual && perfilCompletoParaRutina(perfil)) {
          datos = await RutinaRepository.generarNueva(usuario.id, perfil);
        }
        if (activo) setEstado(datos ?? { actual: null, historial: [] });
      } catch (e) {
        if (activo) setError(e.message);
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [usuario, perfil]);

  const ocupado = useRef(false);
  async function nuevaSugerencia() {
    // Evita generar varias rutinas con toques repetidos.
    if (!perfilCompleto || ocupado.current) return;
    ocupado.current = true;
    setGenerando(true);
    setError(null);
    try {
      setEstado(await RutinaRepository.generarNueva(usuario.id, perfil));
    } catch (e) {
      setError(e.message);
    } finally {
      ocupado.current = false;
      setGenerando(false);
    }
  }

  async function restaurar(idRutina) {
    if (ocupado.current) return;
    ocupado.current = true;
    setError(null);
    try {
      setEstado(await RutinaRepository.restaurar(usuario.id, idRutina));
    } catch (e) {
      setError(e.message);
    } finally {
      ocupado.current = false;
    }
  }

  const textoLimitacion = perfil?.limitaciones?.trim() ?? '';
  return {
    rutina: estado.actual,
    historial: estado.historial ?? [],
    cargando,
    generando,
    error,
    perfilCompleto,
    textoLimitacion,
    // Hay limitación escrita pero no se reconoce una zona del cuerpo.
    limitacionSinZona: Boolean(textoLimitacion) && detectarLimitaciones(textoLimitacion).length === 0,
    desactualizada: rutinaDesactualizada(estado.actual, perfil),
    nuevaSugerencia,
    restaurar,
    hechaHoy: (sesion) => hechasHoy.includes(etiquetaSesion(sesion)),
  };
}
