// Vista: entrenamiento guiado en vivo con conteo de series y temporizador de descanso.
import { useEffect, useRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePantallaEncendida } from '../components/usePantallaEncendida';
import { Aviso, AvisoError, BarraProgreso, Boton, Icono, Pantalla, Stat, Tarjeta, Vacio, confirmar, volverAtras } from '../components/ui';
import { useEntrenarViewModel } from '../viewmodels/useEntrenarViewModel';
import { formatoReloj } from '../domain/intervalos';
import { GRUPOS, formatoDescanso } from '../domain/rutinas';
import { colores, espacio, radio, tipo } from '../theme/colores';

function Descanso({ descanso, ajustar, saltar }) {
  return (
    <View style={estilos.descanso}>
      <View style={{ flex: 1 }}>
        <Text style={[tipo.etiqueta, { color: colores.sobrePrimario, opacity: 0.7 }]}>Descanso</Text>
        <Text style={estilos.descansoReloj}>{formatoReloj(descanso.restante)}</Text>
        <BarraProgreso
          valor={descanso.total ? descanso.restante / descanso.total : 0}
          color={colores.sobrePrimario}
          fondo="rgba(255,255,255,0.25)"
          alto={5}
          style={{ marginTop: 6 }}
        />
      </View>
      <Pressable onPress={() => ajustar(-15)} style={estilos.descansoBoton}>
        <Text style={estilos.descansoBotonTexto}>-15</Text>
      </Pressable>
      <Pressable onPress={() => ajustar(15)} style={estilos.descansoBoton}>
        <Text style={estilos.descansoBotonTexto}>+15</Text>
      </Pressable>
      <Pressable onPress={saltar} style={[estilos.descansoBoton, { backgroundColor: colores.sobrePrimario }]} accessibilityLabel="Saltar descanso">
        <Icono nombre="play-skip-forward" tam={18} color={colores.primario} />
      </Pressable>
    </View>
  );
}

