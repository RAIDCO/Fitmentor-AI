// Fuente de datos local basada en AsyncStorage.
// Simula las colecciones de MongoDB: usuarios, perfiles, chats, rutinas, progreso,
// membresías, hidratación y nutrición.
import AsyncStorage from '@react-native-async-storage/async-storage';

// En la versión web cada ambiente (desarrollo, pruebas, preproducción) comparte dominio,
// así que sus datos se separan con un prefijo. En el APK no hay ambiente y se usa '@fitmentor'.
const AMBIENTE = process.env.EXPO_PUBLIC_AMBIENTE;
const PREFIJO = AMBIENTE && AMBIENTE !== 'local' ? `@fitmentor-${AMBIENTE}` : '@fitmentor';

const CLAVES = {
  usuarios: `${PREFIJO}/usuarios`,
  perfiles: `${PREFIJO}/perfiles`,
  sesion: `${PREFIJO}/sesion`,
  chats: `${PREFIJO}/chats`,
  rutinas: `${PREFIJO}/rutinas`,
  progreso: `${PREFIJO}/progreso`,
  membresias: `${PREFIJO}/membresias`,
  agua: `${PREFIJO}/agua`,
  nutricion: `${PREFIJO}/nutricion`,
  intentos: `${PREFIJO}/intentos`,
};

// Colecciones guardadas como mapa { idUsuario: datos }.
const POR_USUARIO = ['perfiles', 'chats', 'rutinas', 'progreso', 'membresias', 'agua', 'nutricion'];

// Si el contenido guardado está dañado, se regresa el valor inicial en lugar de romper la app.
async function leer(clave, valorInicial) {
  try {
    const texto = await AsyncStorage.getItem(clave);
    if (!texto) return valorInicial;
    const valor = JSON.parse(texto);
    return valor ?? valorInicial;
  } catch {
    return valorInicial;
  }
}

async function escribir(clave, valor) {
  await AsyncStorage.setItem(clave, JSON.stringify(valor));
}

// Escrituras en serie: evita que dos guardados simultáneos (p. ej. toques rápidos) se pisen.
let cola = Promise.resolve();
function enSerie(tarea) {
  const resultado = cola.then(tarea, tarea);
  cola = resultado.catch(() => {});
  return resultado;
}

async function leerDeUsuario(clave, idUsuario, valorInicial) {
  const mapa = await leer(clave, {});
  return mapa && typeof mapa === 'object' && mapa[idUsuario] != null ? mapa[idUsuario] : valorInicial;
}

function escribirDeUsuario(clave, idUsuario, valor) {
  return enSerie(async () => {
    const mapa = await leer(clave, {});
    mapa[idUsuario] = valor;
    await escribir(clave, mapa);
  });
}

export const LocalDataSource = {
  obtenerUsuarios: async () => {
    const lista = await leer(CLAVES.usuarios, []);
    return Array.isArray(lista) ? lista : [];
  },
  guardarUsuarios: (lista) => enSerie(() => escribir(CLAVES.usuarios, lista)),

  obtenerPerfiles: () => leer(CLAVES.perfiles, {}),
  guardarPerfiles: (mapa) => enSerie(() => escribir(CLAVES.perfiles, mapa)),

  obtenerSesion: () => leer(CLAVES.sesion, null),
  guardarSesion: (sesion) => enSerie(() => escribir(CLAVES.sesion, sesion)),
  borrarSesion: () => enSerie(() => AsyncStorage.removeItem(CLAVES.sesion)),

  obtenerChat: async (idUsuario) => {
    const lista = await leerDeUsuario(CLAVES.chats, idUsuario, []);
    return Array.isArray(lista) ? lista : [];
  },
  guardarChat: (idUsuario, mensajes) => escribirDeUsuario(CLAVES.chats, idUsuario, mensajes),

  obtenerRutinas: (idUsuario) => leerDeUsuario(CLAVES.rutinas, idUsuario, { actual: null, historial: [] }),
  guardarRutinas: (idUsuario, estado) => escribirDeUsuario(CLAVES.rutinas, idUsuario, estado),

  obtenerProgreso: (idUsuario) => leerDeUsuario(CLAVES.progreso, idUsuario, { entrenamientos: [], medidas: [] }),
  guardarProgreso: (idUsuario, progreso) => escribirDeUsuario(CLAVES.progreso, idUsuario, progreso),

  obtenerMembresia: (idUsuario) => leerDeUsuario(CLAVES.membresias, idUsuario, null),
  guardarMembresia: (idUsuario, membresia) => escribirDeUsuario(CLAVES.membresias, idUsuario, membresia),

  // { 'AAAA-MM-DD': vasos }
  obtenerAgua: (idUsuario) => leerDeUsuario(CLAVES.agua, idUsuario, {}),
  guardarAgua: (idUsuario, registro) => escribirDeUsuario(CLAVES.agua, idUsuario, registro),

  obtenerNutricion: (idUsuario) => leerDeUsuario(CLAVES.nutricion, idUsuario, null),
  guardarNutricion: (idUsuario, datos) => escribirDeUsuario(CLAVES.nutricion, idUsuario, datos),

  // Intentos fallidos de inicio de sesión por correo: { correo: { fallos, bloqueadoHasta } }.
  obtenerIntentos: () => leer(CLAVES.intentos, {}),
  guardarIntentos: (mapa) => enSerie(() => escribir(CLAVES.intentos, mapa)),

  // Elimina todos los datos asociados a un usuario (baja de cuenta).
  borrarDatosDeUsuario: (idUsuario) =>
    enSerie(async () => {
      for (const nombre of POR_USUARIO) {
        const mapa = await leer(CLAVES[nombre], {});
        if (mapa && typeof mapa === 'object' && idUsuario in mapa) {
          delete mapa[idUsuario];
          await escribir(CLAVES[nombre], mapa);
        }
      }
    }),
};
