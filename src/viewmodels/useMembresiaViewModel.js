// ViewModel de la membresía del cliente (HU09).
import { useEffect, useState } from 'react';
import { useSesion } from '../context/SessionContext';
import { MembresiaRepository } from '../data/repositories/MembresiaRepository';
import { estadoMembresia, planPorId } from '../domain/membresia';

export function useMembresiaViewModel() {
  const { usuario } = useSesion();
  const [membresia, setMembresia] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    MembresiaRepository.obtener(usuario)
      .then((m) => activo && setMembresia(m))
      .catch(() => activo && setError('No se pudo cargar tu membresía.'));
    return () => {
      activo = false;
    };
  }, [usuario]);

  return {
    cargando: !membresia && !error,
    error,
    membresia,
    plan: membresia ? planPorId(membresia.planId) : null,
    estado: membresia ? estadoMembresia(membresia) : null,
  };
}
