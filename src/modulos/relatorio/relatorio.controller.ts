import type { FastifyReply, FastifyRequest } from "fastify";
import { relatorioService } from "./relatorio.service.js";

export const relatorioController = {
    async ncsAbertas(request: FastifyRequest, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.ncsAbertas(request.user));
    },

    async atrasados(request: FastifyRequest, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.atrasados(request.user));
    },
};
