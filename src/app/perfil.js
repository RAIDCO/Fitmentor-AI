// Vista: captura y edición del perfil y objetivo del cliente (HU02).
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Aviso, Boton, CampoTexto, Icono, Opcion, Pantalla } from '../components/ui';
import { useSesion } from '../context/SessionContext';
import { usePerfilViewModel } from '../viewmodels/usePerfilViewModel';
import { DIAS, NIVELES, OBJETIVOS } from '../domain/constantes';
import { SEXOS } from '../domain/salud';
import { LIMITES } from '../domain/validaciones';
import { colores, espacio, radio, sombra } from '../theme/colores';

const ICONOS_OBJETIVO = { perder_grasa: 'flame', ganar_fuerza: 'barbell', resistencia: 'pulse', salud_movilidad: 'leaf' };

function Seccion({ titulo, error, children, nota }) {
  return (
    <View style={estilos.seccion}>
      <Text style={estilos.seccionTitulo}>{titulo}</Text>
      {nota ? <Text style={estilos.nota}>{nota}</Text> : null}
      <View style={estilos.fila}>{children}</View>
      {error ? (
        <View style={estilos.filaError}>
          <Icono nombre="alert-circle" tam={14} color={colores.error} style={{ marginRight: 5 }} />
          <Text style={estilos.error}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function PantallaPerfil() {
  const { form, errores, errorGeneral, guardando, esEdicion, cambiar, alternarDia, guardar } = usePerfilViewModel();
  const { nuevo } = useLocalSearchParams();
  const { cerrarSesion } = useSesion();

  async function salir() {
    await cerrarSesion();
    router.replace('/login');
  }

  return (
    <Pantalla volver={esEdicion} titulo={esEdicion ? 'Mi perfil y objetivo' : 'Tu perfil y objetivo'}>
      {!esEdicion && nuevo === '1' ? <Aviso tipo="exito" mensaje="¡Tu cuenta se creó correctamente! Ahora completa tu perfil." /> : null}
      {!esEdicion ? (
        <View style={estilos.banner}>
          <Icono nombre="sparkles" tam={18} color={colores.primarioOscuro} style={{ marginRight: 10 }} />
          <Text style={estilos.bannerTexto}>
            Cuéntanos sobre ti. Con estos datos el asesor virtual te sugerirá rutinas a tu medida.
          </Text>
        </View>
      ) : null}

      <Seccion titulo="¿Cuál es tu objetivo?" error={errores.objetivo}>
        {OBJETIVOS.map((o) => (
          <Opcion key={o.id} etiqueta={o.etiqueta} icono={ICONOS_OBJETIVO[o.id]} activa={form.objetivo === o.id} onPress={() => cambiar('objetivo')(o.id)} />
        ))}
      </Seccion>

      <Seccion titulo="Nivel de experiencia" error={errores.nivel}>
        {NIVELES.map((n) => (
          <Opcion key={n.id} etiqueta={n.etiqueta} activa={form.nivel === n.id} onPress={() => cambiar('nivel')(n.id)} />
        ))}
      </Seccion>

      <Seccion titulo="Días disponibles para entrenar" error={errores.dias} nota={form.dias.length ? `${form.dias.length} día(s) por semana` : null}>
        <View style={estilos.dias}>
          {DIAS.map((d) => (
            <Opcion key={d.id} compacta etiqueta={d.etiqueta} activa={form.dias.includes(d.id)} onPress={() => alternarDia(d.id)} style={estilos.dia} />
          ))}
        </View>
      </Seccion>

      <Text style={estilos.seccionTitulo}>Datos físicos</Text>
      <View style={estilos.filaCampos}>
        <View style={estilos.campoCorto}>
          <CampoTexto etiqueta="Edad" placeholder="24" sufijo="años" keyboardType="number-pad" maxLength={2} value={form.edad} onChangeText={cambiar('edad')} error={errores.edad} />
        </View>
        <View style={estilos.campoCorto}>
          <CampoTexto etiqueta="Peso" placeholder="70.5" sufijo="kg" keyboardType="decimal-pad" maxLength={7} value={form.peso} onChangeText={cambiar('peso')} error={errores.peso} />
        </View>
        <View style={estilos.campoCorto}>
          <CampoTexto etiqueta="Estatura" placeholder="170" sufijo="cm" keyboardType="decimal-pad" maxLength={6} value={form.estatura} onChangeText={cambiar('estatura')} error={errores.estatura} />
        </View>
      </View>

      <Seccion titulo="Sexo biológico (opcional)" nota="Se usa solo para estimar tus calorías diarias.">
        {SEXOS.map((s) => (
          <Opcion key={s.id} etiqueta={s.etiqueta} activa={form.sexo === s.id} onPress={() => cambiar('sexo')(form.sexo === s.id ? null : s.id)} />
        ))}
      </Seccion>

      <CampoTexto
        etiqueta="Limitaciones físicas o lesiones (opcional)"
        placeholder="Ej. molestia en rodilla derecha"
        multiline
        numberOfLines={3}
        maxLength={LIMITES.limitaciones}
        contador
        ayuda="Si mencionas una zona (rodilla, espalda, hombro...) tu rutina la cuidará."
        style={{ minHeight: 80, textAlignVertical: 'top' }}
        value={form.limitaciones}
        onChangeText={cambiar('limitaciones')}
        error={errores.limitaciones}
      />

      <Aviso tipo="error" mensaje={errorGeneral} />
      <Boton titulo={esEdicion ? 'Guardar cambios' : 'Guardar perfil'} onPress={guardar} cargando={guardando} />
      {!esEdicion ? (
        <Pressable onPress={salir} style={estilos.salir} accessibilityRole="button">
          <Text style={estilos.salirTexto}>Cerrar sesión</Text>
        </Pressable>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colores.primarioSuave, borderRadius: radio.md, padding: 14, marginBottom: espacio.lg },
  bannerTexto: { flex: 1, color: colores.primarioOscuro, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  seccion: { marginBottom: espacio.md, backgroundColor: colores.tarjeta, borderRadius: radio.md, padding: 14, ...sombra },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colores.texto, marginBottom: espacio.sm },
  nota: { fontSize: 12, color: colores.textoSuave, marginTop: -4, marginBottom: espacio.sm },
  fila: { flexDirection: 'row', flexWrap: 'wrap' },
  filaError: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  error: { color: colores.error, fontSize: 13 },
  filaCampos: { flexDirection: 'row', gap: espacio.sm },
  campoCorto: { flex: 1 },
  dias: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  dia: { width: undefined, height: 40, flex: 1, maxWidth: 42, marginRight: 0, marginHorizontal: 2 },
  salir: { alignSelf: 'center', padding: espacio.md },
  salirTexto: { color: colores.textoSuave, fontWeight: '700' },
});
