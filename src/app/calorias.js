// Vista: calculadora de calorías y macronutrientes (Mifflin-St Jeor).
import { StyleSheet, Text, View } from 'react-native';
import { Aviso, AvisoExito, BarraProgreso, Boton, CampoTexto, Opcion, Pantalla, Seccion, Segmentado, Tarjeta } from '../components/ui';
import { useCaloriasViewModel } from '../viewmodels/useHerramientasViewModel';
import { OBJETIVOS } from '../domain/constantes';
import { NIVELES_ACTIVIDAD, SEXOS } from '../domain/salud';
import { colores, espacio, tipo } from '../theme/colores';

function Macro({ etiqueta, gramos, kcal, total, color }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={[tipo.cuerpo, { fontWeight: '700' }]}>{etiqueta}</Text>
        <Text style={tipo.suave}>
          <Text style={{ color, fontWeight: '900' }}>{gramos} g</Text> · {Math.round((kcal / total) * 100)}%
        </Text>
      </View>
      <BarraProgreso valor={kcal / total} color={color} />
    </View>
  );
}

export default function PantallaCalorias() {
  const vm = useCaloriasViewModel();
  const r = vm.resultado;
  const m = r?.macros;
  const total = r ? m.proteina * 4 + m.carbohidratos * 4 + m.grasa * 9 : 1;

  return (
    <Pantalla volver titulo="Calorías y macros" etiqueta="Herramienta">
      <Text style={[estilos.etiqueta, { marginTop: 0 }]}>Sexo biológico</Text>
      <Segmentado opciones={SEXOS} valor={vm.form.sexo} onChange={vm.cambiar('sexo')} />

      <View style={{ flexDirection: 'row', gap: espacio.sm }}>
        <View style={{ flex: 1 }}>
          <CampoTexto etiqueta="Edad" sufijo="años" keyboardType="number-pad" value={vm.form.edad} onChangeText={vm.cambiar('edad')} />
        </View>
        <View style={{ flex: 1 }}>
          <CampoTexto etiqueta="Peso" sufijo="kg" keyboardType="decimal-pad" value={vm.form.peso} onChangeText={vm.cambiar('peso')} />
        </View>
        <View style={{ flex: 1 }}>
          <CampoTexto etiqueta="Estatura" sufijo="cm" keyboardType="number-pad" value={vm.form.estatura} onChangeText={vm.cambiar('estatura')} />
        </View>
      </View>

      <Text style={estilos.etiqueta}>Nivel de actividad</Text>
      <View style={estilos.fila}>
        {NIVELES_ACTIVIDAD.map((n) => (
          <Opcion key={n.id} etiqueta={n.etiqueta} activa={vm.form.actividad === n.id} onPress={() => vm.cambiar('actividad')(n.id)} />
        ))}
      </View>
      <Text style={[tipo.suave, { fontSize: 12, marginTop: -2 }]}>
        {NIVELES_ACTIVIDAD.find((n) => n.id === vm.form.actividad)?.detalle}
      </Text>

      <Text style={estilos.etiqueta}>Objetivo</Text>
      <View style={estilos.fila}>
        {OBJETIVOS.map((o) => (
          <Opcion key={o.id} etiqueta={o.etiqueta} activa={vm.form.objetivo === o.id} onPress={() => vm.cambiar('objetivo')(o.id)} />
        ))}
      </View>

      {!r ? (
        <Aviso tipo="info" mensaje={Object.values(vm.errores)[0]} style={{ marginTop: espacio.md }} />
      ) : (
        <>
          <View style={estilos.resultado}>
            <Text style={[tipo.etiqueta, { color: colores.sobrePrimario, opacity: 0.7 }]}>Tu meta diaria</Text>
            <Text style={estilos.kcal}>
              {r.meta.toLocaleString('es-MX')}
              <Text style={{ fontSize: 20 }}> kcal</Text>
            </Text>
            <Text style={estilos.estrategia}>{r.estrategia}</Text>
            <View style={estilos.desglose}>
              <View>
                <Text style={estilos.desgloseEtiqueta}>Metabolismo basal</Text>
                <Text style={estilos.desgloseValor}>{r.tmb.toLocaleString('es-MX')} kcal</Text>
              </View>
              <View>
                <Text style={estilos.desgloseEtiqueta}>Mantenimiento</Text>
                <Text style={estilos.desgloseValor}>{r.mantenimiento.toLocaleString('es-MX')} kcal</Text>
              </View>
            </View>
          </View>

          <Seccion titulo="Macronutrientes" />
          <Tarjeta>
            <Macro etiqueta="Proteína" gramos={m.proteina} kcal={m.proteina * 4} total={total} color={colores.primario} />
            <Macro etiqueta="Carbohidratos" gramos={m.carbohidratos} kcal={m.carbohidratos * 4} total={total} color={colores.agua} />
            <Macro etiqueta="Grasas" gramos={m.grasa} kcal={m.grasa * 9} total={total} color={colores.acento} />
            <Text style={[tipo.suave, { fontSize: 12 }]}>
              Reparte la proteína en 3-5 comidas (~{Math.round(m.proteina / 4)} g por comida).
            </Text>
          </Tarjeta>

          <AvisoExito mensaje={vm.mensaje} />
          <Boton titulo="Guardar como mi plan" icono="bookmark" onPress={vm.guardar} cargando={vm.guardando} />
          <Text style={estilos.legal}>
            Estimación orientativa basada en la fórmula Mifflin-St Jeor. No sustituye la valoración de un nutriólogo.
          </Text>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontSize: 13, fontWeight: '700', color: colores.textoSuave, marginBottom: 8, marginTop: espacio.sm },
  fila: { flexDirection: 'row', flexWrap: 'wrap' },
  resultado: { backgroundColor: colores.calorias, borderRadius: 24, padding: espacio.lg - 4, marginTop: espacio.lg },
  kcal: { fontSize: 48, fontWeight: '900', letterSpacing: -2, color: colores.sobrePrimario, marginTop: 4 },
  estrategia: { color: colores.sobrePrimario, fontWeight: '800', opacity: 0.75 },
  desglose: { flexDirection: 'row', justifyContent: 'space-between', marginTop: espacio.md, paddingTop: espacio.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)' },
  desgloseEtiqueta: { fontSize: 12, color: colores.sobrePrimario, opacity: 0.7, fontWeight: '700' },
  desgloseValor: { fontSize: 17, color: colores.sobrePrimario, fontWeight: '900', marginTop: 2 },
  legal: { fontSize: 11, color: colores.textoTenue, textAlign: 'center', marginTop: espacio.md },
});
