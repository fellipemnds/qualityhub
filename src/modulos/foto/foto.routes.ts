import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { euRespostaSchema } from "../auth/auth.schema.js";
import { buscarUsuarioIdSchema, usuarioRespostaSchema } from "../usuario/usuario.schema.js";
import { fotoController } from "./foto.controller.js";

// 1 MB, o teto padrão do corpo, escrito aqui para não depender do padrão (plano C-6 §3): o navegador manda ~100 kB
const TAMANHO_MAXIMO = 1024 * 1024;

// A foto da pessoa (M7, RN-53). Um módulo próprio só para o leitor do arquivo cru valer apenas nestas rotas: no
// authRoutes, ele valeria também no login, e a API voltaria a aceitar corpo que não é JSON (B20)
export async function fotoRoutes(app: FastifyInstance) {
    app.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_request, corpo, pronto) =>
        pronto(null, corpo),
    );

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PUT",
        url: "/auth/eu/foto",
        onRequest: [autenticar],
        bodyLimit: TAMANHO_MAXIMO,
        schema: { operationId: "trocarMinhaFoto", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: fotoController.trocarMinha,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/auth/eu/foto",
        onRequest: [autenticar],
        schema: { operationId: "removerMinhaFoto", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: fotoController.removerMinha,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/usuarios/:id/foto",
        onRequest: [autenticar],
        schema: {
            operationId: "removerFotoDoUsuario",
            params: buscarUsuarioIdSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: fotoController.removerDoUsuario,
    });

    // A imagem, com o tipo detectado e sem cache (LGPD: remover apaga de verdade). O front põe a chave como ?v=: a
    // foto nova é um endereço novo
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/usuarios/:id/foto",
        onRequest: [autenticar],
        schema: {
            operationId: "verFotoDoUsuario",
            params: buscarUsuarioIdSchema,
            querystring: z.object({ v: z.string().max(64).optional() }),
            response: { 200: z.string().describe("A imagem, com o tipo dela"), "4xx": erroSchema },
        },
        handler: fotoController.ver,
    });
}
