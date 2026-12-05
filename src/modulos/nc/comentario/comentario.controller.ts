import type { FastifyReply, FastifyRequest } from "fastify";
import type { PaginacaoCursorInput } from "../../../compartilhado/registro/paginacao-cursor.js";
import type { ComentarInput, EditarComentarioInput, FeedQuery } from "./comentario.schema.js";
import { comentarioService } from "./comentario.service.js";

export const comentarioController = {
    async comentar(request: FastifyRequest<{ Params: { id: string }; Body: ComentarInput }>, reply: FastifyReply) {
        const comentario = await comentarioService.comentar(request.params.id, request.user, request.body);

        return reply.status(201).send(comentario);
    },

    async editar(request: FastifyRequest<{ Params: { id: string }; Body: EditarComentarioInput }>) {
        return comentarioService.editar(request.params.id, request.user, request.body);
    },

    async excluir(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        await comentarioService.excluir(request.params.id, request.user);

        return reply.status(204).send();
    },

    async marcarMencoesVistas(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        await comentarioService.marcarMencoesVistas(request.params.id, request.user);

        return reply.status(204).send();
    },

    async respostas(request: FastifyRequest<{ Params: { id: string }; Querystring: PaginacaoCursorInput }>) {
        return comentarioService.respostas(request.params.id, request.user, request.query);
    },

    async feed(request: FastifyRequest<{ Params: { id: string }; Querystring: FeedQuery }>) {
        return comentarioService.feed(request.params.id, request.user, request.query);
    },
};
