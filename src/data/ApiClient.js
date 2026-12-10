// ApiClient (patrón Singleton).
// Una sola instancia guarda la URL base y el token de sesión para toda la app.
// Mientras el backend (Node.js + Express + MongoDB) se termina en el Sprint 2,
// MODO_LOCAL = true hace que los repositorios usen el almacenamiento local.

// EXPO_PUBLIC_API_URL (opcional) apunta a la API de FitMentor (carpeta api/ del repositorio).
// Si está definida, el asesor virtual consulta primero al servidor y, si falla o tarda,
// usa la estrategia alternativa local (HU03). El APK de entrega no la define.
const URL_API = process.env.EXPO_PUBLIC_API_URL;
const URL_BASE = URL_API || 'https://api.fitmentor.example/v1';
export const MODO_LOCAL = true;
export const ASESOR_REMOTO = Boolean(URL_API);

class ApiClient {
  constructor() {
    if (ApiClient.instancia) return ApiClient.instancia;
    this.urlBase = URL_BASE;
    this.token = null;
    ApiClient.instancia = this;
  }

  setToken(token) {
    this.token = token;
  }

  async peticion(metodo, ruta, cuerpo) {
    const respuesta = await fetch(`${this.urlBase}${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(datos.mensaje || 'Error de comunicación con el servidor.');
    return datos;
  }

  post(ruta, cuerpo) {
    return this.peticion('POST', ruta, cuerpo);
  }

  get(ruta) {
    return this.peticion('GET', ruta);
  }

  put(ruta, cuerpo) {
    return this.peticion('PUT', ruta, cuerpo);
  }

  delete(ruta) {
    return this.peticion('DELETE', ruta);
  }
}

export default new ApiClient();
