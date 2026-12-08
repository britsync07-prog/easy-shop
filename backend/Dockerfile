FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S easyshop && adduser -S easyshop -G easyshop
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build --chown=easyshop:easyshop /app/dist ./dist
COPY --from=build --chown=easyshop:easyshop /app/scripts ./scripts
USER easyshop
EXPOSE 4000
CMD ["node", "dist/server.js"]

