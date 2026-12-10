// Vista: logros desbloqueados y racha.
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BarraProgreso, Icono, Pantalla } from '../components/ui';
import { useLogrosViewModel } from '../viewmodels/useLogrosViewModel';
import { colores, espacio, radio, sombra, tipo } from '../theme/colores';

export default function PantallaLogros() {
  const vm = useLogrosViewModel();
  return (
    <Pantalla volver titulo="Logros" etiqueta={`${vm.obtenidos} de ${vm.total} desbloqueados`}>
      {vm.cargando ? (
        <ActivityIndicator color={colores.primario} style={{ marginTop: espacio.xl }} />
      ) : (
        <>
          <View style={estilos.racha}>
            <Icono nombre="flame" tam={44} color={colores.sobrePrimario} />
            <View style={{ marginLeft: espacio.md, flex: 1 }}>
              <Text style={estilos.rachaNumero}>
                {vm.racha} {vm.racha === 1 ? 'semana' : 'semanas'}
              </Text>
              <Text style={estilos.rachaTexto}>de racha entrenando sin fallar una semana</Text>
            </View>
          </View>
          <BarraProgreso valor={vm.total ? vm.obtenidos / vm.total : 0} style={{ marginBottom: espacio.lg }} />
          <View style={estilos.grid}>
            {vm.logros.map((l) => (
              <View key={l.id} style={[estilos.logro, l.logrado && estilos.logroHecho]}>
                <View style={[estilos.medalla, l.logrado && { backgroundColor: colores.primario }]}>
                  <Icono nombre={l.logrado ? l.icono : 'lock-closed'} tam={26} color={l.logrado ? colores.sobrePrimario : colores.textoTenue} />
                </View>
                <Text style={[estilos.titulo, !l.logrado && { color: colores.textoSuave }]}>{l.titulo}</Text>
                <Text style={estilos.detalle}>{l.detalle}</Text>
                {!l.logrado && l.progreso > 0 ? <BarraProgreso valor={l.progreso} alto={4} style={{ alignSelf: 'stretch', marginTop: 10 }} /> : null}
              </View>
            ))}
          </View>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  racha: { flexDirection: 'row', alignItems: 'center', backgroundColor: colores.calorias, borderRadius: radio.lg, padding: espacio.lg - 4, marginBottom: espacio.md },
  rachaNumero: { fontSize: 30, fontWeight: '900', color: colores.sobrePrimario, letterSpacing: -1 },
  rachaTexto: { color: colores.sobrePrimario, fontWeight: '700', opacity: 0.75 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  logro: { width: '48.5%', backgroundColor: colores.tarjeta, borderRadius: radio.lg - 6, padding: espacio.md, marginBottom: 10, alignItems: 'center', ...sombra },
  logroHecho: { borderWidth: 1.5, borderColor: colores.primarioClaro },
  medalla: { width: 58, height: 58, borderRadius: 20, backgroundColor: colores.tarjetaAlta, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  titulo: { ...tipo.cuerpo, fontWeight: '800', textAlign: 'center' },
  detalle: { fontSize: 12, color: colores.textoSuave, textAlign: 'center', marginTop: 4 },
});
