# Dockerfile (para React)
# Etapa 1: Compilación
FROM node:20-alpine AS build

WORKDIR /app

# Copiar archivos de configuración y dependencias
COPY frontend/package.json frontend/yarn.lock* ./
# - network-timeout: yarn corta las descargas a los 30 s por defecto y paquetes
#   grandes como viem no llegan a tiempo en un droplet pequeño (ESOCKETTIMEDOUT).
# - network-concurrency: menos descargas en paralelo, más estables.
# - cache mount: la caché de yarn se conserva entre builds, así un reintento
#   no vuelve a descargarlo todo.
RUN --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --frozen-lockfile --network-timeout 600000 --network-concurrency 4

# Copiar el código fuente y compilar
COPY frontend/ .
ENV NODE_OPTIONS="--max-old-space-size=1536"
RUN yarn build

# Etapa 2: Servir con Nginx
FROM nginx:stable-alpine

# Copiar los archivos compilados desde la etapa anterior
COPY --from=build /app/dist /usr/share/nginx/html
# Si usas Create React App, la carpeta se llama 'build' en lugar de 'dist'

# Configuración simple de nginx
RUN echo 'server { \
    listen 80; \
    server_name _; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]