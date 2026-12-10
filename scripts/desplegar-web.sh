#!/usr/bin/env bash
# Despliega la versión web de FitMentor IA en un ambiente de GitHub Pages.
#   scripts/desplegar-web.sh <desarrollo|pruebas|preproduccion>
# Cada ambiente vive en su propia carpeta de la rama gh-pages:
#   https://<usuario>.github.io/fitmentor-ia/<ambiente>/
set -euo pipefail

AMBIENTE="${1:?Uso: desplegar-web.sh <desarrollo|pruebas|preproduccion>}"
case "$AMBIENTE" in desarrollo|pruebas|preproduccion) ;; *) echo "Ambiente no válido: $AMBIENTE" >&2; exit 1 ;; esac

REPO_NOMBRE="${REPO_NOMBRE:-fitmentor-ia}"
SALIDA="dist-$AMBIENTE"
VERSION="$(node -p "require('./package.json').version")"
COMMIT="$(git rev-parse --short HEAD)"

echo "==> Compilando la versión web para '$AMBIENTE' (v$VERSION, $COMMIT)"
rm -rf "$SALIDA"
EXPO_BASE_URL="/$REPO_NOMBRE/$AMBIENTE" EXPO_PUBLIC_AMBIENTE="$AMBIENTE" \
  npx expo export --platform web --output-dir "$SALIDA"

# SPA en GitHub Pages: las rutas profundas (/pruebas/rutina) se resuelven con 404.html.
cp "$SALIDA/index.html" "$SALIDA/404.html"
# Información de la versión desplegada (la consultan las pruebas de humo y el monitoreo).
cat > "$SALIDA/version.json" <<JSON
{"app":"FitMentor IA","version":"$VERSION","commit":"$COMMIT","ambiente":"$AMBIENTE","desplegado":"$(date -u +%Y-%m-%dT%H:%M:%SZ)"}
JSON

echo "==> Publicando en la rama gh-pages/$AMBIENTE"
TRABAJO="$(mktemp -d)"
git fetch origin gh-pages --depth=1 2>/dev/null || true
if git show-ref --quiet refs/remotes/origin/gh-pages; then
  git worktree add -B gh-pages "$TRABAJO" origin/gh-pages
else
  git worktree add --detach "$TRABAJO"
  git -C "$TRABAJO" checkout --orphan gh-pages
  git -C "$TRABAJO" rm -rf . >/dev/null
fi

rm -rf "${TRABAJO:?}/$AMBIENTE"
cp -r "$SALIDA" "$TRABAJO/$AMBIENTE"
touch "$TRABAJO/.nojekyll" # GitHub Pages no debe ignorar la carpeta _expo
cp scripts/pagina-ambientes.html "$TRABAJO/index.html"

git -C "$TRABAJO" add -A
if git -C "$TRABAJO" diff --cached --quiet; then
  echo "Sin cambios que publicar."
else
  git -C "$TRABAJO" -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit -q -m "Despliegue $AMBIENTE: v$VERSION ($COMMIT)"
  git -C "$TRABAJO" push -q origin gh-pages
fi
git worktree remove --force "$TRABAJO"
echo "==> Listo: https://${GITHUB_REPOSITORY_OWNER:-raidco}.github.io/$REPO_NOMBRE/$AMBIENTE/" | tr '[:upper:]' '[:lower:]'
