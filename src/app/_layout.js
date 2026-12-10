// Layout raíz: proveedor de sesión, guardia de rutas protegidas y navegación en pila
// (las pestañas viven en (tabs)).
import { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Boton, Icono } from '../components/ui';
import { SessionProvider, useSesion } from '../context/SessionContext';
import { colores, espacio, tipo } from '../theme/colores';

// Rutas a las que se puede entrar sin sesión.
const PUBLICAS = new Set([undefined, 'index', 'login', 'registro']);

// Si la sesión termina (cerrar sesión, cuenta eliminada), ninguna pantalla protegida
// queda accesible: se regresa al inicio de sesión aunque se use "atrás".
function GuardiaSesion() {
  const { sesion, cargando } = useSesion();
  const segmentos = useSegments();
  const raiz = segmentos[0];
  useEffect(() => {
    if (cargando) return;
    if (!sesion && !PUBLICAS.has(raiz)) router.replace('/login');
  }, [sesion, cargando, raiz]);
  return null;
}

// Distintivo del ambiente en las versiones web de desarrollo, pruebas y preproducción.
// El APK no define EXPO_PUBLIC_AMBIENTE, así que ahí no se muestra.
const AMBIENTE = process.env.EXPO_PUBLIC_AMBIENTE;
const ETIQUETA_AMBIENTE = { desarrollo: 'DESARROLLO', pruebas: 'PRUEBAS', preproduccion: 'PREPRODUCCIÓN' }[AMBIENTE];

function DistintivoAmbiente() {
  if (!ETIQUETA_AMBIENTE) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityLabel={`Ambiente de ${AMBIENTE}`}
      style={{
        position: 'absolute',
        bottom: 84,
        right: 10,
        backgroundColor: AMBIENTE === 'preproduccion' ? '#D97706' : colores.primario,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 3,
        opacity: 0.85,
      }}
    >
      <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>{ETIQUETA_AMBIENTE}</Text>
    </View>
  );
}

// Pantalla de error amigable: evita que un fallo inesperado cierre la app.
export function ErrorBoundary({ retry }) {
  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo, alignItems: 'center', justifyContent: 'center', padding: espacio.lg }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 24,
          backgroundColor: colores.errorSuave,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: espacio.md,
        }}
      >
        <Icono nombre="alert-circle" tam={38} color={colores.error} />
      </View>
      <Text style={[tipo.titulo, { textAlign: 'center' }]}>Algo salió mal</Text>
      <Text style={[tipo.suave, { textAlign: 'center', marginTop: 6, marginBottom: espacio.lg }]}>
        Ocurrió un error inesperado. Tus datos están guardados; intenta de nuevo.
      </Text>
      <Boton titulo="Reintentar" icono="refresh" onPress={retry} style={{ alignSelf: 'stretch' }} />
      <Boton titulo="Ir al inicio" variante="secundario" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

export default function LayoutRaiz() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <GuardiaSesion />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colores.fondo },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
          <Stack.Screen name="registro" />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="perfil" />
          <Stack.Screen name="membresia" />
          <Stack.Screen name="calorias" />
          <Stack.Screen name="composicion" />
          <Stack.Screen name="fuerza" />
          <Stack.Screen name="intervalos" />
          <Stack.Screen name="logros" />
          <Stack.Screen name="cuenta" />
          <Stack.Screen name="entrenar" options={{ gestureEnabled: false }} />
        </Stack>
        <DistintivoAmbiente />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
