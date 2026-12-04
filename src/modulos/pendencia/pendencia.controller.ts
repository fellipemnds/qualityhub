import type { FastifyReply, FastifyRequest } from "fastify";
import { pendenciaService } from "./pendencia.service.js";

export const pendenciaController = {
    async listar(request: FastifyRequest, reply: FastifyReply) {
        return reply.status(200).send(await pendenciaService.listar(request.user));
    },
};
