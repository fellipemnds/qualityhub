import type { FastifyRequest } from "fastify";
import type { BuscaQuery } from "./busca.schema.js";
import { buscaService } from "./busca.service.js";

export const buscaController = {
    async buscar(request: FastifyRequest<{ Querystring: BuscaQuery }>) {
        return buscaService.buscar(request.user, request.query);
    },
};
