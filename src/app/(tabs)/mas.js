// Vista: herramientas, cuenta y membresía.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Boton, Icono, Insignia, Pantalla, Seccion, Tarjeta } from '../../components/ui';
import { useSesion } from '../../context/SessionContext';
import { NIVELES, OBJETIVOS, etiquetaDe } from '../../domain/constantes';
import { colores, espacio, radio, sombra, tipo } from '../../theme/colores';

const HERRAMIENTAS = [
  { titulo: 'Calorías y macros', detalle: 'Cuánto comer para tu meta', icono: 'flame', ruta: '/calorias', color: colores.calorias, fondo: colores.caloriasSuave },
  { titulo: 'Composición corporal', detalle: 'IMC y cintura-estatura', icono: 'body', ruta: '/composicion', color: colores.agua, fondo: colores.aguaSuave },
  { titulo: 'Calculadora 1RM', detalle: 'Tu fuerza máxima y cargas', icono: 'speedometer', ruta: '/fuerza', color: colores.morado, fondo: colores.moradoSuave },
  { titulo: 'Intervalos HIIT', detalle: 'Tabata, EMOM y más', icono: 'timer', ruta: '/intervalos', color: colores.primario, fondo: colores.primarioSuave },
];

const CUENTA = [
  { titulo: 'Logros', icono: 'trophy-outline', ruta: '/logros' },
  { titulo: 'Mi membresía', icono: 'card-outline', ruta: '/membresia' },
  { titulo: 'Editar perfil y objetivo', icono: 'person-outline', ruta: '/perfil' },
  { titulo: 'Cuenta y seguridad', icono: 'shield-checkmark-outline', ruta: '/cuenta' },
];

export default function PantallaMas() {
  const { usuario, perfil, cerrarSesion } = useSesion();
  if (!usuario) return null;

  async function salir() {
    await cerrarSesion();
    router.replace('/login');
  }

  return (
    <Pantalla titulo="Más">
      <Tarjeta style={estilos.perfil} onPress={() => router.push('/perfil')}>
        <View style={estilos.avatar}>
          <Text style={estilos.avatarTexto}>{usuario.nombre.trim()[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={tipo.subtitulo}>{usuario.nombre}</Text>
          <Text style={[tipo.suave, { fontSize: 13 }]}>{usuario.correo}</Text>
          {perfil ? (
            <Text style={[tipo.suave, { fontSize: 13, color: colores.primario, marginTop: 2 }]}>
              {etiquetaDe(OBJETIVOS, perfil.objetivo)} · {etiquetaDe(NIVELES, perfil.nivel)}
            </Text>
          ) : null}
        </View>
        <Icono nombre="chevron-forward" tam={20} color={colores.textoSuave} />
      </Tarjeta>

      <Seccion titulo="Herramientas" />
      <View style={estilos.grid}>
        {HERRAMIENTAS.map((h) => (
          <Pressable key={h.ruta} onPress={() => router.push(h.ruta)} style={({ pressed }) => [estilos.herramienta, pressed && { opacity: 0.8 }]}>
            <Insignia icono={h.icono} color={h.color} fondo={h.fondo} tam={44} />
            <Text style={[tipo.cuerpo, { fontWeight: '800', marginTop: 12 }]}>{h.titulo}</Text>
            <Text style={[tipo.suave, { fontSize: 12, marginTop: 2 }]}>{h.detalle}</Text>
          </Pressable>
        ))}
      </View>

      <Seccion titulo="Cuenta" />
      <Tarjeta style={{ paddingVertical: 4 }}>
        {CUENTA.map((c, i) => (
          <Pressable key={c.ruta} onPress={() => router.push(c.ruta)} style={[estilos.opcion, i > 0 && estilos.separador]}>
            <Icono nombre={c.icono} tam={20} color={colores.textoSuave} />
            <Text style={[tipo.cuerpo, { flex: 1, marginLeft: 14, fontWeight: '600' }]}>{c.titulo}</Text>
            <Icono nombre="chevron-forward" tam={18} color={colores.textoTenue} />
          </Pressable>
        ))}
      </Tarjeta>

      <Boton titulo="Cerrar sesión" icono="log-out-outline" variante="peligro" onPress={salir} style={{ marginTop: espacio.md }} />
      <Text style={estilos.version}>FitMentor IA · versión 1.2.0 · Datos guardados en este dispositivo</Text>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  perfil: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { fontSize: 24, fontWeight: '900', color: colores.sobrePrimario },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  herramienta: { width: '48.5%', backgroundColor: colores.tarjeta, borderRadius: radio.lg - 6, padding: espacio.md, marginBottom: 10, ...sombra },
  opcion: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  separador: { borderTopWidth: 1, borderTopColor: colores.borde },
  version: { textAlign: 'center', color: colores.textoTenue, fontSize: 12, marginTop: espacio.lg },
});
