#!/usr/bin/env bash
# Prueba de humo de un ambiente web desplegado: responde 200, sirve la app y la versión esperada.
#   scripts/prueba-humo.sh <url-del-ambiente> [commit-esperado]
set -euo pipefail
URL="${1:?Uso: prueba-humo.sh <url> [commit]}"
ESPERADO="${2:-}"

for intento in $(seq 1 20); do
  # GitHub Pages tarda unos segundos en publicar: se reintenta hasta ver la versión nueva.
  if INFO="$(curl -fsS --max-time 10 "${URL%/}/version.json?t=$(date +%s)")"; then
    if [ -z "$ESPERADO" ] || echo "$INFO" | grep -q "\"commit\":\"$ESPERADO\""; then break; fi
  fi
  echo "Esperando la publicación ($intento/20)..."; sleep 15
  [ "$intento" = 20 ] && { echo "La versión esperada no se publicó a tiempo." >&2; exit 1; }
done
echo "version.json: $INFO"

CODIGO="$(curl -s -o /tmp/pagina.html -w '%{http_code} %{time_total}' "$URL")"
echo "Página principal: HTTP ${CODIGO% *} en ${CODIGO#* } s"
[ "${CODIGO% *}" = 200 ] || { echo "La página no respondió 200" >&2; exit 1; }
grep -q '_expo/static/js' /tmp/pagina.html || { echo "La página no contiene el paquete de la app" >&2; exit 1; }

# Ruta profunda (la resuelve 404.html y la app la enruta).
PROFUNDA="$(curl -s -o /dev/null -w '%{http_code}' "${URL%/}/login")"
echo "Ruta profunda /login: HTTP $PROFUNDA (GitHub Pages responde 404 con la app)"
echo "Prueba de humo superada: $URL"
