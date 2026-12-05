import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { paginacaoCursorSchema, paginaSchema } from "../../compartilhado/registro/paginacao-cursor.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { anexoController } from "./anexo.controller.js";
import { anexoRespostaSchema, anexosDaNCQuerySchema, enviarAnexoQuerySchema } from "./anexo.schema.js";

// 10 MB por arquivo (TRD §8.2), ou o que a ANEXO_TAMANHO_MAXIMO disser; acima disso, 413 antes de chegar à rota
const TAMANHO_MAXIMO = Number(process.env.ANEXO_TAMANHO_MAXIMO ?? 10 * 1024 * 1024);

export async function anexoRoutes(app: FastifyInstance) {
    // O arquivo cru, só nas rotas deste plugin: o resto da API continua aceitando só JSON (B20)
    app.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_request, corpo, pronto) =>
        pronto(null, corpo),
    );

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/registros/:id/anexos",
        onRequest: [autenticar],
        bodyLimit: TAMANHO_MAXIMO,
        schema: {
            operationId: "enviarAnexo",
            params: z.object({ id: z.uuid() }),
            querystring: enviarAnexoQuerySchema,
            response: { 201: anexoRespostaSchema, "4xx": erroSchema },
        },
        handler: anexoController.enviar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/registros/:id/anexos",
        onRequest: [autenticar],
        schema: {
            operationId: "listarAnexos",
            params: z.object({ id: z.uuid() }),
            querystring: paginacaoCursorSchema,
            response: { 200: paginaSchema(anexoRespostaSchema), "4xx": erroSchema },
        },
        handler: anexoController.listar,
    });

    // Os anexos da NC e de todos os filhos dela, num lugar só: o # do comentário (spec C-4, D-7)
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/nc/:id/anexos",
        onRequest: [autenticar],
        schema: {
            operationId: "listarAnexosDaNC",
            params: z.object({ id: z.uuid() }),
            querystring: anexosDaNCQuerySchema,
            response: { 200: paginaSchema(anexoRespostaSchema), "4xx": erroSchema },
        },
        handler: anexoController.listarDaNC,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/anexos/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "baixarAnexo",
            params: z.object({ id: z.uuid() }),
            response: { 200: z.string().describe("O arquivo, com o tipo dele"), "4xx": erroSchema },
        },
        handler: anexoController.baixar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/anexos/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "removerAnexo",
            params: z.object({ id: z.uuid() }),
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: anexoController.remover,
    });
}
