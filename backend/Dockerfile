# Fenak API and BullMQ worker image (IMP-30, IMP-31). Node 24; runs as the unprivileged "node" user.
#   target "dev":     full dependencies; used for migrations, seed data, tests and the smoke test
#   target "runtime": production dependencies only; runs the API (dist/server.js) or the worker (dist/worker.js)
FROM node:24.24.0-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY prisma ./prisma
RUN npx prisma generate

FROM deps AS dev
COPY tsconfig.json tsconfig.build.json jest.config.js ./
COPY src ./src
COPY scripts ./scripts
COPY tests ./tests
USER node

FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:24.24.0-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=deps /app/node_modules/.prisma ./node_modules/.prisma
COPY prisma ./prisma
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
