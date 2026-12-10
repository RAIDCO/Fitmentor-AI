// Vista: pantalla principal. Muestra el resumen del perfil (HU02), la sesión de hoy,
// la semana, la racha, la hidratación, las calorías y los accesos a cada módulo.
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarraProgreso, Boton, Icono, Insignia, Seccion, Stat, Tarjeta } from '../../components/ui';
import { useSesion } from '../../context/SessionContext';
import { useInicioViewModel } from '../../viewmodels/useInicioViewModel';
import { DIAS, NIVELES, OBJETIVOS, etiquetaDe } from '../../domain/constantes';
import { diaIdDeFecha } from '../../domain/rutinas';
import { colores, espacio, radio, sombra, tipo } from '../../theme/colores';

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function fechaCorta(fecha) {
  const nombre = DIAS.find((d) => d.id === diaIdDeFecha(fecha))?.nombre ?? '';
  return `${nombre} ${Number(fecha.slice(8))} ${MESES[Number(fecha.slice(5, 7)) - 1]}`.toUpperCase();
}

function iniciales(nombre = '') {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function Dato({ etiqueta, valor, ancho = 1 }) {
  return (
    <View style={{ flex: ancho }}>
      <Text style={estilos.resumenEtiqueta}>{etiqueta}</Text>
      <Text style={estilos.resumenValor} numberOfLines={1}>{valor}</Text>
    </View>
  );
}

// Resumen del perfil documentado en HU02 (criterios 5 y 6).
function ResumenPerfil({ perfil }) {
  const dias = DIAS.filter((d) => perfil.dias.includes(d.id)).map((d) => d.etiqueta).join(' · ');
  return (
    <View style={estilos.resumen}>
      <View style={estilos.resumenBrillo} />
      <Text style={estilos.resumenTitulo}>TU OBJETIVO</Text>
      <Text style={estilos.resumenObjetivo}>{etiquetaDe(OBJETIVOS, perfil.objetivo)}</Text>
      <View style={estilos.resumenDatos}>
        <Dato etiqueta="Nivel" valor={etiquetaDe(NIVELES, perfil.nivel)} ancho={1.5} />
        <Dato etiqueta="Días/sem." valor={String(perfil.dias.length)} />
        <Dato etiqueta="Peso" valor={`${perfil.peso} kg`} />
      </View>
      <Text style={estilos.resumenDias}>Entrenas: {dias}</Text>
      {perfil.limitaciones ? (
        <View style={estilos.resumenLimitacion}>
          <Icono nombre="medkit-outline" tam={14} color="#FFE7B3" style={{ marginRight: 6, marginTop: 1 }} />
          <Text style={estilos.resumenLimitacionTexto}>Limitación registrada: {perfil.limitaciones}</Text>
        </View>
      ) : null}
      <Boton titulo="Editar mi perfil" icono="create-outline" variante="claro" compacto onPress={() => router.push('/perfil')} style={{ marginTop: espacio.md }} />
    </View>
  );
}

function TarjetaHoy({ vm }) {
  if (!vm.hayRutina) {
    return (
      <Tarjeta onPress={() => router.push('/rutina')} accessibilityLabel="Ver mi rutina">
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Insignia icono="sparkles" tam={46} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={tipo.subtitulo}>Tu rutina te espera</Text>
            <Text style={tipo.suave}>Generada para tu objetivo, nivel y días disponibles.</Text>
          </View>
          <Icono nombre="chevron-forward" tam={20} color={colores.textoSuave} />
        </View>
      </Tarjeta>
    );
  }
  if (vm.sesionHoy) {
    const s = vm.sesionHoy;
    return (
      <Tarjeta style={{ borderWidth: 1.5, borderColor: vm.entrenadoHoy ? colores.primarioClaro : colores.primario }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[tipo.etiqueta, { color: colores.primario }]}>{vm.entrenadoHoy ? 'Completado hoy' : 'Entrenamiento de hoy'}</Text>
          {vm.entrenadoHoy ? <Icono nombre="checkmark-circle" tam={22} color={colores.primario} /> : null}
        </View>
        <Text style={[tipo.titulo, { marginTop: 6 }]}>{s.enfoque}</Text>
        <View style={estilos.hoyDatos}>
          <Text style={estilos.hoyDato}>
            <Icono nombre="barbell-outline" tam={14} color={colores.textoSuave} /> {s.ejercicios.length} ejercicios
          </Text>
          <Text style={estilos.hoyDato}>
            <Icono nombre="layers-outline" tam={14} color={colores.textoSuave} /> {vm.resumenHoy.series} series
          </Text>
          <Text style={estilos.hoyDato}>
            <Icono nombre="time-outline" tam={14} color={colores.textoSuave} /> ~{vm.resumenHoy.minutos} min
          </Text>
        </View>
        <Boton
          titulo={vm.entrenadoHoy ? 'Entrenar de nuevo' : 'Empezar entrenamiento'}
          icono="play"
          variante={vm.entrenadoHoy ? 'secundario' : 'primario'}
          onPress={() => router.push({ pathname: '/entrenar', params: { sesion: s.id } })}
          style={{ marginTop: espacio.md }}
        />
      </Tarjeta>
    );
  }
  return (
    <Tarjeta>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Insignia icono="bed" color={colores.morado} fondo={colores.moradoSuave} tam={46} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={tipo.subtitulo}>Hoy es día de descanso</Text>
          <Text style={tipo.suave}>Recuperarte también es entrenar.</Text>
        </View>
      </View>
      {vm.proxima ? (
        <Pressable style={estilos.proxima} onPress={() => router.push('/rutina')} accessibilityRole="button">
          <Text style={tipo.etiqueta}>Próxima sesión</Text>
          <Text style={[tipo.cuerpo, { fontWeight: '700', marginTop: 2 }]}>
            {vm.proxima.nombreDia} · {vm.proxima.enfoque}
          </Text>
        </Pressable>
      ) : null}
    </Tarjeta>
  );
}

function Semana({ semana }) {
  return (
    <View style={estilos.semana}>
      {semana.map((d) => (
        <View key={d.fecha} style={estilos.semanaDia} accessible accessibilityLabel={`${d.etiqueta} ${d.numero}${d.entrenado ? ', entrenado' : d.planeado ? ', planeado' : ''}`}>
          <Text style={[estilos.semanaLetra, d.esHoy && { color: colores.primario }]}>{d.etiqueta}</Text>
          <View
            style={[
              estilos.semanaCirculo,
              d.planeado && { borderColor: colores.primarioClaro },
              d.esHoy && { borderColor: colores.primario },
              d.entrenado && { backgroundColor: colores.primario, borderColor: colores.primario },
            ]}
          >
            {d.entrenado ? (
              <Icono nombre="checkmark" tam={16} color={colores.blanco} />
            ) : (
              <Text style={[estilos.semanaNumero, d.esHoy && { color: colores.primario }]}>{d.numero}</Text>
            )}
          </View>
          <View style={[estilos.semanaPunto, d.planeado && !d.entrenado && { backgroundColor: colores.primarioClaro }]} />
        </View>
      ))}
    </View>
  );
}

function Agua({ vasos, meta, cambiar }) {
  const cumplida = vasos >= meta;
  return (
    <Tarjeta>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Insignia icono="water" color={colores.agua} fondo={colores.aguaSuave} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={tipo.etiqueta}>Hidratación</Text>
          <Text style={[tipo.subtitulo, { marginTop: 2 }]}>
            {vasos} <Text style={tipo.suave}>/ {meta} vasos · {(vasos * 0.25).toFixed(2).replace(/\.?0+$/, '')} L</Text>
          </Text>
        </View>
        <Pressable onPress={() => cambiar(-1)} disabled={vasos === 0} style={[estilos.aguaBoton, vasos === 0 && { opacity: 0.4 }]} hitSlop={6} accessibilityRole="button" accessibilityLabel="Quitar un vaso">
          <Icono nombre="remove" tam={20} color={colores.agua} />
        </Pressable>
        <Pressable onPress={() => cambiar(1)} style={[estilos.aguaBoton, { backgroundColor: colores.agua }]} hitSlop={6} accessibilityRole="button" accessibilityLabel="Agregar un vaso">
          <Icono nombre="add" tam={22} color={colores.blanco} />
        </Pressable>
      </View>
      <View style={estilos.vasos}>
        {Array.from({ length: meta }, (_, i) => (
          <View key={i} style={[estilos.vaso, i < vasos && { backgroundColor: colores.agua }]} />
        ))}
      </View>
      {cumplida ? <Text style={estilos.aguaMeta}>¡Meta de agua cumplida! 💧</Text> : null}
    </Tarjeta>
  );
}

function Macro({ color, etiqueta, gramos }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={[estilos.macroPunto, { backgroundColor: color }]} />
      <Text style={[tipo.suave, { fontSize: 13 }]}>
        {etiqueta} <Text style={{ color: colores.texto, fontWeight: '800' }}>{gramos} g</Text>
      </Text>
    </View>
  );
}

