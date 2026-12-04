import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { pendenciaController } from "./pendencia.controller.js";
import { pendenciasRespostaSchema } from "./pendencia.schema.js";

export async function pendenciaRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/pendencias",
        onRequest: [autenticar],
        schema: {
            operationId: "listarPendencias",
            response: { 200: pendenciasRespostaSchema, "4xx": erroSchema },
        },
        handler: pendenciaController.listar,
    });
}
