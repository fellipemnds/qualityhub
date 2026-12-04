import type { Prisma } from "../../generated/prisma/client.js";
import type { ClientePrisma } from "../prisma/tipos.js";
import type { AcaoAuditada } from "./acoes-auditadas.js";

export const auditoriaRepository = {
    async registrar(
        tx: ClientePrisma,
        dados: {
            entidade: string;
            entidadeId: string;
            acao: AcaoAuditada;
            usuarioId: string;
            antes?: unknown;
            depois?: unknown;
        },
    ) {
        return tx.auditoria.create({
            data: {
                entidade: dados.entidade,
                entidadeId: dados.entidadeId,
                acao: dados.acao,
                usuarioId: dados.usuarioId,
                antes: dados.antes as Prisma.InputJsonValue | undefined,
                depois: dados.depois as Prisma.InputJsonValue | undefined,
            },
        });
    },

    async listarPorEntidade(tx: ClientePrisma, entidadeId: string) {
        return tx.auditoria.findMany({
            where: { entidadeId },
            orderBy: { registradoEm: "desc" },
        });
    },

    // A trilha de vários registros juntos (o histórico da NC, B7), do mais novo ao mais antigo, com o nome de quem fez.
    // shortcut: as 500 mais novas, sem paginação; paginar se uma NC passar disso
    async listarDosRegistros(cliente: ClientePrisma, ids: string[]) {
        return cliente.auditoria.findMany({
            where: { entidadeId: { in: ids } },
            orderBy: [{ registradoEm: "desc" }, { id: "desc" }],
            take: 500,
            include: { usuario: { select: { nome: true } } },
        });
    },
};
