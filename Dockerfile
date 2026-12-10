FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends lua5.1 python3 python3-venv git ca-certificates \
    && git clone --depth 1 https://github.com/prometheus-lua/Prometheus.git /opt/Prometheus \
    && git clone --depth 1 https://github.com/acooldood/Mjolnir.git /opt/Mjolnir \
    && python3 -m venv /opt/mjolnir-venv \
    && /opt/mjolnir-venv/bin/pip install --no-cache-dir /opt/Mjolnir \
    && apt-get purge -y --auto-remove git \
    && rm -rf /var/lib/apt/lists/*

ENV PROMETHEUS_DIR=/opt/Prometheus
ENV LUA_BIN=lua5.1
ENV MJOLNIR_PY=/opt/mjolnir-venv/bin/python

COPY package*.json ./
RUN npm install --omit=dev

COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
