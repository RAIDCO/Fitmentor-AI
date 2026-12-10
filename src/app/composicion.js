// Vista: composición corporal (IMC, peso saludable e índice cintura-estatura).
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Aviso, Boton, Icono, Pantalla, Seccion, Tarjeta } from '../components/ui';
import { useComposicionViewModel } from '../viewmodels/useHerramientasViewModel';
import { CATEGORIAS_IMC } from '../domain/salud';
import { colores, espacio, tipo } from '../theme/colores';

const COLOR_IMC = { bajo: colores.agua, normal: colores.primario, sobrepeso: colores.aviso, obesidad: colores.error };
const ESCALA_MIN = 15;
const ESCALA_MAX = 40;

function EscalaIMC({ imc }) {
  const pos = Math.max(0, Math.min(1, (imc - ESCALA_MIN) / (ESCALA_MAX - ESCALA_MIN)));
  const tramos = [
    { id: 'bajo', desde: ESCALA_MIN, hasta: 18.5 },
    { id: 'normal', desde: 18.5, hasta: 25 },
    { id: 'sobrepeso', desde: 25, hasta: 30 },
    { id: 'obesidad', desde: 30, hasta: ESCALA_MAX },
  ];
  return (
    <View style={{ marginTop: espacio.lg }}>
      <View style={{ height: 22 }}>
        <View style={[estilos.marcador, { left: `${pos * 100}%` }]}>
          <Icono nombre="caret-down" tam={20} color={colores.texto} />
        </View>
      </View>
      <View style={estilos.escala}>
        {tramos.map((t) => (
          <View key={t.id} style={{ flex: t.hasta - t.desde, backgroundColor: COLOR_IMC[t.id] }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        {[15, 18.5, 25, 30, 40].map((n) => (
          <Text key={n} style={[tipo.suave, { fontSize: 11 }]}>{n}</Text>
        ))}
      </View>
    </View>
  );
}

export default function PantallaComposicion() {
  const vm = useComposicionViewModel();
  const { imc, ice } = vm;

  return (
    <Pantalla volver titulo="Composición corporal" etiqueta="Herramienta">
      {imc ? (
        <Tarjeta>
          <Text style={tipo.etiqueta}>Índice de masa corporal</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 }}>
            <Text style={[tipo.numero, { fontSize: 52, color: COLOR_IMC[imc.categoria.id] }]}>{imc.imc}</Text>
            <Text style={[tipo.subtitulo, { marginLeft: 10, marginBottom: 10, color: COLOR_IMC[imc.categoria.id] }]}>
              {imc.categoria.etiqueta}
            </Text>
          </View>
          <Text style={tipo.suave}>
            Con {vm.peso} kg y {vm.estatura} cm.
          </Text>
          <EscalaIMC imc={imc.imc} />
        </Tarjeta>
      ) : (
        <Aviso tipo="aviso" mensaje="Completa tu peso y estatura en tu perfil para calcular tu IMC." />
      )}

      {imc ? (
        <Tarjeta>
          <Text style={tipo.etiqueta}>Rango de peso saludable</Text>
          <Text style={[tipo.titulo, { marginTop: 6 }]}>
            {imc.pesoSaludable.min} – {imc.pesoSaludable.max} kg
          </Text>
          <Text style={[tipo.suave, { marginTop: 4 }]}>Para tu estatura, según IMC entre 18.5 y 24.9.</Text>
        </Tarjeta>
      ) : null}

      <Tarjeta>
        <Text style={tipo.etiqueta}>Índice cintura-estatura</Text>
        {ice ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
              <Text style={[tipo.numero, { color: ice.saludable ? colores.primario : colores.aviso }]}>{ice.valor}</Text>
              <Icono
                nombre={ice.saludable ? 'checkmark-circle' : 'alert-circle'}
                tam={22}
                color={ice.saludable ? colores.primario : colores.aviso}
                style={{ marginLeft: 10 }}
              />
            </View>
            <Text style={[tipo.suave, { marginTop: 4 }]}>
              {ice.saludable
                ? 'Por debajo de 0.5: rango asociado a menor riesgo cardiometabólico.'
                : 'Igual o mayor a 0.5: conviene reducir la cintura. Consulta a un profesional de la salud.'}{' '}
              Cintura: {vm.cintura} cm.
            </Text>
          </>
        ) : (
          <>
            <Text style={[tipo.suave, { marginTop: 6 }]}>Registra tu cintura en Progreso para calcularlo.</Text>
            <Boton titulo="Registrar medidas" variante="suave" compacto icono="add" onPress={() => router.push('/progreso')} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
          </>
        )}
      </Tarjeta>

      <Seccion titulo="¿Cómo leerlo?" />
      {CATEGORIAS_IMC.map((c, i) => (
        <View key={c.id} style={estilos.leyenda}>
          <View style={[estilos.punto, { backgroundColor: COLOR_IMC[c.id] }]} />
          <Text style={[tipo.cuerpo, { flex: 1 }]}>{c.etiqueta}</Text>
          <Text style={tipo.suave}>
            {i === 0 ? `< ${c.max}` : c.max === Infinity ? `≥ ${CATEGORIAS_IMC[i - 1].max}` : `${CATEGORIAS_IMC[i - 1].max} – ${c.max}`}
          </Text>
        </View>
      ))}
      <Text style={[tipo.suave, { fontSize: 12, marginTop: espacio.md }]}>
        El IMC no distingue músculo de grasa: personas con mucha masa muscular pueden salir con un valor alto.
      </Text>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  marcador: { position: 'absolute', marginLeft: -10, top: 0 },
  escala: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 },
  leyenda: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  punto: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
});
