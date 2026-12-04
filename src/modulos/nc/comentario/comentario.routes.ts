import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { comentarioController } from "./comentario.controller.js";
import { comentarioRespostaSchema, comentarSchema } from "./comentario.schema.js";

// O :id é o da NC, e não :naoConformidadeId, para a rota entrar na trava do B23 do app.test.ts
export async function comentarioRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/comentarios",
        onRequest: [autenticar],
        schema: {
            operationId: "comentarNC",
            params: z.object({ id: z.uuid() }),
            body: comentarSchema,
            response: { 201: comentarioRespostaSchema, "4xx": erroSchema },
        },
        handler: comentarioController.comentar,
    });
}
