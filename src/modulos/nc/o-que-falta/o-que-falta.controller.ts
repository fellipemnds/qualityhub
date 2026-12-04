import type { FastifyReply, FastifyRequest } from "fastify";
import { oQueFaltaService } from "./o-que-falta.service.js";

export const oQueFaltaController = {
    async oQueFalta(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        const resposta = await oQueFaltaService.oQueFalta(request.params.id, request.user);

        return reply.status(200).send(resposta);
    },
};
