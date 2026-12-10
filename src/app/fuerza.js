// Vista: calculadora de fuerza máxima estimada (1RM) y tabla de cargas.
import { StyleSheet, Text, View } from 'react-native';
import { Aviso, CampoTexto, Pantalla, Seccion, Tarjeta } from '../components/ui';
import { useFuerzaViewModel } from '../viewmodels/useHerramientasViewModel';
import { colores, espacio, tipo } from '../theme/colores';

export default function PantallaFuerza() {
  const vm = useFuerzaViewModel();
  return (
    <Pantalla volver titulo="Calculadora 1RM" etiqueta="Herramienta">
      <Text style={[tipo.suave, { marginBottom: espacio.md }]}>
        Escribe el peso que levantaste y cuántas repeticiones completaste con buena técnica.
      </Text>
      <View style={{ flexDirection: 'row', gap: espacio.sm }}>
        <View style={{ flex: 1 }}>
          <CampoTexto etiqueta="Peso levantado" sufijo="kg" keyboardType="decimal-pad" placeholder="60" value={vm.peso} onChangeText={vm.setPeso} />
        </View>
        <View style={{ flex: 1 }}>
          <CampoTexto etiqueta="Repeticiones" sufijo="reps" keyboardType="number-pad" placeholder="8" maxLength={2} value={vm.reps} onChangeText={vm.setReps} />
        </View>
      </View>
      <Aviso tipo="error" mensaje={vm.error} />

      {vm.rm ? (
        <>
          <View style={estilos.resultado}>
            <Text style={[tipo.etiqueta, { color: colores.blanco, opacity: 0.75 }]}>Tu 1RM estimado</Text>
            <Text style={estilos.rm}>
              {vm.rm}
              <Text style={{ fontSize: 22 }}> kg</Text>
            </Text>
            <Text style={{ color: colores.blanco, opacity: 0.8, fontWeight: '600' }}>Promedio de las fórmulas Epley y Brzycki</Text>
          </View>

          <Seccion titulo="Cargas de entrenamiento" />
          <Tarjeta style={{ paddingVertical: 6 }}>
            {vm.tabla.map((z, i) => (
              <View key={z.pct} style={[estilos.filaTabla, i > 0 && { borderTopWidth: 1, borderTopColor: colores.borde }]}>
                <Text style={[estilos.pct]}>{z.pct}%</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[tipo.cuerpo, { fontWeight: '700' }]}>{z.carga} kg</Text>
                  <Text style={[tipo.suave, { fontSize: 12 }]}>{z.uso}</Text>
                </View>
                <Text style={tipo.suave}>{z.reps} reps</Text>
              </View>
            ))}
          </Tarjeta>
          <Text style={[tipo.suave, { fontSize: 12 }]}>
            Cargas redondeadas a 2.5 kg. No intentes tu máximo real sin un compañero o entrenador que te asista.
          </Text>
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  resultado: { backgroundColor: colores.morado, borderRadius: 24, padding: espacio.lg - 4, marginTop: espacio.sm },
  rm: { fontSize: 52, fontWeight: '900', letterSpacing: -2, color: colores.blanco },
  filaTabla: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  pct: { width: 56, fontSize: 16, fontWeight: '900', color: colores.morado },
});
