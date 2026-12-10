// Configuración dinámica de Expo: extiende app.json con valores por ambiente.
// EXPO_BASE_URL permite publicar la versión web en una subruta (p. ej. /Fitmentor-AI/pruebas)
// para tener los ambientes de desarrollo, pruebas y preproducción en GitHub Pages.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
  extra: {
    ...config.extra,
    ambiente: process.env.EXPO_PUBLIC_AMBIENTE || 'local',
  },
});
