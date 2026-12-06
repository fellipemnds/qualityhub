import type { Prisma } from "../../generated/prisma/client.js";
import { SELECT_PESSOA_RESUMIDA } from "../pessoa/pessoa-resumida.js";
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

    // Quem respondeu o último pedido de apelido da pessoa: o aviso diz quem foi (plano C-6, pergunta 6)
    async ultimaRespostaDoApelido(tx: ClientePrisma, usuarioId: string) {
        return tx.auditoria.findFirst({
            where: { entidadeId: usuarioId, acao: { in: ["APROVAR_APELIDO", "RECUSAR_APELIDO"] } },
            orderBy: { id: "desc" },
            select: { usuario: { select: { id: true, nome: true } } },
        });
    },

    // A trilha de vários registros juntos (o histórico da NC, B7), do mais novo ao mais antigo, com o nome de quem fez.
    // O id é uuid v7, em ordem de criação: serve de ordem e de cursor. Uma página com um item a mais, para o paginar()
    async listarDosRegistros(cliente: ClientePrisma, ids: string[], pagina: { cursor?: string; limit: number }) {
        return cliente.auditoria.findMany({
            where: { entidadeId: { in: ids }, id: { lt: pagina.cursor } },
            orderBy: { id: "desc" },
            take: pagina.limit + 1,
            include: { usuario: { select: SELECT_PESSOA_RESUMIDA } },
        });
    },
};
