import type { FastifyReply, FastifyRequest } from "fastify";
import type { PeriodoQuery } from "./relatorio.schema.js";
import { relatorioService } from "./relatorio.service.js";

export const relatorioController = {
    async ncsAbertas(request: FastifyRequest<{ Querystring: PeriodoQuery }>, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.ncsAbertas(request.user, request.query));
    },

    async tempoFechamento(request: FastifyRequest<{ Querystring: PeriodoQuery }>, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.tempoFechamento(request.user, request.query));
    },

    async eficacia(request: FastifyRequest<{ Querystring: PeriodoQuery }>, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.eficacia(request.user, request.query));
    },

    async atrasados(request: FastifyRequest, reply: FastifyReply) {
        return reply.status(200).send(await relatorioService.atrasados(request.user));
    },
};
