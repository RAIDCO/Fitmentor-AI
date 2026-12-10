// Vista: rutina sugerida según el perfil (HU04), con modo en vivo e historial.
import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Aviso, Boton, Icono, Pantalla, Seccion, Tarjeta, Vacio, confirmar } from '../../components/ui';
import { useRutinaViewModel } from '../../viewmodels/useRutinaViewModel';
import { NIVELES, OBJETIVOS, etiquetaDe } from '../../domain/constantes';
import { EJERCICIOS } from '../../domain/ejercicios';
import { GRUPOS, MAX_HISTORIAL_RUTINAS, diaIdDeFecha, etiquetaZona, formatoDescanso, resumenSesion } from '../../domain/rutinas';
import { fechaLegible, fechaLocal } from '../../domain/progreso';
import { colores, espacio, radio, tipo } from '../../theme/colores';

function Ejercicio({ e, indice }) {
  const [abierto, setAbierto] = useState(false);
  const tecnica = EJERCICIOS.find((x) => x.id === e.id)?.tecnica;
  return (
    <Pressable
      onPress={() => tecnica && setAbierto((a) => !a)}
      style={estilos.ejercicio}
      accessibilityRole="button"
      accessibilityLabel={`${e.nombre}: ${e.series} series de ${e.repeticiones}, descanso ${formatoDescanso(e.descansoSeg)}`}
      accessibilityHint="Toca para ver la técnica"
    >
      <View style={estilos.indice}>
        <Text style={estilos.indiceTexto}>{indice}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilos.ejercicioNombre}>{e.nombre}</Text>
        <Text style={estilos.ejercicioGrupo}>{GRUPOS[e.grupo] ?? ''}</Text>
        <View style={estilos.chips}>
          <View style={estilos.chip}>
            <Text style={estilos.chipEtiqueta}>Series </Text>
            <Text style={estilos.chipTexto}>{e.series}</Text>
          </View>
          <View style={estilos.chip}>
            <Text style={estilos.chipEtiqueta}>Reps </Text>
            <Text style={estilos.chipTexto}>{e.repeticiones}</Text>
          </View>
          <View style={estilos.chip}>
            <Icono nombre="hourglass-outline" tam={12} color={colores.textoSuave} />
            <Text style={[estilos.chipTexto, { marginLeft: 4 }]}>{formatoDescanso(e.descansoSeg)}</Text>
          </View>
        </View>
        {abierto && tecnica ? (
          <View style={estilos.tecnica}>
            <Icono nombre="bulb-outline" tam={15} color={colores.primarioOscuro} style={{ marginRight: 6, marginTop: 1 }} />
            <Text style={estilos.tecnicaTexto}>{tecnica}</Text>
          </View>
        ) : null}
      </View>
      {tecnica ? <Icono nombre={abierto ? 'information-circle' : 'information-circle-outline'} tam={18} color={colores.primario} /> : null}
    </Pressable>
  );
}

function Sesion({ sesion, esHoy, hecha, abierta, alternar, enVivo }) {
  const r = resumenSesion(sesion);
  return (
    <Tarjeta style={[esHoy && { borderWidth: 1.5, borderColor: colores.primario }]}>
      <Pressable
        onPress={alternar}
        style={estilos.sesionCabecera}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityLabel={`${sesion.nombreDia}: ${sesion.enfoque}`}
      >
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[tipo.etiqueta, { color: esHoy ? colores.primario : colores.textoSuave }]}>{sesion.nombreDia}</Text>
            {esHoy ? (
              <View style={estilos.hoyBadge}>
                <Text style={estilos.hoyBadgeTexto}>HOY</Text>
              </View>
            ) : null}
            {hecha ? (
              <View style={estilos.hechaBadge}>
                <Icono nombre="checkmark-circle" tam={13} color={colores.primario} />
                <Text style={estilos.hechaBadgeTexto}>Completada hoy</Text>
              </View>
            ) : null}
          </View>
          <Text style={[tipo.subtitulo, { marginTop: 4 }]}>{sesion.enfoque}</Text>
          <Text style={[tipo.suave, { fontSize: 13, marginTop: 2 }]}>
            {sesion.ejercicios.length} ejercicios · {r.series} series · ~{r.minutos} min
          </Text>
        </View>
        <Icono nombre={abierta ? 'chevron-up' : 'chevron-down'} tam={20} color={colores.textoSuave} />
      </Pressable>
      {abierta ? (
        <View style={{ marginTop: espacio.sm }}>
          {sesion.ejercicios.map((e, i) => (
            <Ejercicio key={e.id} e={e} indice={i + 1} />
          ))}
          {enVivo ? (
            <Boton
              titulo={hecha ? 'Entrenar de nuevo' : 'Entrenar en vivo'}
              icono="play"
              variante={esHoy && !hecha ? 'primario' : 'suave'}
              onPress={() => router.push({ pathname: '/entrenar', params: { sesion: sesion.id } })}
              style={{ marginTop: espacio.md }}
            />
          ) : null}
        </View>
      ) : null}
    </Tarjeta>
  );
}

