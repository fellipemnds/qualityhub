import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { relatorioController } from "./relatorio.controller.js";
import { atrasadosRespostaSchema, ncsAbertasRespostaSchema } from "./relatorio.schema.js";

// Os relatórios mínimos da entrega (B5): sem período, os números de hoje (a régua do período fica para a C7)
export async function relatorioRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/relatorios/ncs-abertas",
        onRequest: [autenticar],
        schema: {
            operationId: "relatorioNcsAbertas",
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
}
