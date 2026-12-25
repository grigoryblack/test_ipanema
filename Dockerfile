FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
FROM base AS development
# next dev updates its managed blocks in the container copy of AGENTS.md.
RUN mkdir -p /app/src/generated \
    && touch /app/next-env.d.ts /app/AGENTS.md \
    && chown node:node /app /app/tsconfig.json /app/next-env.d.ts /app/AGENTS.md
ENV NODE_ENV=development
USER node
RUN test -w /app/AGENTS.md
CMD ["sh","-c","npm run generate && ./node_modules/.bin/prisma migrate deploy && exec ./node_modules/.bin/next dev --webpack --hostname 0.0.0.0"]

FROM base AS production
RUN npm run build
ENV NODE_ENV=production
USER node
CMD ["sh","-c","./node_modules/.bin/prisma migrate deploy && npm run start"]
