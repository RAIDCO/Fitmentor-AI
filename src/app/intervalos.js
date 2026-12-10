// Vista: temporizador por intervalos (Tabata, HIIT, EMOM o personalizado).
import { usePantallaEncendida } from '../components/usePantallaEncendida';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BarraProgreso, Boton, CampoTexto, Icono, Opcion, Pantalla, Tarjeta } from '../components/ui';
import { useIntervalosViewModel } from '../viewmodels/useIntervalosViewModel';
import { formatoReloj } from '../domain/intervalos';
import { colores, espacio, tipo } from '../theme/colores';

const FASES = {
  preparacion: { etiqueta: 'PREPÁRATE', color: colores.aviso },
  trabajo: { etiqueta: '¡DALE!', color: colores.primario },
  descanso: { etiqueta: 'DESCANSA', color: colores.agua },
};

function Ejecucion({ vm }) {
  usePantallaEncendida();
  const e = vm.estado;
  const f = e.terminado ? { etiqueta: '¡TERMINASTE!', color: colores.primario } : FASES[e.fase.tipo];
  return (
    <View style={[estilos.ejecucion, { backgroundColor: f.color }]}>
      <Text style={estilos.faseEtiqueta}>{f.etiqueta}</Text>
      <Text style={estilos.faseReloj}>{e.terminado ? '0:00' : formatoReloj(e.restanteFase)}</Text>
      {!e.terminado ? (
        <>
          <Text style={estilos.faseRonda}>
            {e.fase.tipo === 'preparacion' ? 'Comienza en breve' : `Ronda ${e.fase.ronda} de ${e.rondas}`}
          </Text>
          <BarraProgreso valor={e.avanceFase} color={colores.sobrePrimario} fondo="rgba(255,255,255,0.25)" alto={8} style={{ alignSelf: 'stretch', marginTop: espacio.lg }} />
          <Text style={estilos.faseSiguiente}>
            {e.siguiente ? `Sigue: ${e.siguiente.tipo === 'trabajo' ? 'trabajo' : 'descanso'} ${e.siguiente.duracion} s` : 'Última fase'} · Restan{' '}
            {formatoReloj(e.restanteTotal)}
          </Text>
        </>
      ) : (
        <Text style={estilos.faseRonda}>{e.rondas} rondas completadas 🔥</Text>
      )}
      <View style={estilos.controles}>
        <Pressable onPress={vm.detener} style={estilos.control} accessibilityLabel="Detener">
          <Icono nombre={e.terminado ? 'refresh' : 'stop'} tam={26} color={colores.sobrePrimario} />
        </Pressable>
        {!e.terminado ? (
          <Pressable onPress={vm.pausarReanudar} style={[estilos.control, estilos.controlPrincipal]} accessibilityLabel={e.pausado ? 'Reanudar' : 'Pausar'}>
            <Icono nombre={e.pausado ? 'play' : 'pause'} tam={34} color={f.color} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default function PantallaIntervalos() {
  const vm = useIntervalosViewModel();

  if (vm.estado) {
    return (
      <Pantalla volver titulo="Intervalos" scroll={false} contenidoStyle={{ padding: espacio.md, paddingTop: 0 }}>
        <Ejecucion vm={vm} />
      </Pantalla>
    );
  }

  return (
    <Pantalla volver titulo="Intervalos" etiqueta="Herramienta">
      <Text style={[tipo.etiqueta, { marginBottom: 10 }]}>Modos rápidos</Text>
      <View style={estilos.fila}>
        {vm.presets.map((p) => (
          <Opcion key={p.id} etiqueta={p.nombre} activa={vm.preset === p.id} onPress={() => vm.elegirPreset(p)} />
        ))}
      </View>

      <Tarjeta style={{ marginTop: espacio.sm }}>
        <View style={{ flexDirection: 'row', gap: espacio.sm }}>
          <View style={{ flex: 1 }}>
            <CampoTexto etiqueta="Trabajo" sufijo="s" keyboardType="number-pad" maxLength={3} value={vm.config.trabajo} onChangeText={vm.cambiar('trabajo')} error={vm.errores.trabajo} />
          </View>
          <View style={{ flex: 1 }}>
            <CampoTexto etiqueta="Descanso" sufijo="s" keyboardType="number-pad" maxLength={3} value={vm.config.descanso} onChangeText={vm.cambiar('descanso')} error={vm.errores.descanso} />
          </View>
          <View style={{ flex: 1 }}>
            <CampoTexto etiqueta="Rondas" keyboardType="number-pad" maxLength={2} value={vm.config.rondas} onChangeText={vm.cambiar('rondas')} error={vm.errores.rondas} />
          </View>
        </View>
        <View style={estilos.total}>
          <Icono nombre="time-outline" tam={18} color={colores.textoSuave} />
          <Text style={[tipo.suave, { marginLeft: 8 }]}>
            Duración total: <Text style={{ color: colores.texto, fontWeight: '800' }}>{formatoReloj(vm.duracionSeg)}</Text> (incluye 10 s de preparación)
          </Text>
        </View>
      </Tarjeta>

      <Boton titulo="Iniciar" icono="play" onPress={vm.iniciar} />
      <Text style={[tipo.suave, { fontSize: 12, marginTop: espacio.md, textAlign: 'center' }]}>
        El teléfono vibra en cada cambio de fase y la pantalla se mantiene encendida.
      </Text>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap' },
  total: { flexDirection: 'row', alignItems: 'center' },
  ejecucion: { flex: 1, borderRadius: 32, alignItems: 'center', justifyContent: 'center', padding: espacio.lg, marginBottom: espacio.md },
  faseEtiqueta: { fontSize: 22, fontWeight: '900', letterSpacing: 4, color: colores.sobrePrimario, fontStyle: 'italic' },
  faseReloj: { fontSize: 112, fontWeight: '900', letterSpacing: -5, color: colores.sobrePrimario, fontVariant: ['tabular-nums'] },
  faseRonda: { fontSize: 18, fontWeight: '800', color: colores.sobrePrimario, opacity: 0.8 },
  faseSiguiente: { fontSize: 13, fontWeight: '700', color: colores.sobrePrimario, opacity: 0.7, marginTop: 10 },
  controles: { flexDirection: 'row', alignItems: 'center', marginTop: espacio.xl, gap: espacio.lg },
  control: { width: 64, height: 64, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  controlPrincipal: { width: 84, height: 84, borderRadius: 30, backgroundColor: colores.sobrePrimario },
});
