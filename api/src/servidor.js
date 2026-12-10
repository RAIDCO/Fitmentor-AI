// Punto de entrada de la API.
import { crearApp } from './app.js';
import { registro } from './registro.js';

const PUERTO = Number(process.env.PUERTO || process.env.PORT || 3000);
const servidor = crearApp().listen(PUERTO, () => {
  registro.info({ puerto: PUERTO, ambiente: process.env.AMBIENTE || 'desarrollo' }, 'FitMentor API iniciada');
});

// Apagado ordenado: termina las peticiones en curso antes de salir.
function apagar(senal) {
  registro.info({ senal }, 'apagando FitMentor API');
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));
