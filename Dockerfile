FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8787 \
    HOST=0.0.0.0

COPY package.json ./
COPY server.mjs ./
COPY data ./data
COPY public ./public

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1

CMD ["node", "server.mjs"]
