import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { paginacaoCursorSchema, paginaSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { comentarioController } from "./comentario.controller.js";
import {
    comentarioRespostaSchema,
    comentarSchema,
    editarComentarioSchema,
    feedQuerySchema,
    linhaDoFeedSchema,
} from "./comentario.schema.js";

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

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/comentarios/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "editarComentario",
            params: z.object({ id: z.uuid() }),
            body: editarComentarioSchema,
            response: { 200: comentarioRespostaSchema, "4xx": erroSchema },
        },
        handler: comentarioController.editar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/comentarios/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "excluirComentario",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: comentarioController.excluir,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/:id/feed",
        onRequest: [autenticar],
        schema: {
            operationId: "feedNC",
            params: z.object({ id: z.uuid() }),
            querystring: feedQuerySchema,
            response: { 200: paginaSchema(linhaDoFeedSchema), "4xx": erroSchema },
        },
        handler: comentarioController.feed,
    });

    // O resto de um fio: o feed traz só as primeiras respostas de cada raiz (L4)
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/comentarios/:id/respostas",
        onRequest: [autenticar],
        schema: {
            operationId: "listarRespostas",
            params: z.object({ id: z.uuid() }),
            querystring: paginacaoCursorSchema,
            response: { 200: paginaSchema(comentarioRespostaSchema), "4xx": erroSchema },
        },
        handler: comentarioController.respostas,
    });

    // O front chama ao abrir o feed: as menções à pessoa nesta NC viram vistas, e a pendência "Mencionado" sai
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/mencoes/vistas",
        onRequest: [autenticar],
        schema: {
            operationId: "marcarMencoesVistas",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: comentarioController.marcarMencoesVistas,
    });
}
