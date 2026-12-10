// ViewModel del chat con el asesor virtual (HU03).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSesion } from '../context/SessionContext';
import { AsesorRepository, crearMensaje } from '../data/repositories/AsesorRepository';
import { MAX_CARACTERES_MENSAJE, SUGERENCIAS_INICIALES, validarMensaje } from '../domain/asesor';

export function useAsesorViewModel() {
  const { usuario, perfil } = useSesion();
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [escribiendo, setEscribiendo] = useState(false);
  const mensajesRef = useRef([]);
  const ocupado = useRef(false);

  const aplicar = useCallback((lista) => {
    mensajesRef.current = lista;
    setMensajes(lista);
  }, []);

  // Restaura la conversación guardada al abrir el chat (criterio 5).
  useEffect(() => {
    if (!usuario) return undefined;
    let activo = true;
    AsesorRepository.obtenerHistorial(usuario.id)
      .then((lista) => activo && aplicar(Array.isArray(lista) ? lista : []))
      .catch(() => activo && aplicar([]))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [usuario, aplicar]);

  function cambiarTexto(valor) {
    setTexto(valor.slice(0, MAX_CARACTERES_MENSAJE));
    setError(null);
  }

  // texto opcional: permite enviar una pregunta sugerida directamente.
  async function enviar(sugerencia) {
    // Bloqueo síncrono: evita envíos dobles por toques repetidos.
    if (ocupado.current || !usuario) return;
    const original = typeof sugerencia === 'string' ? sugerencia : texto;
    const problema = validarMensaje(original);
    if (problema) {
      setError(problema);
      return;
    }
    ocupado.current = true;
    const contenido = original.trim();
    const conPregunta = [...mensajesRef.current, crearMensaje('usuario', contenido)];
    aplicar(conPregunta);
    if (typeof sugerencia !== 'string') setTexto('');
    setEscribiendo(true);
    setError(null);
    try {
      await AsesorRepository.guardarHistorial(usuario.id, conPregunta);
      const respuesta = await AsesorRepository.responder({ texto: contenido, usuario, perfil, historial: conPregunta });
      const conRespuesta = [...mensajesRef.current, respuesta];
      aplicar(conRespuesta);
      await AsesorRepository.guardarHistorial(usuario.id, conRespuesta);
    } catch {
      setError('No se pudo obtener una respuesta. Intenta de nuevo.');
    } finally {
      setEscribiendo(false);
      ocupado.current = false;
    }
  }

  async function limpiar() {
    if (!usuario) return;
    await AsesorRepository.borrarHistorial(usuario.id);
    aplicar([]);
  }

  // Sugerencias del último mensaje del asesor (o las iniciales).
  const ultimo = [...mensajes].reverse().find((m) => m.rol === 'asesor');
  const sugerencias = ultimo?.sugerencias?.length ? ultimo.sugerencias : SUGERENCIAS_INICIALES;
  const nombre = usuario?.nombre?.trim().split(/\s+/)[0] ?? '';

  return {
    bienvenida: `¡Hola${nombre ? `, ${nombre}` : ''}! Soy tu asesor virtual. Pregúntame qué te toca entrenar hoy, cómo se hace un ejercicio, tu progreso, tus calorías o cualquier duda del gimnasio.`,
    sugerencias,
    mensajes,
    texto,
    error,
    cargando,
    escribiendo,
    caracteres: texto.length,
    maxCaracteres: MAX_CARACTERES_MENSAJE,
    puedeEnviar: !escribiendo && !validarMensaje(texto),
    cambiarTexto,
    enviar,
    limpiar,
  };
}
