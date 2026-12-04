import type { FastifyReply, FastifyRequest } from "fastify";
import type { ComentarInput } from "./comentario.schema.js";
import { comentarioService } from "./comentario.service.js";

export const comentarioController = {
    async comentar(request: FastifyRequest<{ Params: { id: string }; Body: ComentarInput }>, reply: FastifyReply) {
        const comentario = await comentarioService.comentar(request.params.id, request.user, request.body);

        return reply.status(201).send(comentario);
    },
};
