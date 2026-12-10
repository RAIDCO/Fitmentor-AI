// Vista: registro de cuenta nueva (HU01).
import { useRef } from 'react';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AvisoError, Boton, CampoTexto, IndicadorFuerza, Pantalla } from '../components/ui';
import { useRegistroViewModel } from '../viewmodels/useRegistroViewModel';
import { LIMITES } from '../domain/validaciones';
import { colores, espacio, tipo } from '../theme/colores';

export default function PantallaRegistro() {
  const { form, errores, errorGeneral, enviando, fuerza, cambiar, enviar } = useRegistroViewModel();
  const refCorreo = useRef(null);
  const refPassword = useRef(null);
  const refConfirmacion = useRef(null);

  return (
    <Pantalla volver titulo="Crear cuenta" subtitulo="Crea tu cuenta de cliente para recibir rutinas y asesoría personalizada.">
      <AvisoError mensaje={errorGeneral} />
      <CampoTexto
        etiqueta="Nombre completo"
        placeholder="Ej. Ana López"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={LIMITES.nombre}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refCorreo.current?.focus()}
        value={form.nombre}
        onChangeText={cambiar('nombre')}
        error={errores.nombre}
      />
      <CampoTexto
        refInput={refCorreo}
        etiqueta="Correo electrónico"
        placeholder="tucorreo@ejemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        maxLength={LIMITES.correo}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refPassword.current?.focus()}
        value={form.correo}
        onChangeText={cambiar('correo')}
        error={errores.correo}
      />
      <CampoTexto
        refInput={refPassword}
        etiqueta="Contraseña"
        placeholder="Mínimo 8 caracteres, letras y números"
        contrasena
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={LIMITES.password}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refConfirmacion.current?.focus()}
        value={form.password}
        onChangeText={cambiar('password')}
        error={errores.password}
      />
      <IndicadorFuerza nivel={fuerza} visible={form.password.length > 0 && !errores.password} />
      <CampoTexto
        refInput={refConfirmacion}
        etiqueta="Confirmar contraseña"
        placeholder="Repite tu contraseña"
        contrasena
        autoComplete="new-password"
        maxLength={LIMITES.password}
        returnKeyType="done"
        onSubmitEditing={enviar}
        value={form.confirmacion}
        onChangeText={cambiar('confirmacion')}
        error={errores.confirmacion}
      />
      <Text style={estilos.nota}>Tu contraseña se guarda cifrada (SHA-256 con sal única) y nunca en texto plano.</Text>
      <Boton titulo="Crear cuenta" onPress={enviar} cargando={enviando} />
      <View style={estilos.pie}>
        <Text style={tipo.suave}>¿Ya tienes cuenta? </Text>
        <Link href="/login" replace style={estilos.enlace}>
          Inicia sesión
        </Link>
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  nota: { fontSize: 12, color: colores.textoSuave, marginBottom: espacio.sm },
  pie: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: espacio.lg },
  enlace: { color: colores.primario, fontWeight: '800', fontSize: 15, padding: 4 },
});