function Nutricion({ nutricion }) {
  if (!nutricion) {
    return (
      <Tarjeta onPress={() => router.push('/calorias')} accessibilityLabel="Calcular mis calorías">
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Insignia icono="flame" color={colores.calorias} fondo={colores.caloriasSuave} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={tipo.subtitulo}>Calcula tus calorías</Text>
            <Text style={tipo.suave}>Descubre cuánto comer según tu objetivo.</Text>
          </View>
          <Icono nombre="chevron-forward" tam={20} color={colores.textoSuave} />
        </View>
      </Tarjeta>
    );
  }
  const { macros } = nutricion;
  const kcal = { proteina: macros.proteina * 4, carbohidratos: macros.carbohidratos * 4, grasa: macros.grasa * 9 };
  const total = kcal.proteina + kcal.carbohidratos + kcal.grasa || 1;
  return (
    <Tarjeta onPress={() => router.push('/calorias')} accessibilityLabel="Mi plan de calorías">
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={tipo.etiqueta}>Meta diaria</Text>
          <Text style={[tipo.numero, { color: colores.calorias, marginTop: 4 }]}>
            {nutricion.meta.toLocaleString('es-MX')} <Text style={{ fontSize: 14, color: colores.textoSuave }}>kcal</Text>
          </Text>
        </View>
        <Text style={[tipo.suave, { fontSize: 13 }]}>{nutricion.estrategia}</Text>
      </View>
      <View style={estilos.macroBarra}>
        <View style={{ flex: kcal.proteina / total, backgroundColor: colores.primario }} />
        <View style={{ flex: kcal.carbohidratos / total, backgroundColor: colores.agua }} />
        <View style={{ flex: kcal.grasa / total, backgroundColor: colores.acento }} />
      </View>
      <View style={estilos.macros}>
        <Macro color={colores.primario} etiqueta="Proteína" gramos={macros.proteina} />
        <Macro color={colores.agua} etiqueta="Carbos" gramos={macros.carbohidratos} />
        <Macro color={colores.acento} etiqueta="Grasa" gramos={macros.grasa} />
      </View>
    </Tarjeta>
  );
}

