// Componentes de interfaz reutilizables (identidad verde azulado FitMentor).
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, espacio, radio, sombra, tipo } from '../theme/colores';

export function Icono({ nombre, tam = 20, color = colores.texto, style }) {
  return <Ionicons name={nombre} size={tam} color={color} style={style} />;
}

// Diálogo de confirmación: Alert nativo en el teléfono y confirm() en la versión web
// (en web Alert.alert no muestra botones).
export function confirmar({ titulo, mensaje, aceptar = 'Aceptar', cancelar = 'Cancelar', destructivo = false, alAceptar }) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (typeof window !== 'undefined' && window.confirm(`${titulo}\n\n${mensaje}`)) alAceptar?.();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: cancelar, style: 'cancel' },
    { text: aceptar, style: destructivo ? 'destructive' : 'default', onPress: alAceptar },
  ]);
}

export function volverAtras() {
  if (router.canGoBack()) router.back();
  else router.replace('/inicio');
}

// Contenedor de pantalla: área segura, encabezado propio y scroll.
export function Pantalla({ titulo, subtitulo, etiqueta, volver, derecha, scroll = true, children, refScroll, contenidoStyle, alVolver, refreshControl }) {
  const cuerpo = scroll ? (
    <ScrollView
      ref={refScroll}
      contentContainerStyle={[estilos.pantallaContenido, contenidoStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contenidoStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={estilos.pantalla} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {titulo || volver ? (
          <View style={estilos.encabezado}>
            {volver ? (
              <Pressable
                onPress={alVolver ?? volverAtras}
                hitSlop={12}
                style={estilos.botonVolver}
                accessibilityRole="button"
                accessibilityLabel="Regresar"
              >
                <Icono nombre="chevron-back" tam={22} color={colores.primario} />
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }}>
              {etiqueta ? <Text style={[tipo.etiqueta, { color: colores.primario }]}>{etiqueta}</Text> : null}
              {titulo ? (
                <Text
                  style={[volver ? tipo.titulo : tipo.display, titulo.length > 20 && !volver && { fontSize: 26, lineHeight: 30 }]}
                  numberOfLines={2}
                  accessibilityRole="header"
                >
                  {titulo}
                </Text>
              ) : null}
              {subtitulo ? <Text style={[tipo.suave, { marginTop: 2 }]}>{subtitulo}</Text> : null}
            </View>
            {derecha}
          </View>
        ) : null}
        {cuerpo}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Campo de texto con etiqueta, mensaje de error debajo, sufijo de unidad y
// opción de mostrar/ocultar la contraseña.
export function CampoTexto({ etiqueta, error, sufijo, contrasena, ayuda, contador, refInput, style, maxLength, value, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={estilos.campo}>
      {etiqueta ? <Text style={estilos.etiquetaCampo}>{etiqueta}</Text> : null}
      <View style={[estilos.input, error && estilos.inputError]}>
        <TextInput
          ref={refInput}
          placeholderTextColor={colores.textoTenue}
          selectionColor={colores.primario}
          secureTextEntry={contrasena && !visible}
          autoCorrect={contrasena ? false : props.autoCorrect}
          autoCapitalize={contrasena ? 'none' : props.autoCapitalize}
          maxLength={maxLength}
          value={value}
          accessibilityLabel={etiqueta}
          {...props}
          style={[estilos.inputTexto, style]}
        />
        {sufijo ? <Text style={estilos.sufijo}>{sufijo}</Text> : null}
        {contrasena ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Icono nombre={visible ? 'eye-off-outline' : 'eye-outline'} tam={20} color={colores.textoSuave} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={estilos.filaError}>
          <Icono nombre="alert-circle" tam={14} color={colores.error} style={{ marginRight: 5, marginTop: 1 }} />
          <Text style={estilos.textoError}>{error}</Text>
        </View>
      ) : ayuda || (contador && maxLength) ? (
        <View style={estilos.filaAyuda}>
          <Text style={[estilos.textoAyuda, { flex: 1 }]}>{ayuda ?? ''}</Text>
          {contador && maxLength ? <Text style={[estilos.textoAyuda, { marginLeft: 10 }]}>{(value ?? '').length}/{maxLength}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const NIVELES_FUERZA = [
  { etiqueta: 'Muy débil', color: colores.error },
  { etiqueta: 'Débil', color: colores.calorias },
  { etiqueta: 'Aceptable', color: colores.acento },
  { etiqueta: 'Buena', color: colores.primario },
  { etiqueta: 'Excelente', color: colores.primarioOscuro },
];

export function IndicadorFuerza({ nivel, visible }) {
  if (!visible) return null;
  const n = NIVELES_FUERZA[nivel] ?? NIVELES_FUERZA[0];
  return (
    <View style={{ marginTop: -8, marginBottom: espacio.md }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < Math.max(1, nivel) ? n.color : colores.borde }} />
        ))}
      </View>
      <Text style={[estilos.textoAyuda, { color: n.color, marginTop: 4 }]}>Seguridad de la contraseña: {n.etiqueta}</Text>
    </View>
  );
}

const VARIANTES = {
  primario: { fondo: colores.primario, texto: colores.blanco, borde: colores.primario },
  secundario: { fondo: colores.tarjeta, texto: colores.primario, borde: colores.primario },
  suave: { fondo: colores.primarioSuave, texto: colores.primarioOscuro, borde: colores.primarioSuave },
  peligro: { fondo: colores.errorSuave, texto: colores.error, borde: colores.errorSuave },
  claro: { fondo: colores.blanco, texto: colores.primarioOscuro, borde: colores.blanco },
};

export function Boton({ titulo, onPress, cargando, variante = 'primario', disabled, icono, compacto, style }) {
  const v = VARIANTES[variante] ?? VARIANTES.primario;
  return (
    <Pressable
      onPress={onPress}
      disabled={cargando || disabled}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: Boolean(cargando || disabled), busy: Boolean(cargando) }}
      style={({ pressed }) => [
        estilos.boton,
        compacto && estilos.botonCompacto,
        { backgroundColor: v.fondo, borderColor: v.borde },
        variante === 'primario' && !disabled && estilos.botonSombra,
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={v.texto} />
      ) : (
        <View style={estilos.botonFila}>
          {icono ? <Icono nombre={icono} tam={compacto ? 16 : 19} color={v.texto} style={{ marginRight: 8 }} /> : null}
          <Text style={[estilos.botonTexto, compacto && { fontSize: 14 }, { color: v.texto }]}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Opcion({ etiqueta, activa, onPress, compacta, icono, disabled, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(activa), disabled: Boolean(disabled) }}
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [
        estilos.opcion,
        compacta && estilos.opcionCompacta,
        activa && estilos.opcionActiva,
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {icono ? <Icono nombre={icono} tam={15} color={activa ? colores.blanco : colores.primario} style={{ marginRight: 6 }} /> : null}
      <Text style={[estilos.opcionTexto, activa && { color: colores.blanco, fontWeight: '700' }]}>{etiqueta}</Text>
    </Pressable>
  );
}

export function Segmentado({ opciones, valor, onChange }) {
  return (
    <View style={estilos.segmentado} accessibilityRole="tablist">
      {opciones.map((o) => {
        const activo = o.id === valor;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            style={[estilos.segmento, activo && estilos.segmentoActivo]}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
          >
            <Text style={[estilos.segmentoTexto, activo && { color: colores.blanco }]}>{o.etiqueta}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Casilla({ etiqueta, detalle, marcada, onPress }) {
  return (
    <Pressable onPress={onPress} style={estilos.casilla} accessibilityRole="checkbox" accessibilityState={{ checked: marcada }} accessibilityLabel={etiqueta}>
      <View style={[estilos.casillaCaja, marcada && estilos.casillaMarcada]}>
        {marcada ? <Icono nombre="checkmark" tam={16} color={colores.blanco} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilos.casillaTexto}>{etiqueta}</Text>
        {detalle ? <Text style={estilos.casillaDetalle}>{detalle}</Text> : null}
      </View>
    </Pressable>
  );
}

const TIPOS_AVISO = {
  error: { fondo: colores.errorSuave, color: colores.error, icono: 'alert-circle' },
  exito: { fondo: colores.primarioSuave, color: colores.primarioOscuro, icono: 'checkmark-circle' },
  aviso: { fondo: colores.avisoSuave, color: colores.aviso, icono: 'warning' },
  info: { fondo: colores.aguaSuave, color: colores.agua, icono: 'information-circle' },
};

export function Aviso({ mensaje, tipo: t = 'info', style }) {
  if (!mensaje) return null;
  const a = TIPOS_AVISO[t];
  return (
    <View style={[estilos.aviso, { backgroundColor: a.fondo }, style]} accessibilityLiveRegion="polite">
      <Icono nombre={a.icono} tam={18} color={a.color} style={{ marginRight: 10, marginTop: 1 }} />
      <Text style={[estilos.avisoTexto, { color: a.color }]}>{mensaje}</Text>
    </View>
  );
}

export const AvisoError = ({ mensaje }) => <Aviso mensaje={mensaje} tipo="error" />;
export const AvisoExito = ({ mensaje }) => <Aviso mensaje={mensaje} tipo="exito" />;

export function Tarjeta({ children, style, onPress, accessibilityLabel }) {
  const base = [estilos.tarjeta, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...base, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function Seccion({ titulo, accion, onAccion, style }) {
  return (
    <View style={[estilos.seccion, style]}>
      <Text style={tipo.subtitulo} accessibilityRole="header">{titulo}</Text>
      {accion ? (
        <Pressable onPress={onAccion} hitSlop={10} accessibilityRole="button">
          <Text style={estilos.seccionAccion}>{accion}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Ícono dentro de un cuadro de color, usado en tarjetas y listas.
export function Insignia({ icono, color = colores.primario, fondo = colores.primarioSuave, tam = 40 }) {
  return (
    <View style={{ width: tam, height: tam, borderRadius: tam / 3, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
      <Icono nombre={icono} tam={tam * 0.5} color={color} />
    </View>
  );
}

export function Stat({ etiqueta, valor, unidad, detalle, color = colores.texto, icono, style }) {
  return (
    <View style={[estilos.stat, style]} accessible accessibilityLabel={`${etiqueta}: ${valor} ${unidad ?? ''}. ${detalle ?? ''}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {icono ? <Icono nombre={icono} tam={13} color={color === colores.texto ? colores.textoSuave : color} style={{ marginRight: 5 }} /> : null}
        <Text style={tipo.etiqueta} numberOfLines={1}>{etiqueta}</Text>
      </View>
      <Text style={[tipo.numero, { fontSize: 24, color, marginTop: 6 }]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
        {unidad ? <Text style={estilos.statUnidad}> {unidad}</Text> : null}
      </Text>
      {detalle ? <Text style={estilos.statDetalle} numberOfLines={2}>{detalle}</Text> : null}
    </View>
  );
}

export function BarraProgreso({ valor, color = colores.primario, alto = 8, fondo = colores.tarjetaAlta, style }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(valor) ? valor : 0));
  return (
    <View style={[{ height: alto, borderRadius: alto, backgroundColor: fondo, overflow: 'hidden' }, style]}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: alto, backgroundColor: color }} />
    </View>
  );
}

// Gráfica de barras sencilla hecha con Views (sin dependencias nativas).
export function GraficaBarras({ datos, color = colores.primario, alto = 120, formato = (v) => String(v), minimo }) {
  const valores = datos.map((d) => d.valor ?? 0);
  const max = Math.max(...valores, 1);
  const base = minimo ?? 0;
  const rango = Math.max(max - base, 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: alto + 36 }} accessible accessibilityLabel={`Gráfica: ${datos.map((d) => `${d.etiqueta} ${d.valor ?? 0}`).join(', ')}`}>
      {datos.map((d, i) => {
        const v = d.valor ?? 0;
        const h = v ? Math.max(6, ((v - base) / rango) * alto) : 3;
        const ultimo = i === datos.length - 1;
        return (
          <View key={`${d.etiqueta}-${i}`} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[estilos.graficaValor, ultimo && { color, fontWeight: '800' }]} numberOfLines={1}>
              {v ? formato(v) : ''}
            </Text>
            <View
              style={{
                width: '58%',
                height: h,
                borderRadius: 6,
                backgroundColor: v ? color : colores.tarjetaAlta,
                opacity: ultimo || !v ? 1 : 0.45,
              }}
            />
            <Text style={estilos.graficaEtiqueta} numberOfLines={1}>{d.etiqueta}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function Vacio({ icono, titulo, texto, children }) {
  return (
    <View style={estilos.vacio}>
      <Insignia icono={icono} tam={56} />
      <Text style={[tipo.subtitulo, { marginTop: espacio.md, textAlign: 'center' }]}>{titulo}</Text>
      {texto ? <Text style={[tipo.suave, { textAlign: 'center', marginTop: 4 }]}>{texto}</Text> : null}
      {children}
    </View>
  );
}

// Logotipo "FM" documentado en el reporte, con la barra ámbar de la marca.
export function LogoMarca({ tam = 64, invertido }) {
  return (
    <View
      style={[
        estilos.logoIcono,
        { width: tam, height: tam, borderRadius: tam * 0.28, backgroundColor: invertido ? colores.blanco : colores.primario },
      ]}
    >
      <Text style={[estilos.logoIconoTexto, { fontSize: tam * 0.36, color: invertido ? colores.primario : colores.blanco }]}>FM</Text>
      <View style={{ width: tam * 0.22, height: Math.max(3, tam * 0.05), borderRadius: 4, backgroundColor: colores.acento, marginTop: tam * 0.02 }} />
    </View>
  );
}

export function Logo({ grande }) {
  return (
    <View style={estilos.logo}>
      <LogoMarca tam={grande ? 76 : 64} />
      <Text style={estilos.logoTexto}>
        FitMentor <Text style={{ color: colores.acento }}>IA</Text>
      </Text>
    </View>
  );
}

// Hoja inferior modal (detalle de registros, confirmaciones con contenido).
export function Hoja({ visible, onClose, titulo, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={estilos.hojaFondo} onPress={onClose} accessibilityLabel="Cerrar" />
      <View style={[estilos.hoja, { paddingBottom: Math.max(insets.bottom, espacio.md) + 4 }]}>
        <View style={estilos.hojaAsa} />
        <View style={estilos.hojaCabecera}>
          <Text style={[tipo.subtitulo, { flex: 1 }]} accessibilityRole="header">{titulo}</Text>
          <Pressable onPress={onClose} hitSlop={10} style={estilos.hojaCerrar} accessibilityRole="button" accessibilityLabel="Cerrar">
            <Icono nombre="close" tam={20} color={colores.textoSuave} />
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Selector de fecha con calendario (sin dependencias nativas).
// ---------------------------------------------------------------------------
const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const dos = (n) => String(n).padStart(2, '0');
const aTexto = (a, m, d) => `${a}-${dos(m + 1)}-${dos(d)}`;

function textoFecha(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor ?? '')) return null;
  const [a, m, d] = valor.split('-').map(Number);
  return `${d} ${MESES_CORTOS[m - 1]} ${a}`;
}

export function SelectorFecha({ etiqueta = 'Fecha', valor, onChange, hoy, error }) {
  const [abierto, setAbierto] = useState(false);
  const base = /^\d{4}-\d{2}-\d{2}$/.test(valor ?? '') ? valor : hoy;
  const [mes, setMes] = useState(() => ({ a: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 }));

  function abrir() {
    const b = /^\d{4}-\d{2}-\d{2}$/.test(valor ?? '') ? valor : hoy;
    setMes({ a: Number(b.slice(0, 4)), m: Number(b.slice(5, 7)) - 1 });
    setAbierto(true);
  }

  function moverMes(delta) {
    setMes(({ a, m }) => {
      const f = new Date(a, m + delta, 1);
      return { a: f.getFullYear(), m: f.getMonth() };
    });
  }

  function elegir(fecha) {
    onChange(fecha);
    setAbierto(false);
  }

  const primerDia = (new Date(mes.a, mes.m, 1).getDay() + 6) % 7; // lunes = 0
  const diasMes = new Date(mes.a, mes.m + 1, 0).getDate();
  const celdas = [...Array(primerDia).fill(null), ...Array.from({ length: diasMes }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  const ayer = (() => {
    const [a, m, d] = hoy.split('-').map(Number);
    const f = new Date(a, m - 1, d - 1);
    return aTexto(f.getFullYear(), f.getMonth(), f.getDate());
  })();

  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiquetaCampo}>{etiqueta}</Text>
      <Pressable
        onPress={abrir}
        style={({ pressed }) => [estilos.input, estilos.inputFecha, error && estilos.inputError, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${textoFecha(valor) ?? 'sin seleccionar'}. Toca para elegir`}
      >
        <Icono nombre="calendar-outline" tam={20} color={colores.primario} style={{ marginRight: 10 }} />
        <Text style={[estilos.inputTexto, { paddingVertical: 0 }, !textoFecha(valor) && { color: colores.textoTenue }]}>
          {textoFecha(valor) ?? 'Selecciona la fecha'}
          {valor === hoy ? '  ·  Hoy' : valor === ayer ? '  ·  Ayer' : ''}
        </Text>
        <Icono nombre="chevron-down" tam={18} color={colores.textoSuave} />
      </Pressable>
      {error ? (
        <View style={estilos.filaError}>
          <Icono nombre="alert-circle" tam={14} color={colores.error} style={{ marginRight: 5, marginTop: 1 }} />
          <Text style={estilos.textoError}>{error}</Text>
        </View>
      ) : null}

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)} statusBarTranslucent>
        <Pressable style={estilos.calFondo} onPress={() => setAbierto(false)}>
          <Pressable style={estilos.calCaja} onPress={() => {}}>
            <View style={estilos.calCabecera}>
              <Pressable onPress={() => moverMes(-1)} hitSlop={10} style={estilos.calFlecha} accessibilityLabel="Mes anterior">
                <Icono nombre="chevron-back" tam={20} color={colores.primario} />
              </Pressable>
              <Text style={tipo.subtitulo}>
                {MESES_LARGOS[mes.m]} {mes.a}
              </Text>
              <Pressable onPress={() => moverMes(1)} hitSlop={10} style={estilos.calFlecha} accessibilityLabel="Mes siguiente">
                <Icono nombre="chevron-forward" tam={20} color={colores.primario} />
              </Pressable>
            </View>
            <View style={estilos.calFila}>
              {DIAS_SEMANA.map((d) => (
                <Text key={d} style={estilos.calDiaSemana}>{d}</Text>
              ))}
            </View>
            {Array.from({ length: celdas.length / 7 }, (_, fila) => (
              <View key={fila} style={estilos.calFila}>
                {celdas.slice(fila * 7, fila * 7 + 7).map((d, i) => {
                  if (!d) return <View key={i} style={estilos.calCelda} />;
                  const fecha = aTexto(mes.a, mes.m, d);
                  const elegido = fecha === valor;
                  const esHoy = fecha === hoy;
                  const futura = fecha > hoy;
                  return (
                    <Pressable
                      key={i}
                      onPress={() => elegir(fecha)}
                      style={[estilos.calCelda, esHoy && estilos.calHoy, elegido && estilos.calElegido]}
                      accessibilityRole="button"
                      accessibilityLabel={`${d} de ${MESES_LARGOS[mes.m]}${futura ? ', fecha futura' : ''}`}
                    >
                      <Text
                        style={[
                          estilos.calNumero,
                          futura && { color: colores.textoTenue, textDecorationLine: 'line-through' },
                          esHoy && { color: colores.primario, fontWeight: '800' },
                          elegido && { color: colores.blanco, textDecorationLine: 'none' },
                        ]}
                      >
                        {d}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <Text style={estilos.calNota}>Las fechas tachadas son futuras y no se pueden registrar.</Text>
            <View style={{ flexDirection: 'row', gap: espacio.sm, marginTop: espacio.sm }}>
              <Boton titulo="Ayer" variante="suave" compacto onPress={() => elegir(ayer)} style={{ flex: 1 }} />
              <Boton titulo="Hoy" compacto onPress={() => elegir(hoy)} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  pantallaContenido: { paddingHorizontal: espacio.md + 4, paddingBottom: espacio.xl + 8 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: espacio.md + 4,
    paddingTop: espacio.sm,
    paddingBottom: espacio.md,
  },
  botonVolver: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colores.tarjeta,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: espacio.md - 4,
    ...sombra,
  },
  campo: { marginBottom: espacio.md },
  etiquetaCampo: { fontSize: 14, fontWeight: '700', color: colores.texto, marginBottom: 7 },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.tarjeta,
    borderWidth: 1.2,
    borderColor: colores.borde,
    borderRadius: radio.sm + 2,
    paddingHorizontal: 14,
  },
  inputFecha: { paddingVertical: 13 },
  inputTexto: { flex: 1, minWidth: 0, paddingVertical: 13, fontSize: 16, color: colores.texto },
  sufijo: { color: colores.textoSuave, fontSize: 14, fontWeight: '700', marginLeft: 6 },
  inputError: { borderColor: colores.error, backgroundColor: '#FFFBFB' },
  filaError: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 },
  textoError: { flex: 1, color: colores.error, fontSize: 13, lineHeight: 18 },
  filaAyuda: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  textoAyuda: { fontSize: 12, color: colores.textoSuave },
  boton: {
    borderRadius: radio.sm + 4,
    borderWidth: 1.5,
    paddingVertical: 15,
    paddingHorizontal: espacio.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: espacio.sm,
    minHeight: 52,
  },
  botonSombra: { shadowColor: colores.primario, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  botonCompacto: { paddingVertical: 10, minHeight: 42, borderRadius: radio.sm + 2, marginTop: 0 },
  botonFila: { flexDirection: 'row', alignItems: 'center' },
  botonTexto: { fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: colores.borde,
    backgroundColor: colores.tarjeta,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 15,
    marginRight: espacio.sm,
    marginBottom: espacio.sm,
    minHeight: 40,
  },
  opcionCompacta: { width: 42, height: 42, paddingHorizontal: 0, paddingVertical: 0, justifyContent: 'center' },
  opcionActiva: { backgroundColor: colores.primario, borderColor: colores.primario },
  opcionTexto: { fontSize: 14, color: colores.texto, fontWeight: '500' },
  segmentado: { flexDirection: 'row', backgroundColor: colores.tarjetaAlta, borderRadius: radio.md, padding: 4, marginBottom: espacio.md },
  segmento: { flex: 1, paddingVertical: 10, borderRadius: radio.sm + 2, alignItems: 'center' },
  segmentoActivo: { backgroundColor: colores.primario, ...sombra },
  segmentoTexto: { color: colores.textoSuave, fontWeight: '700', fontSize: 14 },
  casilla: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, minHeight: 44 },
  casillaCaja: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.tarjeta,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  casillaMarcada: { backgroundColor: colores.primario, borderColor: colores.primario },
  casillaTexto: { fontSize: 15, color: colores.texto, fontWeight: '500' },
  casillaDetalle: { fontSize: 12, color: colores.textoSuave, marginTop: 2 },
  aviso: { flexDirection: 'row', borderRadius: radio.sm + 2, padding: 12, marginBottom: espacio.md },
  avisoTexto: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  tarjeta: {
    backgroundColor: colores.tarjeta,
    borderRadius: radio.lg - 6,
    padding: espacio.md,
    marginBottom: espacio.md - 4,
    ...sombra,
  },
  seccion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: espacio.lg - 4, marginBottom: espacio.md - 4 },
  seccionAccion: { color: colores.primario, fontWeight: '700', fontSize: 14 },
  stat: { flex: 1, backgroundColor: colores.tarjeta, borderRadius: radio.md, padding: 14, ...sombra },
  statUnidad: { fontSize: 13, fontWeight: '700', color: colores.textoSuave, letterSpacing: 0 },
  statDetalle: { fontSize: 12, color: colores.textoSuave, marginTop: 4 },
  graficaValor: { fontSize: 10, fontWeight: '700', color: colores.textoSuave, marginBottom: 4 },
  graficaEtiqueta: { fontSize: 10, color: colores.textoSuave, marginTop: 6, fontWeight: '600' },
  vacio: { alignItems: 'center', paddingVertical: espacio.xl, paddingHorizontal: espacio.lg },
  logo: { alignItems: 'center', marginBottom: espacio.lg },
  logoIcono: { alignItems: 'center', justifyContent: 'center', marginBottom: espacio.md - 4, ...sombra },
  logoIconoTexto: { fontWeight: '900', letterSpacing: -0.5 },
  logoTexto: { fontSize: 26, fontWeight: '800', color: colores.texto, letterSpacing: -0.4 },
  hojaFondo: { flex: 1, backgroundColor: 'rgba(7,30,25,0.45)' },
  hoja: {
    backgroundColor: colores.tarjeta,
    borderTopLeftRadius: radio.lg,
    borderTopRightRadius: radio.lg,
    paddingHorizontal: espacio.md + 4,
    paddingTop: 8,
  },
  hojaAsa: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colores.borde, marginBottom: 10 },
  hojaCabecera: { flexDirection: 'row', alignItems: 'center', marginBottom: espacio.md - 4 },
  hojaCerrar: { width: 34, height: 34, borderRadius: 12, backgroundColor: colores.tarjetaAlta, alignItems: 'center', justifyContent: 'center' },
  calFondo: { flex: 1, backgroundColor: 'rgba(7,30,25,0.45)', justifyContent: 'center', padding: espacio.lg },
  calCaja: { backgroundColor: colores.tarjeta, borderRadius: radio.lg, padding: espacio.md, ...sombra },
  calCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: espacio.sm },
  calFlecha: { width: 38, height: 38, borderRadius: 12, backgroundColor: colores.primarioSuave, alignItems: 'center', justifyContent: 'center' },
  calFila: { flexDirection: 'row' },
  calDiaSemana: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '800', color: colores.textoSuave, paddingVertical: 6 },
  calCelda: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12, margin: 1 },
  calHoy: { borderWidth: 1.5, borderColor: colores.primario },
  calElegido: { backgroundColor: colores.primario },
  calNumero: { fontSize: 15, color: colores.texto, fontWeight: '500' },
  calNota: { fontSize: 11, color: colores.textoSuave, textAlign: 'center', marginTop: 6 },
});
