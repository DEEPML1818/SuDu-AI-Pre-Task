# Stage 1: Build Vue 3 frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Production Node.js + Express + SQLite server
FROM node:22-alpine
WORKDIR /app/backend

# Install build tools for better-sqlite3 native module if needed
RUN apk add --no-cache python3 make g++

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

RUN mkdir -p /data
ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/data/notes.db

EXPOSE 3000

CMD ["node", "server.js"]
