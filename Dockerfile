# Atanor en Docker: se compila y se prueba con Node y se sirve con nginx en el puerto 8080.
#   docker compose up --build        → http://localhost:8090

# ---------- 1. Compilar y probar ----------
FROM node:22-alpine AS compilacion
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json vite.config.ts ./
COPY ["Gran Atanor", "Gran Atanor"]
COPY herramientas herramientas
COPY tests/unit tests/unit
# Si los tipos o las pruebas fallan, la imagen no se construye
RUN npm run typecheck && npm test && npm run build

# ---------- 2. Servir ----------
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilacion /app/dist /usr/share/nginx/html
EXPOSE 8080
# Dentro del contenedor nginx escucha en el 8080; afuera se publica en el 8090
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
