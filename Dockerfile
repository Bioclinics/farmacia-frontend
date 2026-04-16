# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm ci

# Copiar código fuente
COPY . .

# Build del proyecto (genera la carpeta dist)
RUN npm run build

# Stage 2: Runtime con Nginx
FROM nginx:alpine

# Instalar bash para debugging (opcional, puedes remover si quieres imagen más ligera)
RUN apk add --no-cache bash

# Copiar configuración de Nginx personalizada
COPY nginx.conf /etc/nginx/nginx.conf

# Copiar archivos compilados desde el stage de build
COPY --from=builder /app/dist /usr/share/nginx/html

# Exponer puerto
EXPOSE 5173

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:5173/ || exit 1

# Comando por defecto
CMD ["nginx", "-g", "daemon off;"]