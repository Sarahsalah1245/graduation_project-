# Document service (S3A, IMP-24, IMP-31). Node 24; runs as the unprivileged "node" user.
#   target "dev":     full dependencies and tests (used by `npm test` at the repository root)
#   target "runtime": production dependencies only
FROM node:24.24.0-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

FROM deps AS dev
COPY tsconfig.json tsconfig.build.json jest.config.js ./
COPY src ./src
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
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8443
CMD ["node", "dist/server.js"]
