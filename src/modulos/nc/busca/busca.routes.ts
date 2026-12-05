import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { buscaController } from "./busca.controller.js";
import { buscaQuerySchema, buscaRespostaSchema } from "./busca.schema.js";

export async function buscaRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/registros/busca",
        onRequest: [autenticar],
        schema: {
            operationId: "buscarRegistros",
            querystring: buscaQuerySchema,
            response: { 200: buscaRespostaSchema, "4xx": erroSchema },
        },
        handler: buscaController.buscar,
    });
}
