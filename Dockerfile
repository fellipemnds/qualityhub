# A imagem do backend (D1, TRD §10.1). Três estágios: dependências, build e a imagem final, que leva só o necessário
# para rodar. O Compose de produção está em deploy/compose.yaml

# Debian (glibc): o bcrypt 6 traz o binário pronto para ele, sem compilador
FROM node:24.23.0-bookworm-slim AS base
WORKDIR /app

# 1. Todas as dependências, as de desenvolvimento também (o TypeScript e o gerador do Prisma)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 2. O cliente do Prisma e o JavaScript em dist/ (npm run build: só o código de produção, sem os testes)
FROM deps AS build
COPY . .
RUN npx --no-install prisma generate && npm run build

# 3. A imagem final: só as dependências de produção (o prisma, para as migrations, está entre elas)
FROM base AS final
ENV NODE_ENV=production
# O erro no log aponta a linha do .ts, não a do .js compilado
ENV NODE_OPTIONS=--enable-source-maps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY prisma ./prisma
COPY prisma7.config.ts ./

# A pasta dos anexos (TRD §8.1), do usuário node: o volume do Docker, montado nela, nasce com o dono dela
RUN mkdir /anexos && chown node:node /anexos
ENV ANEXO_PASTA=/anexos

# Nunca como root: se alguém tomar o app, não toma o contêiner
USER node
EXPOSE 3333

# Saudável = o app responde e o banco também (/api/saude faz SELECT 1). O Docker só marca; quem avisa que caiu é o
# monitor externo (TRD §10.4)
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3333/api/saude',{signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

# Ao subir: as migrations pendentes e depois o servidor (TRD §10.1). Sem pendência, a migration não faz nada. O exec
# deixa o Node no lugar do sh, para receber o pedido de parada (com o init: true do compose)
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/server.js"]
