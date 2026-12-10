# Imagen de la API de FitMentor IA.
# Se construye desde la raíz del repositorio porque reutiliza las reglas de src/domain.
#   docker build -f api/Dockerfile -t fitmentor-api .
FROM node:22-alpine AS dependencias
WORKDIR /app/api
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
LABEL org.opencontainers.image.source=https://github.com/RAIDCO/Fitmentor-AI
ENV NODE_ENV=production PUERTO=3000
WORKDIR /app
COPY --from=dependencias /app/api/node_modules ./api/node_modules
COPY api/package.json ./api/
COPY api/src ./api/src
COPY src/domain ./src/domain
# El dominio usa módulos ES.
RUN echo '{"type":"module"}' > ./src/package.json
USER node
WORKDIR /app/api
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:3000/salud || exit 1
CMD ["node", "--import", "./src/instrumentacion.js", "src/servidor.js"]
