// Vista: estado de la membresía del cliente e información del gimnasio (HU09).
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AvisoError, Icono, Pantalla, Seccion, Tarjeta } from '../components/ui';
import { useMembresiaViewModel } from '../viewmodels/useMembresiaViewModel';
import { GIMNASIO } from '../domain/gimnasio';
import { fechaLegible } from '../domain/progreso';
import { colores, espacio, radio, tipo } from '../theme/colores';

const COLOR_ESTADO = { activa: '#6EE7B7', por_vencer: colores.acento, vencida: '#FCA5A5' };

export default function PantallaMembresia() {
  const { cargando, error, membresia, plan, estado } = useMembresiaViewModel();

  return (
    <Pantalla volver titulo="Mi membresía">
      {cargando ? <ActivityIndicator color={colores.primario} style={{ marginTop: espacio.xl }} /> : null}
      <AvisoError mensaje={error} />
      {membresia && plan ? (
        <View style={estilos.credencial}>
          <View style={estilos.credencialFila}>
            <Text style={[tipo.etiqueta, { color: colores.primarioClaro }]}>{GIMNASIO.nombre}</Text>
            <View style={[estilos.estado, { backgroundColor: COLOR_ESTADO[estado.estado] }]}>
              <Text style={estilos.estadoTexto}>{estado.etiqueta.toUpperCase()}</Text>
            </View>
          </View>
          <Text style={estilos.plan}>Plan {plan.nombre}</Text>
          <Text style={[tipo.suave, { marginTop: 2, color: colores.primarioClaro }]}>
            ${plan.precio} por {plan.periodo}
          </Text>
          <View style={[estilos.credencialFila, { marginTop: espacio.lg }]}>
            <View>
              <Text style={[tipo.etiqueta, { color: colores.primarioClaro }]}>Desde</Text>
              <Text style={estilos.fecha}>{fechaLegible(membresia.inicio)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[tipo.etiqueta, { color: colores.primarioClaro }]}>Renueva</Text>
              <Text style={estilos.fecha}>{fechaLegible(estado.renovacion)}</Text>
            </View>
          </View>
          {estado.estado !== 'vencida' ? (
            <Text style={[tipo.suave, { fontSize: 13, marginTop: espacio.md, color: colores.blanco }]}>
              Faltan <Text style={{ color: colores.acento, fontWeight: '800' }}>{estado.diasRestantes} día(s)</Text> para tu renovación.
            </Text>
          ) : null}
          <View style={estilos.franja} />
        </View>
      ) : null}
      {plan ? <Text style={[tipo.suave, { marginBottom: espacio.sm }]}>{plan.incluye}</Text> : null}

      <Seccion titulo="Horario" />
      <Tarjeta>
        {GIMNASIO.horarios.map((h, i) => (
          <View key={h.dias} style={[estilos.horario, i > 0 && { borderTopWidth: 1, borderTopColor: colores.borde }]}>
            <Text style={tipo.cuerpo}>{h.dias}</Text>
            <Text style={[tipo.cuerpo, { fontWeight: '800' }]}>{h.horas}</Text>
          </View>
        ))}
      </Tarjeta>

      <Seccion titulo="Reglamento" />
      <Tarjeta>
        {GIMNASIO.reglas.map((r) => (
          <View key={r} style={estilos.regla}>
            <Icono nombre="checkmark-circle" tam={16} color={colores.primario} style={{ marginTop: 2, marginRight: 10 }} />
            <Text style={[tipo.cuerpo, { flex: 1, fontSize: 14 }]}>{r}</Text>
          </View>
        ))}
      </Tarjeta>

      <Seccion titulo="Otros planes" />
      {GIMNASIO.planes
        .filter((p) => p.id !== plan?.id)
        .map((p) => (
          <Tarjeta key={p.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={tipo.subtitulo}>{p.nombre}</Text>
              <Text style={[tipo.suave, { fontSize: 13 }]}>{p.incluye}</Text>
            </View>
            <Text style={[tipo.subtitulo, { color: colores.primario, marginLeft: 10 }]}>${p.precio}</Text>
          </Tarjeta>
        ))}
      <Text style={[tipo.suave, { fontSize: 13 }]}>Para cambiar de plan acude a recepción o llama al {GIMNASIO.telefono}.</Text>

      <Seccion titulo="Contacto" />
      <Tarjeta>
        {[
          ['location-outline', GIMNASIO.direccion],
          ['call-outline', GIMNASIO.telefono],
          ['mail-outline', GIMNASIO.correo],
        ].map(([icono, texto]) => (
          <View key={icono} style={estilos.regla}>
            <Icono nombre={icono} tam={17} color={colores.textoSuave} style={{ marginRight: 10 }} />
            <Text style={[tipo.cuerpo, { fontSize: 14 }]}>{texto}</Text>
          </View>
        ))}
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  credencial: {
    backgroundColor: colores.primario,
    borderRadius: radio.lg,
    padding: espacio.lg - 4,
    marginBottom: espacio.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colores.primarioOscuro,
  },
  credencialFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  estado: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  estadoTexto: { fontSize: 11, fontWeight: '900', color: colores.primarioProfundo, letterSpacing: 0.5 },
  plan: { fontSize: 32, fontWeight: '800', color: colores.blanco, letterSpacing: -1, marginTop: espacio.md },
  fecha: { fontSize: 16, fontWeight: '800', color: colores.blanco, marginTop: 4 },
  franja: { position: 'absolute', right: -40, top: -30, width: 120, height: 220, backgroundColor: colores.blanco, opacity: 0.08, transform: [{ rotate: '25deg' }] },
  horario: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  regla: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 },
});
