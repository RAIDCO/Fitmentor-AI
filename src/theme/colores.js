// Paleta y medidas compartidas por todas las pantallas.
// Identidad FitMentor IA (documentada en el reporte del 2do parcial): verde azulado
// #0E7C66 como color principal y ámbar como acento, sobre fondos claros.
// Se agregan tonos de apoyo para calorías, hidratación y estados.
export const colores = {
  fondo: '#F3F6F5',
  tarjeta: '#FFFFFF',
  tarjetaAlta: '#EDF2F0',
  borde: '#DCE3E0',
  texto: '#0F172A',
  textoSuave: '#5B6472',
  textoTenue: '#97A1AC',

  primario: '#0E7C66',
  primarioOscuro: '#0A5C4C',
  primarioProfundo: '#073F35',
  primarioSuave: '#E3F2EE',
  primarioClaro: '#BFE3D9',
  sobrePrimario: '#FFFFFF', // texto encima del color principal o de tonos fuertes

  acento: '#F59E0B', // ámbar de la marca ("IA" del logotipo)
  acentoSuave: '#FEF3DC',
  calorias: '#E8590C',
  caloriasSuave: '#FDEBDD',
  agua: '#0284C7',
  aguaSuave: '#E0F2FE',
  morado: '#6D4ED8',
  moradoSuave: '#EEE9FD',

  aviso: '#B45309',
  avisoSuave: '#FEF3DC',
  error: '#C62828',
  errorSuave: '#FDECEA',
  exito: '#0E7C66',
  blanco: '#FFFFFF',
  sombra: '#0A2E27',
};

export const espacio = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radio = { sm: 10, md: 16, lg: 24, xl: 32 };

// Sombra suave para tarjetas (Android usa elevation).
export const sombra = {
  shadowColor: colores.sombra,
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const tipo = {
  display: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: colores.texto },
  titulo: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colores.texto },
  subtitulo: { fontSize: 17, fontWeight: '700', color: colores.texto },
  cuerpo: { fontSize: 15, color: colores.texto, lineHeight: 21 },
  suave: { fontSize: 14, color: colores.textoSuave, lineHeight: 20 },
  etiqueta: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', color: colores.textoSuave },
  numero: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colores.texto, fontVariant: ['tabular-nums'] },
};
