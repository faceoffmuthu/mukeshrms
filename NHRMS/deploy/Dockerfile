FROM node:25-bookworm-slim AS frontend-build
WORKDIR /app/frontend
RUN corepack enable
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN corepack prepare pnpm@10 --activate && pnpm install --frozen-lockfile
COPY frontend/ ./
RUN pnpm build

FROM node:25-bookworm-slim AS api
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv && rm -rf /var/lib/apt/lists/* && python3 -m venv .venv
COPY backend/requirements.txt ./requirements.txt
RUN .venv/bin/pip install --no-cache-dir -r requirements.txt
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY frontend/src/ ../frontend/src/
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3100 FACE_PYTHON=/app/backend/.venv/bin/python
EXPOSE 3100
CMD ["node", "server.mjs"]

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=frontend-build /app/frontend/dist /srv
