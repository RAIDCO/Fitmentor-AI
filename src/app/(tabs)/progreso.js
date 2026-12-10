// Vista: registro de entrenamientos y medidas (HU06) con estadísticas y gráficas (HU07).
import { useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  AvisoError,
  AvisoExito,
  Boton,
  CampoTexto,
  Casilla,
  GraficaBarras,
  Hoja,
  Icono,
  Insignia,
  Opcion,
  Pantalla,
  Seccion,
  Segmentado,
  SelectorFecha,
  Stat,
  Tarjeta,
  confirmar,
} from '../../components/ui';
import { useProgresoViewModel } from '../../viewmodels/useProgresoViewModel';
import { fechaLegible } from '../../domain/progreso';
import { formatoReloj } from '../../domain/intervalos';
import { colores, espacio, radio, tipo } from '../../theme/colores';

const POR_PAGINA = 15;
const conSigno = (n, unidad) => (n == null ? 'Sin cambios aún' : `${n > 0 ? '+' : ''}${n} ${unidad} desde el inicio`);

function Registro({ icono, color, fondo, titulo, detalle, extra, onPress, editando }) {
  return (
    <Tarjeta style={[estilos.registro, editando && { borderWidth: 1.5, borderColor: colores.primario }]} onPress={onPress} accessibilityLabel={`${titulo}. ${detalle}. Toca para ver detalles`}>
      <Insignia icono={icono} color={color} fondo={fondo} tam={40} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={estilos.registroTitulo} numberOfLines={1}>{titulo}</Text>
        <Text style={estilos.registroDetalle} numberOfLines={1}>{detalle}</Text>
        {extra ? <Text style={[estilos.registroDetalle, { color: colores.primario, fontWeight: '600' }]}>{extra}</Text> : null}
      </View>
      <Icono nombre="chevron-forward" tam={18} color={colores.textoTenue} />
    </Tarjeta>
  );
}

