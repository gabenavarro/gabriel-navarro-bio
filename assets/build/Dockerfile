# =============================================================
# Unified Dockerfile for gabriel-navarro-bio (SvelteKit 3.0)
#
# Build a target with:
#   docker build --target dev  -t gnbio:dev  -f assets/build/Dockerfile .
#   docker build --target prod -t gnbio:prod -f assets/build/Dockerfile .
# =============================================================

# -------------------------------------------------------------
# STAGE 1: dev — Node 24 development environment
# -------------------------------------------------------------
FROM node:24-alpine AS dev

WORKDIR /app

RUN apk add --no-cache bash git curl github-cli

COPY package.json package-lock.json ./
RUN npm ci

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# -------------------------------------------------------------
# STAGE 2: builder — Build static SvelteKit output
# -------------------------------------------------------------
FROM dev AS builder

COPY vite.config.ts tsconfig.json ./
COPY src ./src
COPY static ./static
COPY assets/blogs ./assets/blogs

RUN npm run build

# -------------------------------------------------------------
# STAGE 3: prod — Minimal Nginx static runtime (default target)
# -------------------------------------------------------------
FROM nginx:1.27-alpine AS prod

COPY assets/build/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/build /usr/share/nginx/html

ENV PORT=80 \
    NGINX_ENVSUBST_FILTER="^PORT$"

EXPOSE 80
