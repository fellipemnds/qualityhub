import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import z from "zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { apelidoSchema } from "../../compartilhado/validacao/apelido.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { authController } from "./auth.controller.js";
import { alterarEuSchema, definirSenhaSchema, euRespostaSchema, type LoginInput, loginSchema } from "./auth.schema.js";

export async function authRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/definir-senha",
        // 5 tentativas por minuto para o mesmo link (F5): o que pesa é o bcrypt de um link válido, e o link inválido é
        // recusado antes dele. Por link, e não por IP: não junta pessoas atrás da mesma rede. A chave é o hash, para o
        // token não ficar guardado no limitador
        config: {
            rateLimit: {
                max: 5,
                timeWindow: "1 minute",
                hook: "preHandler",
                keyGenerator: (request) =>
                    `definir-senha:${crypto
                        .createHash("sha256")
                        .update((request.body as { token: string }).token)
                        .digest("hex")}`,
            },
        },
        schema: {
            operationId: "definirSenha",
            body: definirSenhaSchema,
            response: { 204: z.null(), "4xx": erroSchema },
        },
        handler: authController.definirSenha,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/login",
        // 5 tentativas por minuto por IP + e-mail (TRD §4.3). No preHandler, depois da validação, para o e-mail do corpo
        // já estar lá; em minúsculas, para "Ana@" e "ana@" contarem juntos
        config: {
            rateLimit: {
                max: 5,
                timeWindow: "1 minute",
                hook: "preHandler",
                keyGenerator: (request) => `${request.ip}:${(request.body as LoginInput).email.toLowerCase()}`,
                // O sinal de alguém tentando adivinhar uma senha: vai para o log, como as outras falhas (esquema, E1)
                onExceeded: (request, chave) => request.log.warn({ chave }, "Limite de tentativas de login atingido"),
            },
        },
        // O token vai só no cookie (HttpOnly), nunca no corpo: o 204 não tem corpo
        schema: { operationId: "login", body: loginSchema, response: { 204: z.null(), "4xx": erroSchema } },
        handler: authController.login,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/auth/eu",
        onRequest: [autenticar],
        schema: { operationId: "buscarEu", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: authController.eu,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/auth/eu",
        onRequest: [autenticar],
        schema: {
            operationId: "alterarEu",
            body: alterarEuSchema,
            response: { 200: euRespostaSchema, "4xx": erroSchema },
        },
        handler: authController.alterarEu,
    });
    // O apelido da própria pessoa (M7, RN-52): pede, cancela o pedido, volta ao nome e marca o aviso como visto
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/eu/apelido",
        onRequest: [autenticar],
        schema: {
            operationId: "pedirApelido",
            body: apelidoSchema,
            response: { 200: euRespostaSchema, "4xx": erroSchema },
        },
        handler: authController.pedirApelido,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/auth/eu/apelido",
        onRequest: [autenticar],
        schema: { operationId: "cancelarPedidoDeApelido", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: authController.cancelarPedidoDeApelido,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/auth/eu/apelido/aprovado",
        onRequest: [autenticar],
        schema: { operationId: "voltarAoNome", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: authController.voltarAoNome,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/eu/apelido/visto",
        onRequest: [autenticar],
        schema: { operationId: "marcarAvisoDoApelidoVisto", response: { 200: euRespostaSchema, "4xx": erroSchema } },
        handler: authController.marcarAvisoDoApelidoVisto,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/logout",
        onRequest: [autenticar],
        schema: { operationId: "logout", response: { 204: z.null(), "4xx": erroSchema } },
        handler: authController.logout,
    });
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/auth/sair-de-todos",
        onRequest: [autenticar],
        schema: { operationId: "sairDeTodos", response: { 204: z.null(), "4xx": erroSchema } },
        handler: authController.sairDeTodos,
    });
}
