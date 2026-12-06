import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { COMO_ITEM, paraItem } from "../../pendencia/pendencia.repository.js";

// Só os publicados (o código nasce na publicação: o rascunho, sem ele, fica de fora, RN-11), e, com q, o código ou o
// texto principal de cada tipo contendo q, sem diferenciar maiúscula
function ondeBuscar(q: string | undefined): Prisma.RegistroWhereInput {
    const contem = { contains: q, mode: "insensitive" } as const;
    return {
        codigo: { not: null },
        ...(q && {
            OR: [
                { codigo: contem },
                { tipo: "NAO_CONFORMIDADE", naoConformidade: { titulo: contem } },
                { contencao: { descricao: contem } },
                { investigacao: { realProblema: contem } },
                { acaoCorretiva: { descricao: contem } },
            ],
        }),
    };
}

export const buscaRepository = {
    // Do mais novo ao mais antigo
    async buscar(cliente: ClientePrisma, q: string | undefined, tipo: TipoRegistro | undefined, limit: number) {
        const registros = await cliente.registro.findMany({
            where: { ...ondeBuscar(q), tipo },
            select: COMO_ITEM,
            orderBy: { id: "desc" },
            take: limit,
        });
        return registros.map(paraItem);
    },

    async contarPorTipo(cliente: ClientePrisma, q: string | undefined) {
        const grupos = await cliente.registro.groupBy({ by: ["tipo"], where: ondeBuscar(q), _count: { _all: true } });
        return Object.fromEntries(grupos.map((g) => [g.tipo, g._count._all])) as Partial<Record<TipoRegistro, number>>;
    },
};
