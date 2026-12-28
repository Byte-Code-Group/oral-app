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
# TZ: "hoje" e "este mês" seguem o horário de Brasília, não UTC.
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 TZ=America/Sao_Paulo
# Prisma CLI instalado direto em /app (e não num prefixo isolado): o
# prisma.config.ts importa "dotenv/config" e "prisma/config", e o Prisma
# resolve esses imports a partir do diretório do config — ou seja, a
# partir de /app/node_modules. Sem isso o `migrate deploy` quebra com
# "Cannot find module 'prisma/config'" e o deploy volta para a versão anterior.
RUN npm install --prefix /app --no-save --no-audit --no-fund prisma@6.14.0 && npm cache clean --force
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma.config.ts ./prisma.config.ts
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# Scripts operacionais (ex.: criar empresa de teste) rodam via docker exec
# dentro do container; só os .mjs, sem o restante do código-fonte.
COPY --chown=node:node scripts/*.mjs ./scripts/
COPY --chown=node:node docker-entrypoint.sh ./
USER node
EXPOSE 3000
CMD ["sh", "docker-entrypoint.sh"]
