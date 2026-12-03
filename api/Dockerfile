# Navy Travels quotes API (Node 24 + built-in SQLite)
FROM node:24-alpine

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/data/navy.db \
    NODE_NO_WARNINGS=1

WORKDIR /app
COPY package.json ./
COPY src/ ./src/

# Run as the unprivileged "node" user; /data holds the SQLite database
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "src/index.js"]
