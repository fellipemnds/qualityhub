import type { FastifyReply, FastifyRequest } from "fastify";
import { ValidacaoError } from "../../compartilhado/errors/errors.js";
import { fotoService } from "./foto.service.js";

export const fotoController = {
    async trocarMinha(request: FastifyRequest<{ Body: Buffer }>, reply: FastifyReply) {
        // Um corpo JSON passa pelo leitor de JSON da API e chega aqui como objeto: só o arquivo cru serve
        if (!Buffer.isBuffer(request.body)) {
            throw new ValidacaoError("Envie a foto como application/octet-stream.");
        }
        return reply.status(200).send(await fotoService.trocarMinhaFoto(request.user, request.body));
    },

    async removerMinha(request: FastifyRequest, reply: FastifyReply) {
        return reply.status(200).send(await fotoService.removerMinhaFoto(request.user));
    },

    async removerDoUsuario(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        return reply.status(200).send(await fotoService.removerFotoDoUsuario(request.user, request.params.id));
    },

    async ver(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        const foto = await fotoService.verFoto(request.params.id, (mensagem) => request.log.warn(mensagem));

        return reply
            .header("content-type", foto.tipoMime)
            .header("cache-control", "private, no-store")
            .send(foto.conteudo);
    },
};
