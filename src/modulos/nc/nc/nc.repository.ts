import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { LIMITE_PADRAO_PAGINACAO } from "../../../compartilhado/registro/paginacao-cursor.js";
import type { NCFiltrosListagemInput, NCRascunhoInput } from "./nc.schema.js";

const comRegistro = { include: { registro: { select: { id: true, codigo: true, estado: true, criadoEm: true } } } };

// Os filhos da NC, com o que a etapa (calcularEtapa) e o resumo do detalhe precisam, numa consulta só (T08). As
// verificações pendem das ações; a aprovação do plano vem junto, para o planoAprovado sair daqui (esquema §4.2)
export const INCLUIR_FILHOS = {
    registro: { include: { _count: { select: { reaberturas: true } } } },
    classificacoes: comRegistro,
    contencoes: comRegistro,
    investigacoes: comRegistro,
    acoesCorretivas: {
        include: {
            registro: {
                select: {
                    id: true,
                    codigo: true,
                    estado: true,
                    criadoEm: true,
                    aprovacoes: { where: { portao: "PLANO", decisao: "APROVADO" }, select: { id: true }, take: 1 },
                },
            },
            verificacoes: comRegistro,
        },
    },
} as const;

// A lista leva também o setor e os responsáveis (a coluna "Com quem" da T-04 e o B39); o detalhe já os tem por fora
const INCLUIR_NA_LISTA = {
    ...INCLUIR_FILHOS,
    setor: { select: { id: true, nome: true } },
    registro: {
        include: {
            _count: { select: { reaberturas: true } },
            atribuicoes: {
                where: { funcao: "COLABORADOR" },
                select: { usuario: { select: { id: true, nome: true } } },
                orderBy: { atribuidoEm: "asc" },
            },
        },
    },
} as const;

export const ncRepository = {
    async criar(tx: ClientePrisma, dados: NCRascunhoInput & { id: string }) {
        return tx.naoConformidade.create({ data: dados });
    },

    async buscarPorId(tx: ClientePrisma, id: string) {
        return tx.naoConformidade.findUnique({
            where: { id },
        });
    },

    async buscarComFilhos(tx: ClientePrisma, id: string) {
        return tx.naoConformidade.findUniqueOrThrow({ where: { id }, include: INCLUIR_FILHOS });
    },

    async atualizar(tx: ClientePrisma, id: string, dados: NCRascunhoInput) {
        return tx.naoConformidade.update({
            where: { id },
            data: dados,
        });
    },

    // `hoje` é a meia-noite UTC do dia de São Paulo, como o @db.Date guarda o prazo: vencido é o prazo antes dele
    async listar(tx: ClientePrisma, atorId: string, filtros: NCFiltrosListagemInput, hoje: Date) {
        const terminados: EstadoRegistro[] = ["FECHADO", "CANCELADO"];
        const vencida = { prazo: { lt: hoje }, registro: { estado: { notIn: terminados } } };
        return tx.naoConformidade.findMany({
            where: {
                registro: {
                    estado: filtros.estado,
                    ...(filtros.minhas ? { atribuicoes: { some: { usuarioId: atorId } } } : {}),
                    // A mesma regra da triagem (pendencia.repository.ts): publicada e ainda sem aprovador
                    ...(filtros.semAprovador
                        ? {
                              AND: [
                                  { estado: { in: ["ABERTO", "EM_APROVACAO"] } },
                                  { atribuicoes: { none: { funcao: "APROVADOR" } } },
                              ],
                          }
                        : {}),
                },
                ...(filtros.busca
                    ? {
                          OR: [
                              { titulo: { contains: filtros.busca, mode: "insensitive" } },
                              { registro: { codigo: { contains: filtros.busca, mode: "insensitive" } } },
                          ],
                      }
                    : {}),
                ...(filtros.vencido
                    ? {
                          acoesCorretivas: {
                              some: { OR: [vencida, { verificacoes: { some: vencida } }] },
                          },
                      }
                    : {}),
                setorId: filtros.setorId,
                ...(filtros.classificacao
                    ? { classificacoes: { some: { valor: filtros.classificacao, registro: { estado: "FECHADO" } } } }
                    : {}),
                origem: filtros.origem,
                detectadoEm: { gte: filtros.de, lte: filtros.ate },
                id: { gt: filtros.cursor },
            },
            include: INCLUIR_NA_LISTA,
            orderBy: { id: "asc" },
            take: (filtros.limit ?? LIMITE_PADRAO_PAGINACAO) + 1,
        });
    },
};
