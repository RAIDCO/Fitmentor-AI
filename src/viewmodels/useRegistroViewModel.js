// ViewModel de la pantalla de registro (HU01).
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { fuerzaPassword, sinErrores, validarRegistro } from '../domain/validaciones';

export function useRegistroViewModel() {
  const { registrar } = useSesion();
  const [form, setForm] = useState({ nombre: '', correo: '', password: '', confirmacion: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  const cambiar = (campo) => (valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setErrorGeneral('');
  };

  async function enviar() {
    // Bloqueo síncrono contra toques repetidos (no crea cuentas duplicadas).
    if (ocupado.current) return;
    const encontrados = validarRegistro(form);
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      await registrar({ ...form, correo: form.correo.trim() });
      // Una cuenta nueva aún no tiene perfil: se envía a capturarlo (HU02).
      router.replace({ pathname: '/perfil', params: { nuevo: '1' } });
    } catch (e) {
      setErrorGeneral(e?.message ?? 'No se pudo crear la cuenta. Intenta de nuevo.');
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return { form, errores, errorGeneral, enviando, fuerza: fuerzaPassword(form.password), cambiar, enviar };
}
