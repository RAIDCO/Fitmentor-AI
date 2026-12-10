// Vista: cuenta y seguridad. Cambio de contraseña y eliminación de la cuenta.
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Aviso, Boton, CampoTexto, IndicadorFuerza, Pantalla, Seccion, Tarjeta, confirmar } from '../components/ui';
import { useSesion } from '../context/SessionContext';
import { LIMITES, fuerzaPassword, sinErrores, validarCambioPassword } from '../domain/validaciones';
import { colores, espacio, tipo } from '../theme/colores';

export default function PantallaCuenta() {
  const { usuario, cambiarPassword, eliminarCuenta } = useSesion();
  const [form, setForm] = useState({ actual: '', nueva: '', confirmacion: '' });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [passwordBaja, setPasswordBaja] = useState('');
  const [errorBaja, setErrorBaja] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const ocupado = useRef(false);
  const refNueva = useRef(null);
  const refConfirmacion = useRef(null);

  const cambiar = (campo) => (valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setMensaje(null);
    setErrorGeneral(null);
  };

  async function guardar() {
    if (ocupado.current) return;
    const encontrados = validarCambioPassword(form);
    setErrores(encontrados);
    if (!sinErrores(encontrados)) return;
    ocupado.current = true;
    setGuardando(true);
    try {
      await cambiarPassword({ actual: form.actual, nueva: form.nueva });
      setForm({ actual: '', nueva: '', confirmacion: '' });
      setMensaje('Tu contraseña se actualizó correctamente.');
    } catch (e) {
      setErrorGeneral(e?.message ?? 'No se pudo cambiar la contraseña.');
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  }

  function confirmarBaja() {
    if (!passwordBaja) {
      setErrorBaja('Escribe tu contraseña para confirmar.');
      return;
    }
    confirmar({
      titulo: 'Eliminar cuenta',
      mensaje: 'Se borrarán tu cuenta, tu perfil, tus rutinas, tu progreso y tu conversación con el asesor. Esta acción no se puede deshacer.',
      aceptar: 'Eliminar definitivamente',
      destructivo: true,
      alAceptar: eliminar,
    });
  }

  async function eliminar() {
    if (ocupado.current) return;
    ocupado.current = true;
    setEliminando(true);
    try {
      await eliminarCuenta(passwordBaja);
      router.replace('/login');
    } catch (e) {
      setErrorBaja(e?.message ?? 'No se pudo eliminar la cuenta.');
    } finally {
      ocupado.current = false;
      setEliminando(false);
    }
  }

  return (
    <Pantalla volver titulo="Cuenta y seguridad">
      <Tarjeta>
        <Text style={tipo.etiqueta}>Cuenta</Text>
        <Text style={[tipo.subtitulo, { marginTop: 4 }]}>{usuario?.nombre}</Text>
        <Text style={tipo.suave}>{usuario?.correo}</Text>
        <View style={estilos.rol}>
          <Text style={estilos.rolTexto}>Rol: {usuario?.rol ?? 'cliente'}</Text>
        </View>
      </Tarjeta>

      <Seccion titulo="Cambiar contraseña" />
      <Tarjeta>
        <Aviso tipo="exito" mensaje={mensaje} />
        <Aviso tipo="error" mensaje={errorGeneral} />
        <CampoTexto
          etiqueta="Contraseña actual"
          contrasena
          maxLength={LIMITES.password}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => refNueva.current?.focus()}
          value={form.actual}
          onChangeText={cambiar('actual')}
          error={errores.actual}
        />
        <CampoTexto
          refInput={refNueva}
          etiqueta="Nueva contraseña"
          placeholder="Mínimo 8 caracteres, letras y números"
          contrasena
          maxLength={LIMITES.password}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => refConfirmacion.current?.focus()}
          value={form.nueva}
          onChangeText={cambiar('nueva')}
          error={errores.nueva}
        />
        <IndicadorFuerza nivel={fuerzaPassword(form.nueva)} visible={form.nueva.length > 0 && !errores.nueva} />
        <CampoTexto
          refInput={refConfirmacion}
          etiqueta="Confirmar nueva contraseña"
          contrasena
          maxLength={LIMITES.password}
          returnKeyType="done"
          onSubmitEditing={guardar}
          value={form.confirmacion}
          onChangeText={cambiar('confirmacion')}
          error={errores.confirmacion}
        />
        <Boton titulo="Actualizar contraseña" icono="key-outline" onPress={guardar} cargando={guardando} />
      </Tarjeta>

      <Seccion titulo="Eliminar cuenta" />
      <Tarjeta>
        <Text style={[tipo.suave, { marginBottom: espacio.md }]}>
          Borra tu cuenta y todos tus datos de este dispositivo. Para confirmar, escribe tu contraseña.
        </Text>
        <CampoTexto
          etiqueta="Contraseña"
          contrasena
          maxLength={LIMITES.password}
          value={passwordBaja}
          onChangeText={(v) => {
            setPasswordBaja(v);
            setErrorBaja(null);
          }}
          error={errorBaja}
        />
        <Boton titulo="Eliminar mi cuenta" icono="trash-outline" variante="peligro" onPress={confirmarBaja} cargando={eliminando} />
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  rol: { alignSelf: 'flex-start', backgroundColor: colores.primarioSuave, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginTop: 10 },
  rolTexto: { color: colores.primarioOscuro, fontWeight: '700', fontSize: 13 },
});
