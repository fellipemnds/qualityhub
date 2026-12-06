import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import { SELECT_PESSOA_RESUMIDA } from "../../../compartilhado/pessoa/pessoa-resumida.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { LIMITE_PADRAO_PAGINACAO } from "../../../compartilhado/registro/paginacao-cursor.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type { EtapaNC } from "./calcular-etapa.js";
import type { NCFiltrosListagemInput, NCRascunhoInput } from "./nc.schema.js";

// Publicada e ainda não terminada: o "38 abertas" da T-04 e o filtro emAndamento
const EM_ANDAMENTO: EstadoRegistro[] = ["ABERTO", "EM_APROVACAO"];

// Publicada e não cancelada: o filtro publicada, o recorte dos relatórios (relatorio.repository.ts, C-5 5.4)
const PUBLICADA: EstadoRegistro[] = [...EM_ANDAMENTO, "FECHADO"];

type FiltrosDaLista = Omit<NCFiltrosListagemInput, "cursor" | "limit">;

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
// Os responsáveis de um item (os colaboradores, sem o aprovador), por ordem de chegada: o "Com quem" da lista e as
// pessoas das pendências
export const RESPONSAVEIS = {
    where: { funcao: "COLABORADOR" },
    select: { usuario: { select: SELECT_PESSOA_RESUMIDA } },
    orderBy: { atribuidoEm: "asc" },
} as const;

export const INCLUIR_NA_LISTA = {
    ...INCLUIR_FILHOS,
    setor: { select: { id: true, nome: true } },
    registro: { include: { _count: { select: { reaberturas: true } }, atribuicoes: RESPONSAVEIS } },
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

    async listar(tx: ClientePrisma, atorId: string, filtros: NCFiltrosListagemInput, hoje: Date) {
        return tx.naoConformidade.findMany({
            where: { ...ondeDaLista(atorId, filtros, hoje), id: { gt: filtros.cursor } },
            include: INCLUIR_NA_LISTA,
            orderBy: { id: "asc" },
            take: (filtros.limit ?? LIMITE_PADRAO_PAGINACAO) + 1,
        });
    },

    // As contagens da T-04 (3.2): o mesmo filtro da lista, sem a paginação
    async contar(tx: ClientePrisma, atorId: string, filtros: FiltrosDaLista, hoje: Date) {
        return tx.naoConformidade.count({ where: ondeDaLista(atorId, filtros, hoje) });
    },

    // O "38 abertas" do topo: publicadas e ainda não terminadas
    async contarAbertas(tx: ClientePrisma) {
        return tx.naoConformidade.count({ where: { registro: { estado: { in: EM_ANDAMENTO } } } });
    },
};

// O filtro da lista, o mesmo na página e na contagem (as abas e o "Mostrando X de Y" contam o que a lista mostra).
// `hoje` é a meia-noite UTC do dia de São Paulo, como o @db.Date guarda o prazo: vencido é o prazo antes dele
function ondeDaLista(atorId: string, filtros: FiltrosDaLista, hoje: Date): Prisma.NaoConformidadeWhereInput {
    const terminados: EstadoRegistro[] = ["FECHADO", "CANCELADO"];
    const vencida = { prazo: { lt: hoje }, registro: { estado: { notIn: terminados } } };
    return {
        registro: {
            estado: {
                equals: filtros.estado,
                in: filtros.emAndamento ? EM_ANDAMENTO : filtros.publicada ? PUBLICADA : undefined,
            },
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
        ...(filtros.etapa ? { AND: [ONDE_DA_ETAPA[filtros.etapa]] } : {}),
    };
}

// A etapa como filtro do banco: a mesma regra do calcularEtapa (a guarda RN-21 só nos filhos, e o andamento das ações
// depois de fechada), escrita de novo porque a etapa não é guardada. A trava é o teste "GET /nc?etapa" do
// nc.routes.test.ts, que confere as nove contra a etapa calculada
type Onde = Prisma.NaoConformidadeWhereInput;
const naoTerminado = { notIn: ["FECHADO", "CANCELADO"] as EstadoRegistro[] };
const classificada: Onde = { classificacoes: { some: { registro: { estado: "FECHADO" } } } };
const investigada: Onde = {
    AND: [
        { investigacoes: { some: { registro: { estado: "FECHADO" } } } },
        { investigacoes: { none: { registro: { estado: naoTerminado } } } },
    ],
};
const semContencaoPendente: Onde = { contencoes: { none: { registro: { estado: naoTerminado } } } };
const acaoEmAberto: Onde = { acoesCorretivas: { some: { registro: { estado: naoTerminado } } } };
const verificacaoEmAberto: Onde = {
    acoesCorretivas: { some: { verificacoes: { some: { registro: { estado: naoTerminado } } } } },
};
const pelosFilhos: Onde = { registro: { estado: { in: ["ABERTO", "CANCELADO"] as EstadoRegistro[] } } };
const fechada: Onde = { registro: { estado: "FECHADO" } };

const ONDE_DA_ETAPA: Record<EtapaNC, Onde> = {
    RASCUNHO: { registro: { estado: "RASCUNHO" } },
    AGUARDANDO_APROVACAO_FECHAMENTO: { registro: { estado: "EM_APROVACAO" } },
    AGUARDANDO_CLASSIFICACAO: { ...pelosFilhos, NOT: classificada },
    EM_INVESTIGACAO: { AND: [pelosFilhos, classificada, { NOT: investigada }] },
    AGUARDANDO_CONTENCAO: { AND: [pelosFilhos, classificada, investigada, { NOT: semContencaoPendente }] },
    PRONTA_PARA_FECHAMENTO: { AND: [pelosFilhos, classificada, investigada, semContencaoPendente] },
    FECHADA_ACAO_EM_EXECUCAO: { AND: [fechada, acaoEmAberto] },
    FECHADA_EM_VERIFICACAO: { AND: [fechada, { NOT: acaoEmAberto }, verificacaoEmAberto] },
    CONCLUIDA: { AND: [fechada, { NOT: acaoEmAberto }, { NOT: verificacaoEmAberto }] },
};
