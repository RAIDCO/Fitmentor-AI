// SessionContext (patrón Observer con Context de React).
// Es el "sujeto": guarda la sesión y el perfil. Las pantallas que usan
// useSesion() se suscriben y se vuelven a dibujar cuando cambian.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ApiClient from '../data/ApiClient';
import { UsuarioRepository } from '../data/repositories/UsuarioRepository';
import { PerfilRepository } from '../data/repositories/PerfilRepository';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);

  const aplicarSesion = useCallback(async (nueva) => {
    ApiClient.setToken(nueva?.token ?? null);
    let perfilNuevo = null;
    if (nueva) {
      try {
        perfilNuevo = await PerfilRepository.obtener(nueva.usuario.id);
      } catch {
        perfilNuevo = null;
      }
    }
    setPerfil(perfilNuevo);
    setSesion(nueva);
  }, []);

  // Al abrir la app se restaura la sesión guardada (HU01, criterio 7).
  useEffect(() => {
    (async () => {
      try {
        await aplicarSesion(await UsuarioRepository.sesionGuardada());
      } catch {
        await aplicarSesion(null);
      } finally {
        setCargando(false);
      }
    })();
  }, [aplicarSesion]);

  const valor = useMemo(
    () => ({
      sesion,
      usuario: sesion?.usuario ?? null,
      perfil,
      cargando,
      async registrar(datos) {
        await aplicarSesion(await UsuarioRepository.registrar(datos));
      },
      async iniciarSesion(datos) {
        await aplicarSesion(await UsuarioRepository.iniciarSesion(datos));
      },
      async cerrarSesion() {
        await UsuarioRepository.cerrarSesion();
        await aplicarSesion(null);
      },
      async guardarPerfil(datos) {
        if (!sesion) throw new Error('Tu sesión terminó. Inicia sesión de nuevo.');
        setPerfil(await PerfilRepository.guardar(sesion.usuario.id, datos));
      },
      async cambiarPassword(datos) {
        await UsuarioRepository.cambiarPassword(sesion.usuario.id, datos);
      },
      async eliminarCuenta(password) {
        await UsuarioRepository.eliminarCuenta(sesion.usuario.id, password);
        await aplicarSesion(null);
      },
    }),
    [sesion, perfil, cargando, aplicarSesion]
  );

  return <SessionContext.Provider value={valor}>{children}</SessionContext.Provider>;
}

export function useSesion() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SessionProvider>.');
  return ctx;
}
