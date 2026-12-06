import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { erroSchema } from "../../compartilhado/errors/erro.schema.js";
import { paginacaoCursorSchema, paginaSchema } from "../../compartilhado/registro/paginacao-cursor.js";
import { apelidoSchema } from "../../compartilhado/validacao/apelido.js";
import { autenticar } from "../../middlewares/autenticar.js";
import { usuarioController } from "./usuario.controller.js";
import {
    buscarUsuarioIdSchema,
    conviteRespostaSchema,
    criarUsuarioSchema,
    editarUsuarioSchema,
    itemEmAndamentoSchema,
    papelDoUsuarioParamsSchema,
    papelSchema,
    pessoaFiltrosListagemSchema,
    pessoaRespostaSchema,
    usuarioCriadoRespostaSchema,
    usuarioFiltrosListagemSchema,
    usuarioRespostaSchema,
} from "./usuario.schema.js";

export async function usuarioRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios",
        onRequest: [autenticar],
        schema: {
            operationId: "criarUsuario",
            body: criarUsuarioSchema,
            response: { 201: usuarioCriadoRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.criar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/usuarios",
        onRequest: [autenticar],
        schema: {
            operationId: "listarUsuarios",
            querystring: usuarioFiltrosListagemSchema,
            response: { 200: paginaSchema(usuarioRespostaSchema), "4xx": erroSchema },
        },
        handler: usuarioController.listar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/pessoas",
        onRequest: [autenticar],
        schema: {
            operationId: "listarPessoas",
            querystring: pessoaFiltrosListagemSchema,
            response: { 200: paginaSchema(pessoaRespostaSchema), "4xx": erroSchema },
        },
        handler: usuarioController.listarPessoas,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/usuarios/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "buscarUsuario",
            params: buscarUsuarioIdSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.buscarPorId,
    });

    // O "Em andamento com ela" da T-09 (9.3)
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "GET",
        url: "/usuarios/:id/em-andamento",
        onRequest: [autenticar],
        schema: {
            operationId: "listarEmAndamentoDoUsuario",
            params: buscarUsuarioIdSchema,
            querystring: paginacaoCursorSchema,
            response: { 200: paginaSchema(itemEmAndamentoSchema), "4xx": erroSchema },
        },
        handler: usuarioController.emAndamento,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "PATCH",
        url: "/usuarios/:id",
        onRequest: [autenticar],
        schema: {
            operationId: "editarUsuario",
            params: buscarUsuarioIdSchema,
            body: editarUsuarioSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.editar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/convite",
        onRequest: [autenticar],
        schema: {
            operationId: "gerarConviteUsuario",
            params: buscarUsuarioIdSchema,
            response: { 200: conviteRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.gerarConvite,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/inativar",
        onRequest: [autenticar],
        schema: {
            operationId: "inativarUsuario",
            params: buscarUsuarioIdSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.inativar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/reativar",
        onRequest: [autenticar],
        schema: {
            operationId: "reativarUsuario",
            params: buscarUsuarioIdSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.reativar,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/papeis",
        onRequest: [autenticar],
        schema: {
            operationId: "concederPapel",
            params: buscarUsuarioIdSchema,
            body: papelSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.concederPapel,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "DELETE",
        url: "/usuarios/:id/papeis/:papel",
        onRequest: [autenticar],
        schema: {
            operationId: "revogarPapel",
            params: papelDoUsuarioParamsSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.revogarPapel,
    });

    // A resposta do ADMIN ao pedido de apelido (M7, RN-52), com o valor que ele viu no corpo (plano C-6 §2.5)
    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/apelido/aprovar",
        onRequest: [autenticar],
        schema: {
            operationId: "aprovarApelido",
            params: buscarUsuarioIdSchema,
            body: apelidoSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.aprovarApelido,
    });

    app.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/usuarios/:id/apelido/recusar",
        onRequest: [autenticar],
        schema: {
            operationId: "recusarApelido",
            params: buscarUsuarioIdSchema,
            body: apelidoSchema,
            response: { 200: usuarioRespostaSchema, "4xx": erroSchema },
        },
        handler: usuarioController.recusarApelido,
    });
}
