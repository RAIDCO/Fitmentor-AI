// Vista: chat con el asesor virtual (HU03).
import { useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icono, LogoMarca, confirmar } from '../../components/ui';
import { useAsesorViewModel } from '../../viewmodels/useAsesorViewModel';
import { FUENTE } from '../../domain/asesor';
import { colores, espacio, radio, sombra, tipo } from '../../theme/colores';

const hora = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function Burbuja({ mensaje }) {
  const esUsuario = mensaje.rol === 'usuario';
  const esSeguridad = mensaje.fuente === FUENTE.seguridad;
  return (
    <View style={[estilos.fila, esUsuario && { justifyContent: 'flex-end' }]}>
      {!esUsuario ? (
        <View style={[estilos.avatar, esSeguridad && { backgroundColor: colores.aviso }]}>
          <Icono nombre={esSeguridad ? 'medkit' : 'sparkles'} tam={14} color={colores.sobrePrimario} />
        </View>
      ) : null}
      <View style={[estilos.burbuja, esUsuario ? estilos.burbujaUsuario : estilos.burbujaAsesor, esSeguridad && estilos.burbujaSeguridad]}>
        {esSeguridad ? <Text style={estilos.etiquetaSeguridad}>AVISO DE SEGURIDAD</Text> : null}
        <Text style={[estilos.burbujaTexto, esUsuario && { color: colores.sobrePrimario }]}>{mensaje.texto}</Text>
        {mensaje.aviso ? (
          <View style={estilos.respaldo}>
            <Icono nombre="cloud-offline-outline" tam={12} color={colores.textoSuave} />
            <Text style={estilos.respaldoTexto}>{mensaje.aviso}</Text>
          </View>
        ) : null}
        {mensaje.fecha ? <Text style={[estilos.hora, esUsuario && { color: 'rgba(255,255,255,0.75)' }]}>{hora(mensaje.fecha)}</Text> : null}
      </View>
    </View>
  );
}

