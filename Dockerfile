FROM node:22-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-slim
WORKDIR /app/Backend
ENV NODE_ENV=production
ENV PORT=4000
ENV DB_CLIENT=sqlite
ENV SQLITE_PATH=/app/Backend/data/optiboard.db
ENV CORS_ORIGIN=*

COPY Backend/package*.json ./
RUN npm ci --omit=dev

COPY Backend/src ./src
COPY Backend/public ./public
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

RUN mkdir -p /app/Backend/data /app/Backend/backups

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
