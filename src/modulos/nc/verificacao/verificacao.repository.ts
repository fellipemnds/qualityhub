import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import type { VerificacaoRascunhoInput } from "./verificacao.schema.js";

// A ação seguinte do PARCIALMENTE_EFICAZ, se já criada (docs/specs/acao-seguinte.md): só o id, achatado
const COM_A_SEGUINTE = { acaoSeguinte: { select: { id: true } } } as const;
const comASeguinte = <T extends { acaoSeguinte: { id: string } | null }>({ acaoSeguinte, ...verificacao }: T) => ({
    ...verificacao,
    acaoSeguinteId: acaoSeguinte?.id ?? null,
});

export const verificacaoRepository = {
    async criar(tx: ClientePrisma, dados: VerificacaoRascunhoInput & { id: string; acaoCorretivaId: string }) {
        return comASeguinte(await tx.verificacao.create({ data: dados, include: COM_A_SEGUINTE }));
    },

    async buscarPorId(tx: ClientePrisma, id: string) {
        const verificacao = await tx.verificacao.findUnique({ where: { id }, include: COM_A_SEGUINTE });
        return verificacao && comASeguinte(verificacao);
    },

    async atualizar(tx: ClientePrisma, id: string, dados: VerificacaoRascunhoInput) {
        return comASeguinte(await tx.verificacao.update({ where: { id }, data: dados, include: COM_A_SEGUINTE }));
    },

    async listar(
        tx: ClientePrisma,
        filtros: { acaoCorretivaId?: string; estado?: EstadoRegistro; cursor?: string; limit?: number },
    ) {
        return tx.verificacao.findMany({
            where: {
                acaoCorretivaId: filtros.acaoCorretivaId,
                registro: { estado: filtros.estado },
                id: { gt: filtros.cursor },
            },
            include: { registro: true, ...COM_A_SEGUINTE },
            orderBy: { id: "asc" },
            // Sem limit, todas; com limit, uma página com um item a mais, para o paginar() saber se há próxima
            take: filtros.limit === undefined ? undefined : filtros.limit + 1,
        });
    },
};
