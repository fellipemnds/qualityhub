import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { decisaoSchema } from "../../../compartilhado/registro/decidir.schema.js";
import { motivoSchema } from "../../../compartilhado/registro/motivo.schema.js";
import { paginaSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { acaoCorretivaController } from "./acao-corretiva.controller.js";
import {
    acaoCorretivaCriacaoSchema,
    acaoCorretivaDetalheRespostaSchema,
    acaoCorretivaFiltrosListagemSchema,
    acaoCorretivaRascunhoSchema,
    acaoCorretivaRespostaSchema,
    finalizarExecucaoRespostaSchema,
    finalizarExecucaoSchema,
} from "./acao-corretiva.schema.js";

export async function acaoCorretivaRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:naoConformidadeId/acoes-corretivas",
        onRequest: [autenticar],
        schema: {
            operationId: "criarRascunhoAcaoCorretiva",
            params: z.object({ naoConformidadeId: z.uuid() }),
            body: acaoCorretivaCriacaoSchema,
            response: { 201: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.criarRascunhoAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/acoes-corretivas/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "atualizarAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            body: acaoCorretivaRascunhoSchema,
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.atualizarAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/acoes-corretivas/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "excluirRascunhoAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: acaoCorretivaController.excluirRascunhoAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/publicar",
        onRequest: [autenticar],
        schema: {
            operationId: "publicarAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.publicarAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/submeter",
        onRequest: [autenticar],
        schema: {
            operationId: "submeterAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.submeterAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/retirar",
        onRequest: [autenticar],
        schema: {
            operationId: "retirarAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.retirarAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/decidir",
        onRequest: [autenticar],
        schema: {
            operationId: "decidirAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            body: decisaoSchema,
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.decidirAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/finalizar-execucao",
        onRequest: [autenticar],
        schema: {
            operationId: "finalizarExecucaoAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            body: finalizarExecucaoSchema,
            response: { 200: finalizarExecucaoRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.finalizarExecucaoAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/acoes-corretivas/:id/cancelar",
        onRequest: [autenticar],
        schema: {
            operationId: "cancelarAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            body: motivoSchema,
            response: { 200: acaoCorretivaRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.cancelarAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/acoes-corretivas/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "buscarPorIdAcaoCorretiva",
            params: z.object({ id: z.uuid() }),
            response: { 200: acaoCorretivaDetalheRespostaSchema, "4xx": erroSchema },
        },
        handler: acaoCorretivaController.buscarPorIdAcaoCorretiva,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/acoes-corretivas",
        onRequest: [autenticar],
        schema: {
            operationId: "listarAcoesCorretivas",
            querystring: acaoCorretivaFiltrosListagemSchema,
            response: { 200: paginaSchema(acaoCorretivaRespostaSchema), "4xx": erroSchema },
        },
        handler: acaoCorretivaController.listarAcoesCorretivas,
    });
}