export default function PantallaRutina() {
  const vm = useRutinaViewModel();
  const hoy = diaIdDeFecha(fechaLocal());
  const [abiertas, setAbiertas] = useState({});
  const [historialAbierto, setHistorialAbierto] = useState(null);

  if (vm.cargando) {
    return (
      <Pantalla titulo="Mi rutina" scroll={false}>
        <ActivityIndicator style={{ flex: 1 }} color={colores.primario} />
      </Pantalla>
    );
  }

  if (!vm.perfilCompleto) {
    return (
      <Pantalla titulo="Mi rutina">
        <Vacio icono="person-circle" titulo="Completa tu perfil" texto="Necesitamos tu objetivo, tu nivel y los días que puedes entrenar.">
          <Boton titulo="Completar mi perfil" onPress={() => router.push('/perfil')} style={{ alignSelf: 'stretch', marginTop: espacio.lg }} />
        </Vacio>
      </Pantalla>
    );
  }

  const { rutina } = vm;

  // Pedir otra rutina es intencional: la actual pasa al historial.
  function pedirNueva() {
    if (vm.generando) return;
    confirmar({
      titulo: 'Generar nueva rutina',
      mensaje: 'Se creará otra sugerencia con tu perfil actual. Tu rutina actual se guardará en el historial.',
      aceptar: 'Generar',
      alAceptar: vm.nuevaSugerencia,
    });
  }

  function usarDelHistorial(r) {
    confirmar({
      titulo: 'Usar esta rutina',
      mensaje: 'Esta rutina volverá a ser tu rutina actual. La que tienes ahora pasará al historial.',
      aceptar: 'Usar rutina',
      alAceptar: () => {
        setHistorialAbierto(null);
        vm.restaurar(r.id);
      },
    });
  }
  // Por defecto se abre la sesión de hoy.
  const estaAbierta = (s) => abiertas[s.id] ?? s.dia === hoy;

  return (
    <Pantalla
      titulo="Mi rutina"
      subtitulo={rutina ? `${etiquetaDe(OBJETIVOS, rutina.objetivo)} · ${etiquetaDe(NIVELES, rutina.nivel)}` : undefined}
      derecha={
        <Pressable onPress={pedirNueva} disabled={vm.generando} style={estilos.botonNueva} accessibilityRole="button" accessibilityLabel="Generar nueva sugerencia">
          {vm.generando ? <ActivityIndicator color={colores.sobrePrimario} size="small" /> : <Icono nombre="shuffle" tam={20} color={colores.sobrePrimario} />}
        </Pressable>
      }
    >
      <Aviso mensaje={vm.error} tipo="error" />
      {vm.desactualizada ? <Aviso tipo="aviso" mensaje="Tu perfil cambió desde que se generó esta rutina. Toca ⇄ para una nueva sugerencia." /> : null}
      {rutina?.limitaciones.length > 0 ? (
        <Aviso
          tipo="info"
          mensaje={`Limitación considerada: ${rutina.limitaciones.map(etiquetaZona).join(', ')}. Excluimos los ejercicios no recomendados para esa zona.`}
        />
      ) : null}
      {vm.limitacionSinZona ? (
        <Aviso tipo="aviso" mensaje={`Registraste "${vm.textoLimitacion}". No identificamos una zona específica: consulta a un entrenador antes de entrenar.`} />
      ) : null}
      {rutina ? <Text style={[tipo.suave, { fontSize: 12, marginBottom: espacio.sm }]}>Toca un ejercicio para ver cómo se hace.</Text> : null}

      {rutina
        ? rutina.sesiones.map((s) => (
            <Sesion
              key={s.id}
              sesion={s}
              esHoy={s.dia === hoy}
              hecha={vm.hechaHoy(s)}
              abierta={estaAbierta(s)}
              enVivo
              alternar={() => setAbiertas((a) => ({ ...a, [s.id]: !estaAbierta(s) }))}
            />
          ))
        : null}

      <Boton titulo="Generar nueva sugerencia" icono="shuffle" variante="secundario" onPress={pedirNueva} cargando={vm.generando} />

      <Seccion titulo="Historial de rutinas" />
      {vm.historial.length === 0 ? (
        <Text style={tipo.suave}>Cuando pidas una nueva sugerencia, la rutina anterior se guardará aquí.</Text>
      ) : (
        <>
          <Text style={[tipo.suave, { fontSize: 12, marginBottom: espacio.sm }]}>
            {vm.historial.length} {vm.historial.length === 1 ? 'rutina anterior' : 'rutinas anteriores'} · se conservan las últimas {MAX_HISTORIAL_RUTINAS}.
          </Text>
          {vm.historial.map((r) => {
            const abierta = historialAbierto === r.id;
            const creada = new Date(r.creadaEn);
            const hora = creada.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            return (
              <Tarjeta key={r.id}>
                {/* Solo la cabecera es tocable: así los ejercicios no quedan anidados dentro de otro botón. */}
                <Pressable
                  onPress={() => setHistorialAbierto(abierta ? null : r.id)}
                  style={{ flexDirection: 'row', alignItems: 'center' }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: abierta }}
                  accessibilityLabel={`Rutina anterior: ${etiquetaDe(OBJETIVOS, r.objetivo)}, ${r.sesiones.length} sesiones`}
                >
                  <Icono nombre="time-outline" tam={18} color={colores.textoSuave} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[tipo.cuerpo, { fontWeight: '700' }]}>
                      {etiquetaDe(OBJETIVOS, r.objetivo)} · {etiquetaDe(NIVELES, r.nivel)}
                    </Text>
                    <Text style={[tipo.suave, { fontSize: 13 }]}>
                      {r.sesiones.length} sesiones · {fechaLegible(fechaLocal(creada))}, {hora}
                    </Text>
                  </View>
                  <Icono nombre={abierta ? 'chevron-up' : 'chevron-down'} tam={18} color={colores.textoSuave} />
                </Pressable>
                {abierta ? (
                  <>
                    {r.sesiones.map((s) => (
                      <View key={s.id} style={{ marginTop: espacio.md }}>
                        <Text style={[tipo.etiqueta, { color: colores.primario }]}>
                          {s.nombreDia} · {s.enfoque}
                        </Text>
                        {s.ejercicios.map((e, i) => (
                          <Ejercicio key={e.id} e={e} indice={i + 1} />
                        ))}
                      </View>
                    ))}
                    <Boton titulo="Usar esta rutina" icono="refresh" variante="suave" onPress={() => usarDelHistorial(r)} style={{ marginTop: espacio.md }} />
                  </>
                ) : null}
              </Tarjeta>
            );
          })}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  botonNueva: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sesionCabecera: { flexDirection: 'row', alignItems: 'center' },
  hoyBadge: { backgroundColor: colores.primario, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 8 },
  hoyBadgeTexto: { fontSize: 10, fontWeight: '900', color: colores.sobrePrimario },
  hechaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.primarioSuave,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  hechaBadgeTexto: { fontSize: 10, fontWeight: '800', color: colores.primarioOscuro, marginLeft: 3 },
  ejercicio: { flexDirection: 'row', paddingVertical: 12, borderTopWidth: 1, borderTopColor: colores.borde },
  indice: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colores.tarjetaAlta,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  indiceTexto: { color: colores.primario, fontWeight: '900', fontSize: 13 },
  ejercicioNombre: { fontSize: 15, fontWeight: '700', color: colores.texto },
  ejercicioGrupo: { fontSize: 12, color: colores.textoSuave, marginTop: 2 },
  chips: { flexDirection: 'row', marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.tarjetaAlta,
    borderRadius: radio.sm - 2,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginRight: 6,
  },
  chipTexto: { fontSize: 12, fontWeight: '800', color: colores.texto },
  chipEtiqueta: { fontSize: 12, color: colores.textoSuave },
  tecnica: { flexDirection: 'row', backgroundColor: colores.primarioSuave, borderRadius: radio.sm, padding: 10, marginTop: 10 },
  tecnicaTexto: { flex: 1, fontSize: 13, lineHeight: 19, color: colores.primarioOscuro },
});
