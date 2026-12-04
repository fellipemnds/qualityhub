import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { paginaSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { classificacaoController } from "./classificacao.controller.js";
import {
    classificacaoFiltrosListagemSchema,
    classificacaoRascunhoSchema,
    classificacaoRespostaSchema,
} from "./classificacao.schema.js";

export async function classificacaoRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:naoConformidadeId/classificacoes",
        onRequest: [autenticar],
        schema: {
            operationId: "criarRascunhoClassificacao",
            params: z.object({ naoConformidadeId: z.uuid() }),
            body: classificacaoRascunhoSchema,
            response: { 201: classificacaoRespostaSchema, "4xx": erroSchema },
        },
        handler: classificacaoController.criarRascunhoClassificacao,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/classificacoes/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "atualizarClassificacao",
            params: z.object({ id: z.uuid() }),
            body: classificacaoRascunhoSchema,
            response: { 200: classificacaoRespostaSchema, "4xx": erroSchema },
        },
        handler: classificacaoController.atualizarClassificacao,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/classificacoes/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "excluirRascunhoClassificacao",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: classificacaoController.excluirRascunhoClassificacao,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/classificacoes/:id/publicar",
        onRequest: [autenticar],
        schema: {
            operationId: "publicarClassificacao",
            params: z.object({ id: z.uuid() }),
            response: { 200: classificacaoRespostaSchema, "4xx": erroSchema },
        },
        handler: classificacaoController.publicarClassificacao,
    });

    // Sem portão (Q22): no lugar de submeter, retirar e decidir, quem classificou conclui
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/classificacoes/:id/concluir",
        onRequest: [autenticar],
        schema: {
            operationId: "concluirClassificacao",
            params: z.object({ id: z.uuid() }),
            response: { 200: classificacaoRespostaSchema, "4xx": erroSchema },
        },
        handler: classificacaoController.concluirClassificacao,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/classificacoes/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "buscarPorIdClassificacao",
            params: z.object({ id: z.uuid() }),
            response: { 200: classificacaoRespostaSchema, "4xx": erroSchema },
        },
        handler: classificacaoController.buscarPorIdClassificacao,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/classificacoes",
        onRequest: [autenticar],
        schema: {
            operationId: "listarClassificacoes",
            querystring: classificacaoFiltrosListagemSchema,
            response: { 200: paginaSchema(classificacaoRespostaSchema), "4xx": erroSchema },
        },
        handler: classificacaoController.listarClassificacoes,
    });
}
