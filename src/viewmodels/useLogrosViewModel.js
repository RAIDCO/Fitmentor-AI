// ViewModel de logros y racha.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { ProgresoRepository } from '../data/repositories/ProgresoRepository';
import { SaludRepository } from '../data/repositories/SaludRepository';
import { calcularLogros, rachaSemanas } from '../domain/logros';
import { calcularResumen } from '../domain/progreso';
import { metaVasos } from '../domain/salud';

export function useLogrosViewModel() {
  const { usuario, perfil } = useSesion();
  const [estado, setEstado] = useState({ logros: [], racha: 0, cargando: true });

  useFocusEffect(
    useCallback(() => {
      if (!usuario) return;
      Promise.all([
        ProgresoRepository.obtener(usuario.id),
        SaludRepository.obtenerAgua(usuario.id).catch(() => ({})),
        SaludRepository.obtenerNutricion(usuario.id).catch(() => null),
      ]).then(([progreso, agua, nutricion]) => {
        const resumen = calcularResumen(progreso);
        const meta = metaVasos(resumen.pesoActual ?? perfil?.peso);
        const logros = calcularLogros({
          ...progreso,
          diasMeta: perfil?.dias?.length ?? 0,
          resumen,
          metaAguaCumplida: Object.values(agua ?? {}).some((v) => v >= meta),
          tieneCalorias: Boolean(nutricion),
        });
        setEstado({ logros, racha: rachaSemanas(progreso.entrenamientos), cargando: false });
      });
    }, [usuario, perfil])
  );

  const obtenidos = estado.logros.filter((l) => l.logrado).length;
  return { ...estado, obtenidos, total: estado.logros.length };
}
