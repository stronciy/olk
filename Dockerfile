FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat openssl

# ---- dependencies (cached by lockfile) ----
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
    elif [ -f package-lock.json ]; then npm ci --no-audit --no-fund; \
    elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \
    else echo "Lockfile not found." && exit 1; fi

# ---- build ----
FROM base AS builder
WORKDIR /app
ENV SKIP_ENV_VALIDATION=1 \
    DATABASE_URL="mysql://dummy:dummy@localhost:3306/dummy" \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS="--max-old-space-size=3072"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# ---- runtime ----
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# non-recursive: public/uploads is a mounted volume and is empty at build time
RUN mkdir -p .next public/uploads && chown nextjs:nodejs .next public/uploads

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Runtime-only deps for scripts/ensure-db.js and the server.
# sharp ships prebuilt musl binaries, so no g++/python/libvips compilation here.
RUN mkdir -p /tmp/rtdeps && cd /tmp/rtdeps && npm init -y >/dev/null 2>&1 \
 && npm install --omit=dev --no-audit --no-fund --no-save mysql2 sharp@0.34.5 bcryptjs dotenv \
 && mkdir -p /app/node_modules && cp -a /tmp/rtdeps/node_modules/. /app/node_modules/ \
 && rm -rf /tmp/rtdeps && chown -R nextjs:nodejs /app/node_modules

COPY --chown=nextjs:nodejs scripts ./scripts
COPY --chown=nextjs:nodejs data ./data

USER nextjs
EXPOSE 3000
CMD ["sh", "-c", "node scripts/ensure-db.js && node server.js"]
