import type { FastifyReply, FastifyRequest } from "fastify";
import type { HipoteseRascunhoInput } from "./hipotese.schema.js";
import { hipoteseService } from "./hipotese.service.js";

export const hipoteseController = {
    async criar(request: FastifyRequest<{ Params: { id: string }; Body: HipoteseRascunhoInput }>, reply: FastifyReply) {
        const hipotese = await hipoteseService.criar(request.params.id, request.user, request.body);

        return reply.status(201).send(hipotese);
    },

    async atualizar(
        request: FastifyRequest<{ Params: { id: string }; Body: HipoteseRascunhoInput }>,
        reply: FastifyReply,
    ) {
        const hipotese = await hipoteseService.atualizar(request.params.id, request.user, request.body);

        return reply.status(200).send(hipotese);
    },

    async excluir(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        await hipoteseService.excluir(request.params.id, request.user);

        return reply.status(204).send();
    },
};