const MODULOS = [
  { titulo: 'Asesor virtual', detalle: 'Resuelve tus dudas', icono: 'chatbubble-ellipses', ruta: '/asesor', color: colores.primario, fondo: colores.primarioSuave },
  { titulo: 'Mi rutina', detalle: 'Tu plan semanal', icono: 'barbell', ruta: '/rutina', color: colores.morado, fondo: colores.moradoSuave },
  { titulo: 'Progreso', detalle: 'Entrenos y medidas', icono: 'stats-chart', ruta: '/progreso', color: colores.agua, fondo: colores.aguaSuave },
  { titulo: 'Mi membresía', detalle: 'Plan y horario', icono: 'card', ruta: '/membresia', color: colores.aviso, fondo: colores.acentoSuave },
];

export default function PantallaInicio() {
  const vm = useInicioViewModel();
  const { cerrarSesion } = useSesion();
  if (!vm.usuario || !vm.perfil) return null;

  async function salir() {
    await cerrarSesion();
    router.replace('/login');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colores.fondo }} edges={['top']}>
      <ScrollView
        contentContainerStyle={estilos.contenedor}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={vm.actualizando} onRefresh={vm.recargar} colors={[colores.primario]} tintColor={colores.primario} />}
      >
        <View style={estilos.cabecera}>
          <View style={{ flex: 1 }}>
            <Text style={[tipo.etiqueta, { color: colores.primario }]}>{fechaCorta(vm.hoy)}</Text>
            <Text style={tipo.display} numberOfLines={1}>Hola, {vm.usuario.nombre.trim().split(/\s+/)[0]}</Text>
            <Text style={tipo.suave}>Este es tu plan de entrenamiento personalizado.</Text>
          </View>
          <Pressable onPress={() => router.push('/mas')} style={estilos.avatar} accessibilityRole="button" accessibilityLabel="Mi cuenta">
            <Text style={estilos.avatarTexto}>{iniciales(vm.usuario.nombre)}</Text>
          </Pressable>
        </View>

        <ResumenPerfil perfil={vm.perfil} />
        <TarjetaHoy vm={vm} />

        <Tarjeta>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={tipo.subtitulo}>Tu semana</Text>
            <Text style={tipo.suave}>
              <Text style={{ color: colores.primario, fontWeight: '800' }}>{vm.entrenadosSemana}</Text> / {vm.diasMeta} días
            </Text>
          </View>
          <Semana semana={vm.semana} />
          <BarraProgreso valor={vm.diasMeta ? vm.entrenadosSemana / vm.diasMeta : 0} style={{ marginTop: 14 }} alto={6} />
        </Tarjeta>

        <View style={estilos.stats}>
          <Stat etiqueta="Racha" valor={vm.racha} unidad={vm.racha === 1 ? 'semana' : 'semanas'} icono="flame" color={colores.calorias} />
          <Stat
            etiqueta="Peso actual"
            valor={vm.resumen.pesoActual ?? vm.perfil.peso}
            unidad="kg"
            icono="body"
            detalle={vm.resumen.cambioPeso != null ? `${vm.resumen.cambioPeso > 0 ? '+' : ''}${vm.resumen.cambioPeso} kg en total` : 'Registra tus medidas'}
          />
        </View>

        <Agua vasos={vm.vasos} meta={vm.metaVasos} cambiar={vm.cambiarVasos} />
        <Nutricion nutricion={vm.nutricion} />

        <Seccion titulo="Tus módulos" accion="Herramientas" onAccion={() => router.push('/mas')} />
        <View style={estilos.modulos}>
          {MODULOS.map((m) => (
            <Pressable
              key={m.titulo}
              onPress={() => router.push(m.ruta)}
              style={({ pressed }) => [estilos.modulo, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
              accessibilityRole="button"
              accessibilityLabel={m.titulo}
            >
              <Insignia icono={m.icono} color={m.color} fondo={m.fondo} tam={42} />
              <Text style={estilos.moduloTitulo}>{m.titulo}</Text>
              <Text style={estilos.moduloDetalle}>{m.detalle}</Text>
            </Pressable>
          ))}
        </View>

        <Boton titulo="Cerrar sesión" icono="log-out-outline" variante="secundario" onPress={salir} />
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { paddingHorizontal: espacio.md + 4, paddingBottom: espacio.xl },
  cabecera: { flexDirection: 'row', alignItems: 'center', paddingTop: espacio.sm, marginBottom: espacio.md + 4 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colores.primarioSuave,
    borderWidth: 1.5,
    borderColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: espacio.sm,
  },
  avatarTexto: { color: colores.primario, fontWeight: '900', fontSize: 16 },
  resumen: {
    backgroundColor: colores.primario,
    borderRadius: radio.lg - 2,
    padding: espacio.lg - 4,
    marginBottom: espacio.md - 4,
    overflow: 'hidden',
    ...sombra,
  },
  resumenBrillo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colores.primarioOscuro,
    opacity: 0.55,
    top: -90,
    right: -70,
  },
  resumenTitulo: { color: colores.primarioClaro, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  resumenObjetivo: { color: colores.blanco, fontSize: 26, fontWeight: '800', marginTop: 4, marginBottom: espacio.md, letterSpacing: -0.4 },
  resumenDatos: { flexDirection: 'row' },
  resumenEtiqueta: { color: colores.primarioClaro, fontSize: 12 },
  resumenValor: { color: colores.blanco, fontSize: 16, fontWeight: '700', marginTop: 2 },
  resumenDias: { color: colores.blanco, fontSize: 14, marginTop: espacio.md, fontWeight: '500' },
  resumenLimitacion: { flexDirection: 'row', marginTop: espacio.sm },
  resumenLimitacionTexto: { flex: 1, color: '#FFE7B3', fontSize: 13 },
  hoyDatos: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  hoyDato: { fontSize: 13, fontWeight: '600', color: colores.textoSuave, marginRight: 14 },
  proxima: { marginTop: espacio.md, backgroundColor: colores.tarjetaAlta, borderRadius: radio.sm + 2, padding: 12 },
  semana: { flexDirection: 'row', justifyContent: 'space-between' },
  semanaDia: { alignItems: 'center', flex: 1 },
  semanaLetra: { fontSize: 12, fontWeight: '800', color: colores.textoSuave, marginBottom: 8 },
  semanaCirculo: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colores.tarjetaAlta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  semanaNumero: { fontSize: 14, fontWeight: '700', color: colores.textoSuave },
  semanaPunto: { width: 4, height: 4, borderRadius: 2, marginTop: 6 },
  stats: { flexDirection: 'row', gap: espacio.md - 4, marginBottom: espacio.md - 4 },
  aguaBoton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colores.aguaSuave,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  vasos: { flexDirection: 'row', gap: 4, marginTop: 14 },
  vaso: { flex: 1, height: 16, borderRadius: 5, backgroundColor: colores.tarjetaAlta },
  aguaMeta: { color: colores.agua, fontWeight: '700', marginTop: 10, fontSize: 13 },
  macroBarra: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 14, gap: 3 },
  macros: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  macroPunto: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  modulos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  modulo: { width: '48.5%', backgroundColor: colores.tarjeta, borderRadius: radio.md, padding: 14, marginBottom: 10, ...sombra },
  moduloTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto, marginTop: 10 },
  moduloDetalle: { fontSize: 12, color: colores.textoSuave, marginTop: 2 },
});
