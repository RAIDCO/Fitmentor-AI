// Navegación principal por pestañas con barra inferior propia.
import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono } from '../../components/ui';
import { colores } from '../../theme/colores';

const PESTANAS = {
  inicio: { titulo: 'Inicio', icono: 'home' },
  rutina: { titulo: 'Rutina', icono: 'barbell' },
  asesor: { titulo: 'Asesor', icono: 'chatbubble-ellipses' },
  progreso: { titulo: 'Progreso', icono: 'stats-chart' },
  mas: { titulo: 'Más', icono: 'grid' },
};

// Esta versión de expo-router entrega `emitter` y `navigateToTab` (antes: `navigation`).
function BarraPestanas({ state, emitter, navigateToTab, navigation, insets: insetsBarra }) {
  const insetsArea = useSafeAreaInsets();
  const insets = insetsBarra ?? insetsArea;
  const [teclado, setTeclado] = useState(false);

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setTeclado(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setTeclado(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  if (teclado) return null;

  return (
    <View style={[estilos.barra, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((ruta, i) => {
        const config = PESTANAS[ruta.name];
        if (!config) return null;
        const activa = state.index === i;
        return (
          <Pressable
            key={ruta.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            accessibilityLabel={config.titulo}
            onPress={() => {
              const emisor = emitter ?? navigation;
              const evento = emisor?.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
              if (activa || evento?.defaultPrevented) return;
              if (navigateToTab) navigateToTab(ruta.key);
              else navigation?.navigate(ruta.name);
            }}
            style={estilos.boton}
          >
            <View style={[estilos.pildora, activa && estilos.pildoraActiva]}>
              <Icono
                nombre={activa ? config.icono : `${config.icono}-outline`}
                tam={21}
                color={activa ? colores.blanco : colores.textoSuave}
              />
            </View>
            <Text style={[estilos.etiqueta, activa && { color: colores.primario, fontWeight: '800' }]}>{config.titulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function LayoutPestanas() {
  return (
    <Tabs
      tabBar={(props) => <BarraPestanas {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.fondo } }}
    >
      <Tabs.Screen name="inicio" />
      <Tabs.Screen name="rutina" />
      <Tabs.Screen name="asesor" />
      <Tabs.Screen name="progreso" />
      <Tabs.Screen name="mas" />
    </Tabs>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    backgroundColor: colores.tarjeta,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    paddingTop: 8,
    shadowColor: colores.sombra,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  boton: { flex: 1, alignItems: 'center', minHeight: 48 },
  pildora: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pildoraActiva: { backgroundColor: colores.primario },
  etiqueta: { fontSize: 11, fontWeight: '600', color: colores.textoSuave, marginTop: 4 },
});
