# Next.js standalone + Prisma.
# As migrations SÃO aplicadas automaticamente na subida do container
# (docker-entrypoint.sh roda `prisma migrate deploy` antes do `node server.js`),
# então cada push na main já deixa o banco atualizado junto com o código.
FROM node:24-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
# Prisma CLI isolado (só para o `migrate deploy` do entrypoint) + schema/migrations.
RUN mkdir -p /opt/prisma-cli && cd /opt/prisma-cli && npm init -y >/dev/null 2>&1 && npm install --no-audit --no-fund prisma@6.14.0 && npm cache clean --force
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma.config.ts ./prisma.config.ts
# O prisma.config.ts importa "dotenv/config": ele precisa estar resolvível a partir de /app.
COPY --from=build --chown=node:node /app/node_modules/dotenv ./node_modules/dotenv
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --chown=node:node docker-entrypoint.sh ./
USER node
EXPOSE 3000
CMD ["sh", "docker-entrypoint.sh"]
