# Multi-stage build: builds the React/Vite PWA bundle and serves it together
# with the Express API from a single lightweight Node container.

FROM node:22-alpine AS web-build
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000

COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server

COPY server/ ./server/
COPY --from=web-build /app/web/dist ./web/dist

WORKDIR /app/server
EXPOSE 4000

# Run pending database migrations on startup, then launch the server.
CMD ["sh", "-c", "npm run migrate:up && exec node src/index.js"]