function Ejercicio({ e, hechas, marcar }) {
  const completo = hechas >= e.series;
  return (
    <Tarjeta style={[completo && { opacity: 0.6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={[tipo.subtitulo, completo && { textDecorationLine: 'line-through' }]}>{e.nombre}</Text>
          <Text style={[tipo.suave, { fontSize: 13 }]}>
            {GRUPOS[e.grupo]} · {e.grupo === 'cardio' ? e.repeticiones : `${e.repeticiones} reps`} · descanso {formatoDescanso(e.descansoSeg)}
          </Text>
        </View>
        {completo ? <Icono nombre="checkmark-circle" tam={26} color={colores.primario} /> : null}
      </View>
      <View style={estilos.series}>
        {Array.from({ length: e.series }, (_, i) => {
          const hecha = i < hechas;
          const siguiente = i === hechas;
          return (
            <Pressable
              key={i}
              onPress={() => marcar(e)}
              style={[estilos.serie, hecha && estilos.serieHecha, siguiente && estilos.serieSiguiente]}
              accessibilityLabel={`Serie ${i + 1}`}
            >
              {hecha ? (
                <Icono nombre="checkmark" tam={18} color={colores.sobrePrimario} />
              ) : (
                <Text style={[estilos.serieTexto, siguiente && { color: colores.primario }]}>{i + 1}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </Tarjeta>
  );
}

export default function PantallaEntrenar() {
  usePantallaEncendida();
  const { sesion: sesionId } = useLocalSearchParams();
  const vm = useEntrenarViewModel(String(sesionId ?? ''));

  function salir() {
    if (vm.terminado || vm.totales.hechas === 0) {
      volverAtras();
      return;
    }
    confirmar({
      titulo: '¿Salir del entrenamiento?',
      mensaje: 'Perderás las series marcadas si no lo terminas.',
      aceptar: 'Salir',
      cancelar: 'Seguir entrenando',
      destructivo: true,
      alAceptar: () => volverAtras(),
    });
  }

  // El botón "atrás" de Android también pide confirmación.
  const salirRef = useRef(salir);
  salirRef.current = salir;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      salirRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  if (vm.cargando) {
    return (
      <Pantalla volver titulo="Entrenamiento" scroll={false}>
        <ActivityIndicator style={{ flex: 1 }} color={colores.primario} />
      </Pantalla>
    );
  }

  if (!vm.sesion) {
    return (
      <Pantalla volver titulo="Entrenamiento">
        <Vacio icono="alert-circle" titulo="Sesión no encontrada" texto="Puede que tu rutina haya cambiado. Vuelve a elegir una sesión." />
      </Pantalla>
    );
  }

  if (vm.terminado) {
    const t = vm.terminado;
    return (
      <Pantalla scroll={false} contenidoStyle={estilos.final}>
        <View style={estilos.trofeo}>
          <Icono nombre="trophy" tam={48} color={colores.sobrePrimario} />
        </View>
        <Text style={[tipo.display, { textAlign: 'center' }]}>¡Sesión completada!</Text>
        <Text style={[tipo.suave, { textAlign: 'center', marginTop: 6 }]}>{vm.sesion.enfoque} quedó registrado en tu progreso.</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: espacio.lg, alignSelf: 'stretch' }}>
          <Stat etiqueta="Tiempo" valor={formatoReloj(t.duracionSeg)} icono="time" color={colores.primario} />
          <Stat etiqueta="Series" valor={t.series} icono="layers" color={colores.calorias} />
          <Stat etiqueta="Ejerc." valor={t.ejercicios} icono="barbell" color={colores.agua} />
        </View>
        <Boton titulo="Listo" onPress={() => volverAtras()} style={{ alignSelf: 'stretch', marginTop: espacio.xl }} />
      </Pantalla>
    );
  }

  const avance = vm.totales.series ? vm.totales.hechas / vm.totales.series : 0;
  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <Pantalla
        etiqueta={`${vm.sesion.nombreDia} · En vivo`}
        titulo={vm.sesion.enfoque}
        derecha={
          <Pressable onPress={salir} style={estilos.cerrar} accessibilityLabel="Salir">
            <Icono nombre="close" tam={22} />
          </Pressable>
        }
      >
        <View style={estilos.reloj}>
          <View>
            <Text style={tipo.etiqueta}>Tiempo</Text>
            <Text style={[tipo.numero, { marginTop: 2 }]}>{formatoReloj(vm.transcurridoSeg)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={tipo.etiqueta}>Series</Text>
            <Text style={[tipo.numero, { marginTop: 2, color: colores.primario }]}>
              {vm.totales.hechas}
              <Text style={{ color: colores.textoSuave, fontSize: 18 }}>/{vm.totales.series}</Text>
            </Text>
          </View>
        </View>
        <BarraProgreso valor={avance} style={{ marginBottom: espacio.md }} />
        {vm.yaHechaHoy ? (
          <Aviso tipo="info" mensaje="Ya completaste esta sesión hoy. Si la terminas otra vez, se guardará como un entrenamiento adicional." />
        ) : null}
        <Text style={[tipo.suave, { fontSize: 13, marginBottom: espacio.md }]}>
          Toca la siguiente serie al terminarla: el descanso empieza solo.
        </Text>

        {vm.sesion.ejercicios.map((e) => (
          <Ejercicio key={e.id} e={e} hechas={vm.hechas[e.id] ?? 0} marcar={vm.marcarSerie} />
        ))}

        <AvisoError mensaje={vm.error} />
        <Boton titulo="Terminar y guardar" icono="flag" onPress={vm.terminar} cargando={vm.guardando} style={{ marginBottom: 90 }} />
      </Pantalla>

      {vm.descanso ? (
        <View style={estilos.descansoContenedor}>
          <Descanso descanso={vm.descanso} ajustar={vm.ajustarDescanso} saltar={vm.saltarDescanso} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cerrar: { width: 44, height: 44, borderRadius: 14, backgroundColor: colores.tarjeta, alignItems: 'center', justifyContent: 'center' },
  reloj: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  series: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, gap: 8 },
  serie: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colores.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serieHecha: { backgroundColor: colores.primario, borderColor: colores.primario },
  serieSiguiente: { borderColor: colores.primario, borderStyle: 'dashed' },
  serieTexto: { fontSize: 16, fontWeight: '800', color: colores.textoSuave },
  descansoContenedor: { position: 'absolute', left: 12, right: 12, bottom: 24 },
  descanso: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.primario,
    borderRadius: radio.lg,
    padding: espacio.md,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  descansoReloj: { fontSize: 40, fontWeight: '900', color: colores.sobrePrimario, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  descansoBoton: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  descansoBotonTexto: { fontWeight: '900', color: colores.sobrePrimario, fontSize: 14 },
  final: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.lg },
  trofeo: {
    width: 104,
    height: 104,
    borderRadius: 34,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espacio.lg,
    transform: [{ rotate: '-6deg' }],
  },
});
