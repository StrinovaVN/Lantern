FROM oven/bun:alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# The MongoDB backup job invokes mongodump.
RUN apk add --no-cache mongodb-tools

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile --production --ignore-scripts \
  && rm -rf /root/.bun/install/cache

COPY tsconfig.json openapi.json ./
COPY src ./src

RUN mkdir -p logs database database-backups

EXPOSE 3003

# The bot discovers commands and event handlers relative to the source tree.
CMD ["bun", "src/index.ts"]
