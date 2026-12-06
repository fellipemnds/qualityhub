import { SELECT_PESSOA_RESUMIDA } from "../../compartilhado/pessoa/pessoa-resumida.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import { daNC } from "../../compartilhado/registro/registro.repository.js";

const COMO_RESPOSTA = {
    id: true,
    registroId: true,
    nomeOriginal: true,
    tipoMime: true,
    tamanhoBytes: true,
    enviadoEm: true,
    chave: true,
    enviadoPor: { select: SELECT_PESSOA_RESUMIDA },
} as const;

export const anexoRepository = {
    async criar(
        tx: ClientePrisma,
        dados: {
            registroId: string;
            nomeOriginal: string;
            tipoMime: string;
            tamanhoBytes: number;
            chave: string;
            enviadoPorId: string;
        },
    ) {
        return tx.anexo.create({ data: dados, select: COMO_RESPOSTA });
    },

    async buscarPorId(cliente: ClientePrisma, id: string) {
        return cliente.anexo.findUnique({ where: { id }, select: COMO_RESPOSTA });
    },

    // O id é um uuid v7: a ordem dele é a do envio
    async listarDoRegistro(cliente: ClientePrisma, registroId: string, cursor: string | undefined, limit: number) {
        return cliente.anexo.findMany({
            where: { registroId, id: { gt: cursor } },
            select: COMO_RESPOSTA,
            orderBy: { id: "asc" },
            take: limit + 1,
        });
    },

    async listarDaNC(
        cliente: ClientePrisma,
        ncId: string,
        filtros: { busca?: string; cursor?: string; limit: number },
    ) {
        return cliente.anexo.findMany({
            where: {
                registro: daNC(ncId),
                nomeOriginal: filtros.busca ? { contains: filtros.busca, mode: "insensitive" } : undefined,
                id: { gt: filtros.cursor },
            },
            select: COMO_RESPOSTA,
            orderBy: { id: "asc" },
            take: filtros.limit + 1,
        });
    },

    async chavesDoRegistro(cliente: ClientePrisma, registroId: string) {
        const anexos = await cliente.anexo.findMany({ where: { registroId }, select: { chave: true } });
        return anexos.map((anexo) => anexo.chave);
    },

    async excluir(tx: ClientePrisma, id: string) {
        return tx.anexo.delete({ where: { id } });
    },
};
