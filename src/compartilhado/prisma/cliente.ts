import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { carregarEnv } from "../ambiente/carregar-env.js";

// Arquivo cliente.ts: Cria e exporta a instância conectada do Prisma.

// O .env antes de ler: este é o primeiro módulo do app a precisar dele (o app.ts o importa antes de ler o JWT_SECRET)
carregarEnv();
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL não está definida no .env");
}

const adapter = new PrismaPg({ connectionString }); // interno
export const prisma = new PrismaClient({ adapter }); // público por causa do export
