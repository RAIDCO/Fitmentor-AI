// Vista: inicio de sesión (HU01). Solo dibuja y delega la lógica al ViewModel.
import { useRef } from 'react';
import { Link } from 'expo-router';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvisoError, Boton, CampoTexto, Logo } from '../components/ui';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';
import { LIMITES } from '../domain/validaciones';
import { colores, espacio, radio, sombra, tipo } from '../theme/colores';

export default function PantallaLogin() {
  const { form, errores, errorGeneral, enviando, cambiar, enviar } = useLoginViewModel();
  const refPassword = useRef(null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colores.fondo }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={estilos.franja} />
          <Logo grande />
          <View style={estilos.tarjeta}>
            <Text style={[tipo.titulo, { textAlign: 'center' }]}>Bienvenido de nuevo</Text>
            <Text style={[tipo.suave, { textAlign: 'center', marginTop: 4, marginBottom: espacio.lg }]}>
              Inicia sesión para continuar con tu entrenamiento.
            </Text>

            <AvisoError mensaje={errorGeneral} />
            <CampoTexto
              etiqueta="Correo electrónico"
              placeholder="tucorreo@ejemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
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
              placeholder="••••••••"
              contrasena
              autoComplete="password"
              textContentType="password"
              maxLength={LIMITES.password}
              returnKeyType="go"
              value={form.password}
              onChangeText={cambiar('password')}
              error={errores.password}
              onSubmitEditing={enviar}
            />
            <Boton titulo="Iniciar sesión" onPress={enviar} cargando={enviando} />
          </View>

          <View style={estilos.pie}>
            <Text style={tipo.suave}>¿No tienes cuenta? </Text>
            <Link href="/registro" style={estilos.enlace} accessibilityRole="link">
              Regístrate
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, justifyContent: 'center', padding: espacio.lg },
  franja: {
    position: 'absolute',
    top: -220,
    left: -60,
    right: -60,
    height: 400,
    borderBottomLeftRadius: 260,
    borderBottomRightRadius: 260,
    backgroundColor: colores.primarioSuave,
  },
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio.lg, padding: espacio.lg - 4, ...sombra },
  pie: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: espacio.lg },
  enlace: { color: colores.primario, fontWeight: '800', fontSize: 15, padding: 4 },
});
