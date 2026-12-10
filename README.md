# FitMentor IA

App móvil (React Native + Expo) con asesor virtual para clientes de gimnasios y negocios de bienestar.
Proyecto integrador IDGS10B · UTNA.

[![CI/CD FitMentor IA](https://github.com/RAIDCO/fitmentor-ia/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/RAIDCO/fitmentor-ia/actions/workflows/ci-cd.yml)
[![Monitoreo de disponibilidad](https://github.com/RAIDCO/fitmentor-ia/actions/workflows/monitoreo.yml/badge.svg)](https://github.com/RAIDCO/fitmentor-ia/actions/workflows/monitoreo.yml)

| Ambiente | URL |
|---|---|
| Portal de ambientes | https://raidco.github.io/fitmentor-ia/ |
| Desarrollo | https://raidco.github.io/fitmentor-ia/desarrollo/ |
| Pruebas | https://raidco.github.io/fitmentor-ia/pruebas/ |
| Preproducción | https://raidco.github.io/fitmentor-ia/preproduccion/ |
| APK | [Releases](https://github.com/RAIDCO/fitmentor-ia/releases) |

## Funcionalidad

| Historia | Descripción |
|---|---|
| HU01 | Registro e inicio de sesión con sesión persistente, bloqueo tras 5 intentos fallidos |
| HU02 | Perfil y objetivo: objetivo, nivel, días disponibles, datos físicos y limitaciones |
| HU03 | Asesor virtual: horarios, planes y reglas del gimnasio; estrategia alternativa sin conexión |
| HU04 | Rutina sugerida según el perfil, filtrando ejercicios por limitación física, con historial |
| HU06 | Registro de entrenamientos y medidas con historial, edición y eliminación |
| HU07 | Resumen de progreso y gráficas |
| HU09 | Mi membresía: plan, estado, renovación y reglamento |
| HU10 | Filtro de seguridad: ante dolor o lesión no se dan ejercicios y se recomienda un profesional |

Extras: entrenamiento en vivo, calculadora de calorías, IMC, 1RM, temporizador de intervalos, hidratación y logros.

## Arquitectura

```
App móvil / web (Expo Router)          API (Node.js + Express)           Observabilidad
┌──────────────────────────┐   HTTP    ┌─────────────────────────┐      ┌──────────────────┐
│ Vistas  (src/app)        │ ────────► │ /v1/asesor/mensaje      │ ───► │ Prometheus       │ métricas
│ ViewModels (MVVM)        │           │ /v1/rutinas/generar     │      │ Alertmanager     │ alarmas
│ Repositorios ─► API o    │           │ /v1/salud/calorias      │ ───► │ Loki             │ logs
│   almacenamiento local   │           │ /salud   /metrics       │ ───► │ Jaeger           │ trazas
│ Dominio (src/domain) ◄───┼── mismo ──┤ Dominio (src/domain)    │      │ Grafana          │ tablero
└──────────────────────────┘  código   └─────────────────────────┘      └──────────────────┘
```

- **MVVM + Repository + Singleton + Observer.** Las reglas de negocio viven en `src/domain` (funciones puras)
  y las comparten la app y la API.
- **Modo local.** El APK funciona sin servidor (`MODO_LOCAL = true`, datos en AsyncStorage).
  Si se define `EXPO_PUBLIC_API_URL`, el asesor consulta primero la API y, si falla o tarda más de 8 s,
  responde con la estrategia alternativa local y lo avisa al cliente (HU03).

## Tecnologías

React Native 0.88 · Expo SDK 58 · Expo Router · AsyncStorage · Node.js 22 · Express · prom-client · pino ·
OpenTelemetry · Docker Compose · Prometheus · Alertmanager · Blackbox exporter · Grafana · Loki · Jaeger · k6 ·
GitHub Actions · GitHub Pages · GitHub Container Registry · Gradle.

## Cómo ejecutar

```bash
npm install
npx expo start            # app (Expo Go, emulador o navegador con "w")
npm test                  # 50 pruebas de reglas de negocio
```

API y monitoreo (requiere Docker):

```bash
docker compose up -d --build
```

| Servicio | URL |
|---|---|
| API | http://localhost:3000/salud |
| Grafana (tablero "FitMentor IA · Monitoreo") | http://localhost:3001 |
| Prometheus | http://localhost:9090 |
| Alertmanager | http://localhost:9093 |
| Jaeger (trazas) | http://localhost:16686 |

Para que la app use la API: `EXPO_PUBLIC_API_URL=http://localhost:3000/v1 npx expo start --web`.

Prueba de carga: `scripts/prueba-carga.sh` (o `CORTA=1 scripts/prueba-carga.sh`).

Inyección de fallas para probar las alarmas:

```bash
curl -X POST localhost:3000/admin/caos -H "Content-Type: application/json" -d '{"tasaFallos":0.3,"latenciaMs":400}'
curl -X POST localhost:3000/admin/caos -H "Content-Type: application/json" -d '{"tasaFallos":0,"latenciaMs":0}'
```

## Pipeline (GitHub Actions)

```
push/PR ─► Pruebas ─► Compilación ─► Desarrollo ─► Pruebas (humo + integración + carga) ─► Preproducción ─► APK
           50 + 10     Android,        GitHub         GitHub Pages + API en Docker            GitHub Pages     GitHub
           pruebas     web, Docker     Pages          + k6 con umbrales del SLO               + imagen GHCR    Releases
```

- `develop` despliega hasta el ambiente de pruebas; `main` llega hasta preproducción y genera el APK.
- `.github/workflows/monitoreo.yml` sondea los ambientes cada 30 min y abre un issue `alarma` si alguno cae.
- Scripts de despliegue en `scripts/`.

## SLO

| SLI | SLO |
|---|---|
| Peticiones de la API sin error 5xx | ≥ 99.5 % |
| Respuestas del asesor en menos de 300 ms | ≥ 99 % (p95 < 300 ms) |
| Disponibilidad de la sonda `/salud` y de los ambientes web | ≥ 99.5 % |

Reglas y alarmas: `monitoreo/prometheus/reglas/slo.yml`.

## Estructura

```
src/app            pantallas (Expo Router)
src/viewmodels     lógica de presentación (MVVM)
src/data           ApiClient, repositorios y almacenamiento local
src/domain         reglas de negocio puras (compartidas con la API)
tests/             pruebas de la app (node --test)
api/               API Express instrumentada + pruebas de integración
monitoreo/         Prometheus, Alertmanager, Grafana, Loki, Blackbox
pruebas-carga/     prueba de carga y estrés (k6)
scripts/           scripts de despliegue y pruebas de humo
android/           proyecto nativo de Android
.github/workflows  pipeline CI/CD y monitoreo programado
```