export default function PantallaAsesor() {
  const vm = useAsesorViewModel();
  const lista = useRef(null);

  function confirmarLimpiar() {
    confirmar({
      titulo: 'Borrar conversación',
      mensaje: '¿Quieres borrar todo el historial del chat?',
      aceptar: 'Borrar',
      destructivo: true,
      alAceptar: vm.limpiar,
    });
  }

  const cercaDelLimite = vm.caracteres >= vm.maxCaracteres - 50;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colores.fondo }} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={estilos.encabezado}>
          <LogoMarca tam={42} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={tipo.subtitulo}>Asesor virtual</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <View style={estilos.enLinea} />
              <Text style={[tipo.suave, { fontSize: 12 }]}>{vm.escribiendo ? 'escribiendo...' : 'En línea · responde al instante'}</Text>
            </View>
          </View>
          <Pressable onPress={confirmarLimpiar} hitSlop={12} disabled={vm.mensajes.length === 0} style={estilos.botonIcono}>
            <Icono nombre="trash-outline" tam={19} color={vm.mensajes.length === 0 ? colores.textoTenue : colores.textoSuave} />
          </Pressable>
        </View>

        {vm.cargando ? (
          <ActivityIndicator style={{ flex: 1 }} color={colores.primario} />
        ) : (
          <FlatList
            ref={lista}
            data={vm.mensajes}
            keyExtractor={(m) => m.id}
            style={{ flex: 1 }}
            renderItem={({ item }) => <Burbuja mensaje={item} />}
            contentContainerStyle={estilos.lista}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
            ListHeaderComponent={<Burbuja mensaje={{ rol: 'asesor', texto: vm.bienvenida }} />}
            ListFooterComponent={
              vm.escribiendo ? (
                <View style={estilos.fila}>
                  <View style={estilos.avatar}>
                    <Icono nombre="sparkles" tam={14} color={colores.sobrePrimario} />
                  </View>
                  <View style={[estilos.burbuja, estilos.burbujaAsesor, estilos.escribiendo]}>
                    <ActivityIndicator size="small" color={colores.primario} />
                    <Text style={estilos.escribiendoTexto}>escribiendo...</Text>
                  </View>
                </View>
              ) : null
            }
          />
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={estilos.sugerencias}
          // Sin encogerse: la lista del chat ocupa el resto y las sugerencias no se recortan.
          style={estilos.sugerenciasCaja}
        >
          {vm.sugerencias.map((s) => (
            <Pressable
              key={s}
              onPress={() => vm.enviar(s)}
              disabled={vm.escribiendo}
              accessibilityRole="button"
              accessibilityLabel={`Preguntar: ${s}`}
              style={({ pressed }) => [estilos.sugerencia, (pressed || vm.escribiendo) && { opacity: 0.6 }]}
            >
              <Text style={estilos.sugerenciaTexto}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={estilos.barra}>
          {vm.error ? <Text style={estilos.error}>{vm.error}</Text> : null}
          <View style={estilos.filaEntrada}>
            <TextInput
              style={estilos.entrada}
              placeholder="Pregunta lo que quieras..."
              placeholderTextColor={colores.textoTenue}
              selectionColor={colores.primario}
              multiline
              maxLength={vm.maxCaracteres}
              value={vm.texto}
              onChangeText={vm.cambiarTexto}
            />
            <Pressable
              onPress={() => vm.enviar()}
              disabled={!vm.puedeEnviar}
              style={[estilos.enviar, !vm.puedeEnviar && { backgroundColor: colores.tarjetaAlta }]}
              accessibilityLabel="Enviar mensaje"
            >
              <Icono nombre="arrow-up" tam={22} color={vm.puedeEnviar ? colores.sobrePrimario : colores.textoTenue} />
            </Pressable>
          </View>
          {vm.caracteres > 0 ? (
            <Text style={[estilos.contador, cercaDelLimite && { color: colores.error }]}>
              {vm.caracteres}/{vm.maxCaracteres}
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  encabezado: {
    backgroundColor: colores.tarjeta,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: espacio.md + 4,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    
  },
  enLinea: { width: 7, height: 7, borderRadius: 4, backgroundColor: colores.primario, marginRight: 6 },
  botonIcono: { width: 40, height: 40, borderRadius: 13, backgroundColor: colores.tarjeta, alignItems: 'center', justifyContent: 'center' },
  lista: { padding: espacio.md, paddingBottom: espacio.sm },
  fila: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 10 },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  burbuja: { maxWidth: '80%', borderRadius: radio.md + 2, paddingHorizontal: 14, paddingVertical: 10 },
  burbujaUsuario: { backgroundColor: colores.primario, borderBottomRightRadius: 6 },
  burbujaAsesor: { backgroundColor: colores.tarjeta, borderBottomLeftRadius: 6, ...sombra },
  burbujaSeguridad: { backgroundColor: colores.avisoSuave, borderWidth: 1, borderColor: '#F7D9A3' },
  etiquetaSeguridad: { fontSize: 10, fontWeight: '900', color: colores.aviso, letterSpacing: 1, marginBottom: 4 },
  burbujaTexto: { fontSize: 15, lineHeight: 21, color: colores.texto },
  respaldo: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colores.borde },
  respaldoTexto: { flex: 1, fontSize: 11, color: colores.textoSuave, marginLeft: 5, fontStyle: 'italic' },
  hora: { fontSize: 10, color: colores.textoTenue, alignSelf: 'flex-end', marginTop: 4 },
  escribiendo: { flexDirection: 'row', alignItems: 'center' },
  escribiendoTexto: { marginLeft: espacio.sm, color: colores.textoSuave, fontStyle: 'italic' },
  sugerenciasCaja: { flexGrow: 0, flexShrink: 0, minHeight: 50 },
  sugerencias: { paddingHorizontal: espacio.md, paddingTop: 6, paddingBottom: espacio.sm, alignItems: 'center' },
  sugerencia: {
    borderWidth: 1.2,
    borderColor: colores.primarioClaro,
    backgroundColor: colores.primarioSuave,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  sugerenciaTexto: { color: colores.primarioOscuro, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  barra: { paddingHorizontal: espacio.md, paddingTop: 4, paddingBottom: espacio.sm },
  error: { color: colores.error, fontSize: 13, marginBottom: 6, marginLeft: 4 },
  filaEntrada: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colores.tarjeta,
    borderWidth: 1.2,
    borderColor: colores.borde,
    borderRadius: radio.lg,
    padding: 6,
    paddingLeft: 16,
  },
  entrada: { flex: 1, maxHeight: 120, paddingVertical: 9, fontSize: 15, color: colores.texto },
  enviar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: espacio.sm,
  },
  contador: { alignSelf: 'flex-end', fontSize: 11, color: colores.textoSuave, marginTop: 4, marginRight: 6 },
});
