import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { relatorioController } from "./relatorio.controller.js";
import {
    atrasadosRespostaSchema,
    eficaciaRespostaSchema,
    ncsAbertasRespostaSchema,
    periodoQuerySchema,
    tempoFechamentoRespostaSchema,
} from "./relatorio.schema.js";

// Os relatórios (RF-19, spec C-5): os que recebem o período (?de=&ate=) e as atrasadas, que são sempre as de hoje
export async function relatorioRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/relatorios/ncs-abertas",
        onRequest: [autenticar],
        schema: {
            operationId: "relatorioNcsAbertas",
            querystring: periodoQuerySchema,
            response: { 200: ncsAbertasRespostaSchema, "4xx": erroSchema },
        },
        handler: relatorioController.ncsAbertas,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/relatorios/atrasados",
        onRequest: [autenticar],
        schema: {
            operationId: "relatorioAtrasados",
            response: { 200: atrasadosRespostaSchema, "4xx": erroSchema },
        },
        handler: relatorioController.atrasados,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/relatorios/tempo-fechamento",
        onRequest: [autenticar],
        schema: {
            operationId: "relatorioTempoFechamento",
            querystring: periodoQuerySchema,
            response: { 200: tempoFechamentoRespostaSchema, "4xx": erroSchema },
        },
        handler: relatorioController.tempoFechamento,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/relatorios/eficacia",
        onRequest: [autenticar],
        schema: {
            operationId: "relatorioEficacia",
            querystring: periodoQuerySchema,
            response: { 200: eficaciaRespostaSchema, "4xx": erroSchema },
        },
        handler: relatorioController.eficacia,
    });
}
