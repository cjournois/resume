FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
ARG VITE_SITE_URL=
ENV VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build

FROM nginx:stable-alpine

WORKDIR /usr/

RUN apk add --no-cache gettext wget \
	&& sed -i '/^user /d' /etc/nginx/nginx.conf \
	&& sed -i 's|^pid[[:space:]].*|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf

COPY build/docker/seo-inject.template /build/docker/seo-inject.template
COPY build/docker/entrypoint.sh /build/docker/entrypoint.sh
RUN chmod +x /build/docker/entrypoint.sh

COPY --from=build /app/dist /usr/share/nginx/html
COPY build/nginx/default.conf /etc/nginx/conf.d/default.conf

RUN chown -R nginx:nginx /usr/share/nginx/html /var/cache/nginx /var/log/nginx /etc/nginx/conf.d /build

USER nginx

EXPOSE 8080

HEALTHCHECK --start-period=5s --interval=30s --timeout=5s --retries=3 \
	CMD wget -q --spider http://127.0.0.1:8080/-/healthcheck

ENTRYPOINT ["/build/docker/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
