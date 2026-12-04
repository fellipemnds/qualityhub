import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../../compartilhado/errors/erro.schema.js";
import { decisaoSchema } from "../../../compartilhado/registro/decidir.schema.js";
import { motivoSchema } from "../../../compartilhado/registro/motivo.schema.js";
import { paginacaoCursorSchema, paginaSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { autenticar } from "../../../middlewares/autenticar.js";
import { ncController } from "./nc.controller.js";
import {
    checklistFechamentoRespostaSchema,
    historicoNCItemSchema,
    ncContagensPorEtapaRespostaSchema,
    ncContagensRespostaSchema,
    ncDetalheRespostaSchema,
    ncFiltrosContagemPorEtapaSchema,
    ncFiltrosContagemSchema,
    ncFiltrosListagemSchema,
    ncItemDaListaSchema,
    ncRascunhoSchema,
    ncRespostaSchema,
} from "./nc.schema.js";

export async function ncRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc",
        onRequest: [autenticar],
        schema: {
            operationId: "criarRascunhoNC",
            body: ncRascunhoSchema,
            response: { 201: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.criarRascunhoNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/nc/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "atualizarNC",
            params: z.object({ id: z.uuid() }),
            body: ncRascunhoSchema,
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.atualizarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/nc/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "excluirRascunhoNC",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: ncController.excluirRascunhoNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/publicar",
        onRequest: [autenticar],
        schema: {
            operationId: "publicarNC",
            params: z.object({ id: z.uuid() }),
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.publicarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/submeter",
        onRequest: [autenticar],
        schema: {
            operationId: "submeterNC",
            params: z.object({ id: z.uuid() }),
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.submeterNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/retirar",
        onRequest: [autenticar],
        schema: {
            operationId: "retirarNC",
            params: z.object({ id: z.uuid() }),
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.retirarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/:id/historico",
        onRequest: [autenticar],
        schema: {
            operationId: "historicoNC",
            params: z.object({ id: z.uuid() }),
            querystring: paginacaoCursorSchema,
            response: { 200: paginaSchema(historicoNCItemSchema), "4xx": erroSchema },
        },
        handler: ncController.historicoNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/:id/checklist-fechamento",
        onRequest: [autenticar],
        schema: {
            operationId: "checklistFechamentoNC",
            params: z.object({ id: z.uuid() }),
            response: { 200: checklistFechamentoRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.checklistFechamentoNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/decidir",
        onRequest: [autenticar],
        schema: {
            operationId: "decidirNC",
            params: z.object({ id: z.uuid() }),
            body: decisaoSchema,
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.decidirNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/reabrir",
        onRequest: [autenticar],
        schema: {
            operationId: "reabrirNC",
            params: z.object({ id: z.uuid() }),
            body: motivoSchema,
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.reabrirNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/nc/:id/cancelar",
        onRequest: [autenticar],
        schema: {
            operationId: "cancelarNC",
            params: z.object({ id: z.uuid() }),
            body: motivoSchema,
            response: { 200: ncRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.cancelarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "buscarPorIdNC",
            params: z.object({ id: z.uuid() }),
            response: { 200: ncDetalheRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.buscarPorIdNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc",
        onRequest: [autenticar],
        schema: {
            operationId: "listarNC",
            querystring: ncFiltrosListagemSchema,
            response: { 200: paginaSchema(ncItemDaListaSchema), "4xx": erroSchema },
        },
        handler: ncController.listarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/contagens",
        onRequest: [autenticar],
        schema: {
            operationId: "contarNC",
            querystring: ncFiltrosContagemSchema,
            response: { 200: ncContagensRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.contarNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/contagens-por-etapa",
        onRequest: [autenticar],
        schema: {
            operationId: "contarNCPorEtapa",
            querystring: ncFiltrosContagemPorEtapaSchema,
            response: { 200: ncContagensPorEtapaRespostaSchema, "4xx": erroSchema },
        },
        handler: ncController.contarPorEtapa,
    });
}
