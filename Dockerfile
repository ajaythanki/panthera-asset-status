# Build the React app
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --ignore-scripts
COPY frontend ./
RUN npm run build

# Build the server, then remove the packages used only for development
FROM node:22-slim AS backend
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --ignore-scripts
COPY backend ./
RUN npm run build && npm prune --omit=dev --ignore-scripts

# Final image has only the files needed to run the app
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app/backend
COPY --from=backend /app/backend/package.json ./
COPY --from=backend /app/backend/node_modules ./node_modules
COPY --from=backend /app/backend/config ./config
COPY --from=backend /app/backend/dist ./dist
COPY --from=frontend /app/frontend/dist /app/frontend/dist

# Do not run the app as root
USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
