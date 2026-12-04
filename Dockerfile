FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat openssl vips

# Install dependencies only when needed
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache python3 make g++ pkgconfig vips-dev
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
RUN npm install -g node-addon-api node-gyp
ENV NODE_PATH=/usr/local/lib/node_modules
RUN \
  if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; fi
RUN (cd /app/node_modules/sharp && SHARP_FORCE_GLOBAL_LIBVIPS=1 node install/build.js)


# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client
ENV SKIP_ENV_VALIDATION=1
ENV DATABASE_URL="mysql://dummy:dummy@localhost:3306/dummy"
RUN npx prisma generate

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN \
  if [ -f yarn.lock ]; then yarn run build; \
  elif [ -f package-lock.json ]; then npm run build; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm run build; \
  else echo "Lockfile not found." && exit 1; fi

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
# Uncomment the following line in case you want to disable telemetry during runtime.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Create uploads directory and set permissions
RUN mkdir -p public/uploads && chown -R nextjs:nodejs public/uploads

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# We need to install production dependencies for scripts (like mysql2)
# because standalone build only includes dependencies used in the app code
COPY package.json package-lock.json* ./
RUN apk add --no-cache --virtual .sharp-build python3 make g++ pkgconfig vips-dev && \
    npm install -g node-addon-api node-gyp && \
    NODE_PATH=/usr/local/lib/node_modules SHARP_FORCE_GLOBAL_LIBVIPS=1 npm install mysql2 sharp@0.34.5 bcryptjs dotenv --no-save && \
    npm uninstall -g node-addon-api node-gyp && \
    apk del .sharp-build && \
    chown -R nextjs:nodejs node_modules

COPY --chown=nextjs:nodejs scripts ./scripts
COPY --chown=nextjs:nodejs data ./data

USER nextjs

EXPOSE 3000

ENV PORT 3000
# set hostname to localhost
ENV HOSTNAME "0.0.0.0"

CMD ["sh", "-c", "node scripts/ensure-db.js && node server.js"]
