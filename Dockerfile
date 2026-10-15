# syntax=docker/dockerfile:1

# ---- build stage -------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./

RUN --mount=type=cache,target=/root/.npm \
    i=0; \
    until npm ci \
        --prefer-offline --no-audit --no-fund \
        --fetch-timeout=30000 --fetch-retries=5 \
        --fetch-retry-mintimeout=5000 --fetch-retry-maxtimeout=60000 \
        --maxsockets=3; do \
      i=$((i+1)); \
      if [ "$i" -ge 15 ]; then echo "npm ci gagal setelah 15 percobaan"; exit 1; fi; \
      echo ">> npm ci percobaan ulang $i (paket yang sudah terunduh dipakai dari cache)"; \
      sleep 5; \
    done

COPY . .

ARG VITE_API_URL=http://localhost:8080/api/v1
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# ---- runtime stage -------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
    CMD wget -q --spider http://127.0.0.1/ || exit 1
