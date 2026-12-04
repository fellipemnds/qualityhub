import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { oQueFaltaController } from "./o-que-falta.controller.js";
import { oQueFaltaRespostaSchema } from "./o-que-falta.schema.js";

export async function oQueFaltaRoutes(app: FastifyInstance) {
    // Em /registros: vale para todo filho da NC, como as atribuições e os anexos
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/registros/:id/o-que-falta",
        onRequest: [autenticar],
        schema: {
            operationId: "oQueFalta",
            params: z.object({ id: z.uuid() }),
            response: { 200: oQueFaltaRespostaSchema, "4xx": erroSchema },
        },
        handler: oQueFaltaController.oQueFalta,
    });
}
