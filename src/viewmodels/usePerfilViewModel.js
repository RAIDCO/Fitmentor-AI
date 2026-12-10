// ViewModel de la pantalla de perfil y objetivo (HU02).
import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useSesion } from '../context/SessionContext';
import { limpiarDecimal, limpiarEntero } from '../domain/texto';
import { LIMITES, sinErrores, validarPerfil } from '../domain/validaciones';

const VACIO = { objetivo: null, nivel: null, dias: [], edad: '', peso: '', estatura: '', limitaciones: '', sexo: null };

const desdePerfil = (perfil) => ({
  ...VACIO,
  ...perfil,
  edad: String(perfil.edad ?? ''),
  peso: String(perfil.peso ?? ''),
  estatura: String(perfil.estatura ?? ''),
  limitaciones: perfil.limitaciones ?? '',
  sexo: perfil.sexo ?? null,
});

// Limpieza de lo que se escribe en cada campo numérico.
const LIMPIEZA = {
  edad: (v) => limpiarEntero(v, 2),
  peso: limpiarDecimal,
  estatura: limpiarDecimal,
  limitaciones: (v) => v.slice(0, LIMITES.limitaciones),
};

export function usePerfilViewModel() {
  const { perfil, guardarPerfil } = useSesion();
  // Si ya hay perfil se precargan sus datos para editarlos (criterio 6).
  const [form, setForm] = useState(perfil ? desdePerfil(perfil) : VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const ocupado = useRef(false);
  const esEdicion = Boolean(perfil);

  // Si el perfil termina de cargar después de abrir la pantalla, se precarga.
  const precargado = useRef(Boolean(perfil));
  useEffect(() => {
    if (perfil && !precargado.current) {
      precargado.current = true;
      setForm(desdePerfil(perfil));
    }
  }, [perfil]);

  const cambiar = (campo) => (valor) => {
    const limpio = LIMPIEZA[campo] && typeof valor === 'string' ? LIMPIEZA[campo](valor) : valor;
    setForm((f) => ({ ...f, [campo]: limpio }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setErrorGeneral('');
  };

  const alternarDia = (dia) => {
    setForm((f) => ({
      ...f,
      dias: f.dias.includes(dia) ? f.dias.filter((d) => d !== dia) : [...f.dias, dia],
    }));
    setErrores((e) => ({ ...e, dias: undefined }));
  };

  async function guardar() {
    if (ocupado.current) return;
    const encontrados = validarPerfil(form);
    setErrores(encontrados);
    if (!sinErrores(encontrados)) {
      setErrorGeneral('Revisa los campos marcados en rojo.');
      return;
    }
    ocupado.current = true;
    setGuardando(true);
    try {
      await guardarPerfil(form);
      // Al editar se regresa a la pantalla anterior (Inicio); un perfil nuevo entra a Inicio.
      if (esEdicion && router.canGoBack()) router.back();
      else router.replace('/inicio');
    } catch (e) {
      setErrorGeneral(e?.message ?? 'No se pudo guardar el perfil. Intenta de nuevo.');
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  }

  return { form, errores, errorGeneral, guardando, esEdicion, cambiar, alternarDia, guardar };
}