function Fila({ icono, etiqueta, valor }) {
  return (
    <View style={estilos.detalleFila}>
      <Icono nombre={icono} tam={18} color={colores.primario} style={{ marginRight: 10, marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={tipo.etiqueta}>{etiqueta}</Text>
        <Text style={[tipo.cuerpo, { marginTop: 2 }]}>{valor}</Text>
      </View>
    </View>
  );
}

export default function PantallaProgreso() {
  const vm = useProgresoViewModel();
  const scroll = useRef(null);
  const [grafica, setGrafica] = useState('semanas');
  const [yFormulario, setYFormulario] = useState(0);
  const [detalle, setDetalle] = useState(null); // { tipo, registro }
  const [visibles, setVisibles] = useState(POR_PAGINA);

  if (vm.cargando) {
    return (
      <Pantalla titulo="Progreso" scroll={false}>
        <ActivityIndicator style={{ flex: 1 }} color={colores.primario} />
      </Pantalla>
    );
  }

  function confirmarEliminar(tipoRegistro, id) {
    confirmar({
      titulo: tipoRegistro === 'entrenamiento' ? 'Eliminar entrenamiento' : 'Eliminar medidas',
      mensaje: '¿Seguro que quieres eliminar este registro? Esta acción no se puede deshacer.',
      aceptar: 'Eliminar',
      destructivo: true,
      alAceptar: () => {
        setDetalle(null);
        vm.eliminar(tipoRegistro, id);
      },
    });
  }

  function editar(tipoRegistro, registro) {
    setDetalle(null);
    vm.editar(tipoRegistro, registro);
    scroll.current?.scrollTo({ y: Math.max(0, yFormulario - 8), animated: true });
  }

  function cambiarPestana(p) {
    vm.cambiarPestana(p);
    setVisibles(POR_PAGINA);
  }

  const esEntreno = vm.pestana === 'entrenamiento';
  const editando = esEntreno ? Boolean(vm.entreno.id) : Boolean(vm.medida.id);
  const { resumen, graficas } = vm;
  const datosGrafica = graficas[grafica];
  const lista = esEntreno ? vm.entrenamientos : vm.medidas;

  return (
    <Pantalla
      titulo="Progreso"
      subtitulo="Registra tus entrenamientos y medidas."
      refScroll={scroll}
      refreshControl={<RefreshControl refreshing={vm.actualizando} onRefresh={vm.recargar} colors={[colores.primario]} tintColor={colores.primario} />}
    >
      <Text style={[tipo.etiqueta, { marginBottom: 8 }]}>Tus estadísticas</Text>
      <View style={estilos.stats}>
        <Stat etiqueta="Entrenamientos" valor={resumen.totalEntrenamientos} icono="barbell" color={colores.primario} detalle={`${resumen.entrenamientosSemana} en los últimos 7 días`} />
        <Stat etiqueta="Racha" valor={graficas.racha} unidad="sem" icono="flame" color={colores.calorias} detalle={`${graficas.minutos} min guiados`} />
      </View>
      <View style={estilos.stats}>
        <Stat etiqueta="Peso" valor={resumen.pesoActual ?? '—'} unidad={resumen.pesoActual != null ? 'kg' : ''} icono="body" color={colores.agua} detalle={conSigno(resumen.cambioPeso, 'kg')} />
        <Stat etiqueta="Cintura" valor={resumen.cinturaActual ?? '—'} unidad={resumen.cinturaActual != null ? 'cm' : ''} icono="resize" color={colores.morado} detalle={conSigno(resumen.cambioCintura, 'cm')} />
      </View>

      <Tarjeta>
        <View style={estilos.fila}>
          <Opcion etiqueta="Entrenos/semana" activa={grafica === 'semanas'} onPress={() => setGrafica('semanas')} />
          <Opcion etiqueta="Peso" activa={grafica === 'peso'} onPress={() => setGrafica('peso')} />
          <Opcion etiqueta="Cintura" activa={grafica === 'cintura'} onPress={() => setGrafica('cintura')} />
        </View>
        {datosGrafica.length < 2 && grafica !== 'semanas' ? (
          <Text style={[tipo.suave, { paddingVertical: espacio.lg, textAlign: 'center' }]}>
            Registra al menos 2 medidas para ver tu tendencia.
          </Text>
        ) : (
          <GraficaBarras
            datos={datosGrafica}
            color={grafica === 'semanas' ? colores.primario : grafica === 'peso' ? colores.agua : colores.morado}
            minimo={grafica === 'semanas' ? 0 : Math.floor(Math.min(...datosGrafica.map((d) => d.valor)) * 0.97)}
          />
        )}
      </Tarjeta>

      <View onLayout={(e) => setYFormulario(e.nativeEvent.layout.y)}>
        <Seccion titulo={editando ? 'Editar registro' : 'Nuevo registro'} />
        <Segmentado
          opciones={[
            { id: 'entrenamiento', etiqueta: 'Entrenamiento' },
            { id: 'medida', etiqueta: 'Medidas corporales' },
          ]}
          valor={vm.pestana}
          onChange={cambiarPestana}
        />

        <Tarjeta>
          <AvisoError mensaje={vm.errorGeneral} />
          <AvisoExito mensaje={vm.mensaje} />

          {esEntreno ? (
            <>
              <SelectorFecha etiqueta="Fecha del entrenamiento" valor={vm.entreno.fecha} hoy={vm.hoy} onChange={vm.cambiarEntreno('fecha')} error={vm.errores.fecha} />
              <Text style={estilos.etiqueta}>Sesión de rutina realizada</Text>
              {!vm.hayRutina ? <Text style={estilos.nota}>Aún no tienes rutina: usa "Sesión libre" y marca tus ejercicios.</Text> : null}
              <View style={estilos.fila}>
                {vm.sesiones.map((s) => (
                  <Opcion key={s.id} etiqueta={s.nombre} activa={vm.entreno.sesionId === s.id} onPress={() => vm.elegirSesion(s)} />
                ))}
              </View>
              {vm.errores.sesion ? <Text style={estilos.error}>{vm.errores.sesion}</Text> : null}

              {vm.opcionesEjercicio.length > 0 ? (
                <>
                  <Text style={[estilos.etiqueta, { marginTop: espacio.sm }]}>
                    Ejercicios completados ({vm.entreno.ejercicios.length}/{vm.opcionesEjercicio.length})
                  </Text>
                  {vm.opcionesEjercicio.map((nombre) => (
                    <Casilla key={nombre} etiqueta={nombre} marcada={vm.entreno.ejercicios.includes(nombre)} onPress={() => vm.alternarEjercicio(nombre)} />
                  ))}
                </>
              ) : null}
              {vm.errores.ejercicios ? <Text style={estilos.error}>{vm.errores.ejercicios}</Text> : null}

              <Boton titulo={editando ? 'Guardar cambios' : 'Guardar entrenamiento'} icono="checkmark" onPress={vm.guardarEntreno} cargando={vm.guardando} />
            </>
          ) : (
            <>
              <SelectorFecha etiqueta="Fecha de la medición" valor={vm.medida.fecha} hoy={vm.hoy} onChange={vm.cambiarMedida('fecha')} error={vm.errores.fecha} />
              <View style={{ flexDirection: 'row', gap: espacio.sm }}>
                <View style={{ flex: 1 }}>
                  <CampoTexto etiqueta="Peso" sufijo="kg" placeholder="30 - 250" keyboardType="decimal-pad" maxLength={7} value={vm.medida.peso} onChangeText={vm.cambiarMedida('peso')} error={vm.errores.peso} />
                </View>
                <View style={{ flex: 1 }}>
                  <CampoTexto etiqueta="Cintura" sufijo="cm" placeholder="40 - 200" keyboardType="decimal-pad" maxLength={7} value={vm.medida.cintura} onChangeText={vm.cambiarMedida('cintura')} error={vm.errores.cintura} />
                </View>
              </View>
              <Text style={estilos.nota}>Acepta punto o coma decimal. Peso de 30 a 250 kg y cintura de 40 a 200 cm.</Text>
              <Boton titulo={editando ? 'Guardar cambios' : 'Guardar medidas'} icono="checkmark" onPress={vm.guardarMedida} cargando={vm.guardando} />
            </>
          )}
          {editando ? <Boton titulo="Cancelar edición" variante="secundario" onPress={vm.cancelarEdicion} /> : null}
        </Tarjeta>
      </View>

      <Seccion titulo={esEntreno ? 'Historial de entrenamientos' : 'Historial de medidas'} />
      {lista.length > 0 ? <Text style={[tipo.suave, { fontSize: 12, marginTop: -6, marginBottom: 8 }]}>Del más reciente al más antiguo · toca un registro para ver sus detalles.</Text> : null}
      {lista.length === 0 ? (
        <Text style={tipo.suave}>{esEntreno ? 'Todavía no registras entrenamientos.' : 'Todavía no registras medidas.'}</Text>
      ) : esEntreno ? (
        vm.entrenamientos.slice(0, visibles).map((e) => (
          <Registro
            key={e.id}
            icono={e.duracionSeg ? 'stopwatch' : 'barbell'}
            color={colores.primario}
            fondo={colores.primarioSuave}
            titulo={`${fechaLegible(e.fecha)} · ${e.sesion}`}
            detalle={`${e.ejercicios.length} ejercicio(s): ${e.ejercicios.join(', ')}`}
            extra={e.duracionSeg ? `Guiado · ${formatoReloj(e.duracionSeg)} · ${e.series} series` : null}
            editando={vm.entreno.id === e.id}
            onPress={() => setDetalle({ tipo: 'entrenamiento', registro: e })}
          />
        ))
      ) : (
        vm.medidas.slice(0, visibles).map((m) => (
          <Registro
            key={m.id}
            icono="body"
            color={colores.agua}
            fondo={colores.aguaSuave}
            titulo={fechaLegible(m.fecha)}
            detalle={[m.peso != null ? `Peso: ${m.peso} kg` : null, m.cintura != null ? `Cintura: ${m.cintura} cm` : null].filter(Boolean).join(' · ')}
            editando={vm.medida.id === m.id}
            onPress={() => setDetalle({ tipo: 'medida', registro: m })}
          />
        ))
      )}
      {lista.length > visibles ? (
        <Boton titulo={`Ver más (${lista.length - visibles} restantes)`} variante="suave" onPress={() => setVisibles((v) => v + POR_PAGINA)} />
      ) : null}

      <Hoja
        visible={Boolean(detalle)}
        onClose={() => setDetalle(null)}
        titulo={detalle?.tipo === 'medida' ? 'Detalle de medidas' : 'Detalle del entrenamiento'}
      >
        {detalle?.tipo === 'entrenamiento' ? (
          <>
            <Fila icono="calendar-outline" etiqueta="Fecha" valor={fechaLegible(detalle.registro.fecha)} />
            <Fila icono="barbell-outline" etiqueta="Sesión de rutina" valor={detalle.registro.sesion} />
            {detalle.registro.duracionSeg ? (
              <Fila icono="stopwatch-outline" etiqueta="Modo guiado" valor={`${formatoReloj(detalle.registro.duracionSeg)} · ${detalle.registro.series} series`} />
            ) : null}
            <Text style={[tipo.etiqueta, { marginTop: 4, marginBottom: 6 }]}>Ejercicios completados ({detalle.registro.ejercicios.length})</Text>
            {detalle.registro.ejercicios.map((n) => (
              <View key={n} style={estilos.detalleEjercicio}>
                <Icono nombre="checkmark-circle" tam={17} color={colores.primario} style={{ marginRight: 8 }} />
                <Text style={tipo.cuerpo}>{n}</Text>
              </View>
            ))}
          </>
        ) : detalle ? (
          <>
            <Fila icono="calendar-outline" etiqueta="Fecha" valor={fechaLegible(detalle.registro.fecha)} />
            <Fila icono="body-outline" etiqueta="Peso" valor={detalle.registro.peso != null ? `${detalle.registro.peso} kg` : 'No registrado'} />
            <Fila icono="resize-outline" etiqueta="Cintura" valor={detalle.registro.cintura != null ? `${detalle.registro.cintura} cm` : 'No registrada'} />
          </>
        ) : null}
        {detalle ? (
          <View style={{ flexDirection: 'row', gap: espacio.sm, marginTop: espacio.md }}>
            <Boton titulo="Editar" icono="create-outline" variante="secundario" onPress={() => editar(detalle.tipo, detalle.registro)} style={{ flex: 1 }} />
            <Boton titulo="Eliminar" icono="trash-outline" variante="peligro" onPress={() => confirmarEliminar(detalle.tipo, detalle.registro.id)} style={{ flex: 1 }} />
          </View>
        ) : null}
      </Hoja>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  stats: { flexDirection: 'row', gap: espacio.md - 4, marginBottom: espacio.md - 4 },
  fila: { flexDirection: 'row', flexWrap: 'wrap' },
  etiqueta: { fontSize: 14, fontWeight: '700', color: colores.texto, marginBottom: 8 },
  nota: { fontSize: 12, color: colores.textoSuave, marginBottom: espacio.sm },
  error: { color: colores.error, fontSize: 13, marginTop: 2, marginBottom: 4 },
  registro: { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 8 },
  registroTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto },
  registroDetalle: { fontSize: 12, color: colores.textoSuave, marginTop: 2 },
  detalleFila: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colores.borde },
  detalleEjercicio: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, backgroundColor: colores.fondo, borderRadius: radio.sm, marginBottom: 4 },
});
