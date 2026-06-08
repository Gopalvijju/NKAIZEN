# ── NKAIZEN Frontend — Production Dockerfile ──────────────────────────────────
# Two stages:
#   1. builder  — Node 22 Alpine, runs ng build --configuration=production
#   2. runner   — Nginx Alpine, serves the static dist/ over HTTPS via Fly.io

# ── Stage 1: Angular build ────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .

# Production build — outputs to dist/frontend/browser (Angular 17+)
RUN npx ng build --configuration=production

# ── Stage 2: Nginx static server ─────────────────────────────────────────────
FROM nginx:1.27-alpine AS runner

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Custom config: serve SPA, proxy /api/ to backend
COPY nginx.conf /etc/nginx/conf.d/app.conf

# Copy built assets
COPY --from=builder /app/dist/nkaizen/browser /usr/share/nginx/html

# Nginx runs on port 8080 to match Fly.io internal_port
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
