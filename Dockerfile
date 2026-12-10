FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends lua5.1 git ca-certificates \
    && git clone --depth 1 --branch v0.2.3 https://github.com/prometheus-lua/Prometheus.git /opt/Prometheus \
    && apt-get purge -y --auto-remove git \
    && rm -rf /var/lib/apt/lists/*

ENV PROMETHEUS_DIR=/opt/Prometheus
ENV LUA_BIN=lua5.1

COPY package*.json ./
RUN npm install --omit=dev

COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
