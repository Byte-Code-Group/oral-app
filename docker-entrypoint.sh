#!/bin/sh
# Entrypoint do container: aplica as migrations do Prisma antes de subir o app,
# para o deploy aplicar sozinho tudo que chega no push (sem rodar nada à mão).
# Se DATABASE_URL não estiver definida, pula as migrations e sobe o app como antes.
set -e
if [ -n "$DATABASE_URL" ]; then
  echo "Aplicando migrations do Prisma..."
  /opt/prisma-cli/node_modules/.bin/prisma migrate deploy
  echo "Migrations aplicadas."
else
  echo "DATABASE_URL não definida; pulando migrations."
fi
exec node server.js
