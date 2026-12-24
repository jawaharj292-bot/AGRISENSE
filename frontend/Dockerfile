# Stage 1: Build React + Vite production bundle
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite embeds VITE_* variables at build time (provided by Railway during build)
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# Stage 2: Serve static files via Nginx
FROM nginx:1.27-alpine

# Copy template so nginx entrypoint substitutes only ${PORT} at container startup
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Railway injects PORT dynamically
ENV PORT=80
ENV NGINX_ENVSUBST_FILTER=PORT

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
