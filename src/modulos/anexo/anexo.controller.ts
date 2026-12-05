import type { FastifyReply, FastifyRequest } from "fastify";
import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { ValidacaoError } from "../../compartilhado/errors/errors.js";
import type { PaginacaoCursorInput } from "../../compartilhado/registro/paginacao-cursor.js";
import type { AnexosDaNCQuery, EnviarAnexoQuery } from "./anexo.schema.js";
import { anexoService } from "./anexo.service.js";
import { TipoDeAnexo } from "./tipo-do-arquivo.js";

// O nome original no cabeçalho do download: a versão em ASCII para navegador antigo e a completa, codificada (RFC 6266).
// As aspas e a barra saem da versão ASCII, para o nome não fechar o cabeçalho
function disposicao(modo: "inline" | "attachment", nome: string) {
    const ascii =
        nome
            .normalize("NFD")
            .replace(/[^\x20-\x7e]/g, "")
            .replace(/["\\]/g, "_") || "anexo";
    return `${modo}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`;
}

export const anexoController = {
    async enviar(
        request: FastifyRequest<{ Params: { id: string }; Querystring: EnviarAnexoQuery; Body: Buffer }>,
        reply: FastifyReply,
    ) {
        // Um corpo JSON passa pelo leitor de JSON da API e chega aqui como objeto: só o arquivo cru serve
        if (!Buffer.isBuffer(request.body)) {
            throw new ValidacaoError("Envie o arquivo como application/octet-stream.");
        }
        const anexo = await anexoService.enviar(request.params.id, request.user, request.query.nome, request.body);

        return reply.status(201).send(anexo);
    },

    async listar(request: FastifyRequest<{ Params: { id: string }; Querystring: PaginacaoCursorInput }>) {
        return anexoService.listar(request.params.id, request.user, request.query);
    },

    async listarDaNC(request: FastifyRequest<{ Params: { id: string }; Querystring: AnexosDaNCQuery }>) {
        return anexoService.listarDaNC(request.params.id, request.user, request.query);
    },

    async baixar(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        const anexo = await anexoService.buscarParaBaixar(request.params.id, request.user);
        // O PDF sempre baixa: aberto na página, ele rodaria no endereço do sistema (TRD §8.3). A foto pode aparecer
        const modo = anexo.tipoMime === TipoDeAnexo.PDF ? "attachment" : "inline";

        return reply
            .header("content-type", anexo.tipoMime)
            .header("content-length", anexo.tamanhoBytes)
            .header("content-disposition", disposicao(modo, anexo.nomeOriginal))
            .header("cache-control", "private, no-store")
            .send(armazenamento.ler(anexo.chave));
    },

    async remover(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
        await anexoService.remover(request.params.id, request.user);

        return reply.status(204).send();
    },
};
