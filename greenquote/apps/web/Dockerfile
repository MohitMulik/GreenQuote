# GreenQuote — production image (Next.js 15 full-stack: pages + /v1 API)
# Build context: ./greenquote   (docker build -f apps/web/Dockerfile greenquote)

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Workspace manifests first for better layer caching
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/ui/package.json ./packages/ui/
COPY apps/web/package.json ./apps/web/
COPY apps/worker/package.json ./apps/worker/
RUN npm ci --include=dev

COPY packages/shared ./packages/shared
COPY packages/ui ./packages/ui
COPY apps/web ./apps/web

# `npm run build` in apps/web builds @greenquote/shared first (prebuild), then `next build`.
RUN npm run build -w @greenquote/web

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

COPY --from=build /app /app
RUN npm prune --omit=dev && chown -R node:node /app/apps/web/.next

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" >/dev/null || exit 1
CMD ["npm", "run", "start", "-w", "@greenquote/web"]
