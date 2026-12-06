# Stage 1: Build static React bundle
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: White-labeled Nginx runtime with dynamic config.js + /api/ proxy
FROM nginx:1.27-alpine AS runtime

RUN rm -f /etc/nginx/conf.d/default.conf && mkdir -p /var/log/nginx
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/audit-log-format.conf /etc/nginx/conf.d/00-audit-log.conf
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/docker-entrypoint.sh"]
