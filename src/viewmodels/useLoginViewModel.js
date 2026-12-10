// ViewModel de la pantalla de inicio de sesión (HU01).
// Maneja el estado del formulario, valida y llama al contexto de sesión.
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { sinErrores, validarLogin } from '../domain/validaciones';

export function useLoginViewModel() {
  const { iniciarSesion } = useSesion();
  const [form, setForm] = useState({ correo: '', password: '' });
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
    if (ocupado.current) return;
    const encontrados = validarLogin(form);
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      await iniciarSesion({ ...form, correo: form.correo.trim() });
      // La pantalla de arranque decide: Inicio o Perfil (si aún no lo captura).
      router.replace('/');
    } catch (e) {
      setErrorGeneral(e?.message ?? 'No se pudo iniciar sesión. Intenta de nuevo.');
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return { form, errores, errorGeneral, enviando, cambiar, enviar };
}
