// Pantalla de carga: continúa la pantalla de arranque nativa (fondo verde y logo "FM"),
// anima la marca mientras se restaura la sesión y después decide a dónde ir:
// sin sesión → Inicio de sesión; sin perfil → Perfil; con perfil → Inicio.
import { useEffect, useRef, useState } from 'react';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LogoMarca } from '../components/ui';
import { useSesion } from '../context/SessionContext';
import { colores } from '../theme/colores';

const DURACION_MINIMA_MS = 1600;

export default function Arranque() {
  const { cargando, sesion, perfil } = useSesion();
  const [listo, setListo] = useState(false);
  const escala = useRef(new Animated.Value(0.86)).current;
  const aparicion = useRef(new Animated.Value(0)).current;
  const avance = useRef(new Animated.Value(0)).current;
  const pulso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(escala, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
      Animated.timing(aparicion, { toValue: 1, duration: 520, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(avance, { toValue: 1, duration: DURACION_MINIMA_MS - 150, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
    const bucle = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulso, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    bucle.start();
    const t = setTimeout(() => setListo(true), DURACION_MINIMA_MS);
    return () => {
      clearTimeout(t);
      bucle.stop();
    };
  }, [escala, aparicion, avance, pulso]);

  if (listo && !cargando) {
    if (!sesion) return <Redirect href="/login" />;
    if (!perfil) return <Redirect href="/perfil" />;
    return <Redirect href="/inicio" />;
  }

  const anillo = {
    opacity: pulso.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
    transform: [{ scale: pulso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
  };
  const desplazamiento = aparicion.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <View style={estilos.contenedor} accessible accessibilityLabel="Cargando FitMentor IA">
      <StatusBar style="light" />
      <View style={estilos.decoracion1} />
      <View style={estilos.decoracion2} />
      <View style={estilos.centro}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[estilos.anillo, anillo]} />
          <Animated.View style={{ transform: [{ scale: escala }] }}>
            <LogoMarca tam={121} invertido />
          </Animated.View>
        </View>
        <Animated.View style={{ opacity: aparicion, transform: [{ translateY: desplazamiento }], alignItems: 'center' }}>
          <Text style={estilos.nombre}>
            FitMentor <Text style={{ color: colores.acento }}>IA</Text>
          </Text>
          <Text style={estilos.lema}>Tu asesor de entrenamiento personal</Text>
        </Animated.View>
      </View>
      <View style={estilos.pie}>
        <View style={estilos.barra}>
          <Animated.View
            style={[estilos.barraRelleno, { width: avance.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
          />
        </View>
        <Text style={estilos.cargando}>{cargando ? 'Preparando tu espacio...' : 'Todo listo'}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.primario, overflow: 'hidden' },
  decoracion1: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: colores.primarioOscuro,
    opacity: 0.45,
    top: -170,
    right: -150,
  },
  decoracion2: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#12957B',
    opacity: 0.5,
    bottom: -120,
    left: -130,
  },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  anillo: { position: 'absolute', width: 121, height: 121, borderRadius: 34, borderWidth: 3, borderColor: colores.blanco },
  nombre: { color: colores.blanco, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 28 },
  lema: { color: colores.primarioClaro, fontSize: 15, marginTop: 6, fontWeight: '500' },
  pie: { alignItems: 'center', paddingBottom: 64 },
  barra: { width: 160, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  barraRelleno: { height: '100%', borderRadius: 2, backgroundColor: colores.blanco },
  cargando: { color: colores.primarioClaro, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
