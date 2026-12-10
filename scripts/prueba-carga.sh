#!/usr/bin/env bash
# Levanta la API con su monitoreo y ejecuta la prueba de carga (k6).
#   scripts/prueba-carga.sh          prueba completa (~4.5 min)
#   CORTA=1 scripts/prueba-carga.sh  prueba corta (~1 min, la usa el pipeline)
set -euo pipefail
docker compose up -d --build api prometheus
for i in $(seq 1 30); do curl -fs http://localhost:3000/salud >/dev/null && break; sleep 2; done
curl -fsS http://localhost:3000/salud; echo
docker compose --profile carga run --rm ${CORTA:+-e CORTA=1} k6
