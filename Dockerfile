FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
ARG NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN
ARG NEXT_PUBLIC_STOREFRONT_PROTOCOL=https
ENV NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN=$NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN
ENV NEXT_PUBLIC_STOREFRONT_PROTOCOL=$NEXT_PUBLIC_STOREFRONT_PROTOCOL
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S easyshop && adduser -S easyshop -G easyshop
ARG NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN
ARG NEXT_PUBLIC_STOREFRONT_PROTOCOL=https
ENV NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN=$NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN
ENV NEXT_PUBLIC_STOREFRONT_PROTOCOL=$NEXT_PUBLIC_STOREFRONT_PROTOCOL
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build --chown=easyshop:easyshop /app/.next ./.next
COPY --from=build --chown=easyshop:easyshop /app/public ./public
COPY --from=build --chown=easyshop:easyshop /app/next.config.ts ./next.config.ts
USER easyshop
EXPOSE 3000
CMD ["npm", "start"]
