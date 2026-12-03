import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// O .env, se existir, pelo leitor do próprio Node (D1; antes, o dotenv). Em produção as variáveis vêm do Compose
if (existsSync(".env")) {
    process.loadEnvFile(".env");
}

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations",
    },
    datasource: {
        url: process.env.DATABASE_URL,
    },
});
