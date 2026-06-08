# ── NKAIZEN Backend — Production Dockerfile ───────────────────────────────────
# Multi-stage build: install deps in builder, copy only prod artifacts to runner.
# Node 22 Alpine keeps the image small (~150 MB) while matching CI.

# ── Stage 1: dependency install ───────────────────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app

# Copy manifests first for layer caching — rebuild deps only when lockfile changes
COPY package.json package-lock.json ./

RUN npm ci --omit=dev --ignore-scripts

# ── Stage 2: runtime ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

# Security: run as non-root
RUN addgroup -S nkaizen && adduser -S nkaizen -G nkaizen

WORKDIR /app

# Copy prod node_modules from builder stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY src ./src
COPY package.json ./

# Ownership
RUN chown -R nkaizen:nkaizen /app
USER nkaizen

# Fly.io default port
ENV PORT=8080
ENV NODE_ENV=production

EXPOSE 8080

# Health check — Fly.io checks /health every 30s (configured in fly.toml)
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:8080/health || exit 1

CMD ["node", "src/app.js"]
