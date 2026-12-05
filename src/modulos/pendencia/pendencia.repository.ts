import { diaEmSaoPaulo } from "../../compartilhado/datas/hoje-em-sao-paulo.js";
import type { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { INCLUIR_NA_LISTA, RESPONSAVEIS } from "../nc/nc/nc.repository.js";

const NC = { select: { id: true, titulo: true, registro: { select: { codigo: true } } } } as const;

// O item e a NC dele, por qualquer um dos seis tipos (a Verificação chega à NC pela ação corretiva), o prazo de quem
// tem um (a ação corretiva e a verificação), o texto principal de cada tipo e os responsáveis (a T-03, 3.5)
export const COMO_ITEM = {
    id: true,
    tipo: true,
    codigo: true,
    estado: true,
    atualizadoEm: true,
    atribuicoes: RESPONSAVEIS,
    naoConformidade: NC,
    contencao: { select: { naoConformidade: NC, descricao: true } },
    classificacao: { select: { naoConformidade: NC, valor: true } },
    investigacao: { select: { naoConformidade: NC, realProblema: true } },
    acaoCorretiva: { select: { naoConformidade: NC, prazo: true, descricao: true } },
    verificacao: {
        select: {
            prazo: true,
            acaoCorretiva: { select: { naoConformidade: NC, registro: { select: { codigo: true } } } },
        },
    },
} satisfies Prisma.RegistroSelect;

type RegistroLido = Prisma.RegistroGetPayload<{ select: typeof COMO_ITEM }>;

export function paraItem(r: RegistroLido) {
    const nc =
        r.naoConformidade ??
        r.contencao?.naoConformidade ??
        r.classificacao?.naoConformidade ??
        r.investigacao?.naoConformidade ??
        r.acaoCorretiva?.naoConformidade ??
        r.verificacao?.acaoCorretiva.naoConformidade;

    // Não acontece: todo Registro tem a linha do tipo dele (a chave compartilhada)
    if (!nc) {
        throw new Error(`Item ${r.id} sem a linha do tipo ${r.tipo}`);
    }

    // O texto principal do tipo (o mesmo do rotuloDoItem da tela): só um dos seis existe. A verificação não tem texto
    // próprio: o dela é o código da ação de onde veio
    const texto =
        (r.tipo === "NAO_CONFORMIDADE" ? nc.titulo : null) ??
        r.contencao?.descricao ??
        r.classificacao?.valor ??
        r.investigacao?.realProblema ??
        r.acaoCorretiva?.descricao ??
        r.verificacao?.acaoCorretiva.registro.codigo ??
        null;

    return {
        registro: { id: r.id, tipo: r.tipo, codigo: r.codigo, estado: r.estado },
        nc: { id: nc.id, codigo: nc.registro.codigo, titulo: nc.titulo },
        prazo: r.acaoCorretiva?.prazo ?? r.verificacao?.prazo ?? null,
        texto,
        atualizadoEm: r.atualizadoEm,
        responsaveis: r.atribuicoes.map((a) => a.usuario),
    };
}

const DIAS_PARA_A_ACAO_SEGUINTE = 7;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

const doColaborador = (usuarioId: string) => ({ atribuicoes: { some: { usuarioId, funcao: "COLABORADOR" as const } } });

// Cada consulta na ordem da criação (o id é um UUID v7) e com o teto que o service passar
export const pendenciaRepository = {
    async aprovar(cliente: ClientePrisma, usuarioId: string, teto: number) {
        const registros = await cliente.registro.findMany({
            where: { estado: "EM_APROVACAO", atribuicoes: { some: { usuarioId, funcao: "APROVADOR" } } },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },

    // Os itens abertos da pessoa, com a última decisão de cada um: o service fica com os reprovados.
    // shortcut: lê todos os abertos da pessoa (sem teto) para achar a última decisão; trocar por SQL se alguém
    // colaborar em milhares de itens abertos
    async abertosComUltimaDecisao(cliente: ClientePrisma, usuarioId: string) {
        const registros = await cliente.registro.findMany({
            where: { estado: "ABERTO", ...doColaborador(usuarioId) },
            select: {
                ...COMO_ITEM,
                aprovacoes: {
                    orderBy: [{ decididoEm: "desc" }, { id: "desc" }],
                    take: 1,
                    select: { decisao: true, motivo: true },
                },
            },
            orderBy: { id: "asc" },
        });
        return registros.map((r) => ({ ...paraItem(r), ultimaDecisao: r.aprovacoes[0] ?? null }));
    },

    async rascunhos(cliente: ClientePrisma, usuarioId: string, teto: number) {
        const registros = await cliente.registro.findMany({
            where: { estado: "RASCUNHO", ...doColaborador(usuarioId) },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },

    // A ação com o plano aprovado (a aprovação do portão PLANO, como no planoAprovado): falta executar
    async executar(cliente: ClientePrisma, usuarioId: string, teto: number) {
        const registros = await cliente.registro.findMany({
            where: {
                tipo: "ACAO_CORRETIVA",
                estado: "ABERTO",
                ...doColaborador(usuarioId),
                aprovacoes: { some: { portao: "PLANO", decisao: "APROVADO" } },
            },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },

    async verificar(cliente: ClientePrisma, usuarioId: string, teto: number) {
        const registros = await cliente.registro.findMany({
            where: { tipo: "VERIFICACAO", estado: "ABERTO", ...doColaborador(usuarioId) },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },

    // As NCs abertas da pessoa, com os filhos: o service fica com as prontas para fechamento (a etapa da lista de NCs).
    // shortcut: lê todas as NCs abertas da pessoa, com os filhos; trocar por SQL se alguém colaborar em centenas
    async ncsAbertasComFilhos(cliente: ClientePrisma, usuarioId: string) {
        return cliente.naoConformidade.findMany({
            where: { registro: { estado: "ABERTO", ...doColaborador(usuarioId) } },
            include: INCLUIR_NA_LISTA,
            orderBy: { id: "asc" },
        });
    },

    // A verificação parcialmente eficaz sem a ação seguinte, numa NC não cancelada (docs/specs/acao-seguinte.md): do
    // responsável pela ação anterior, ou todas (usuarioId nulo: o gerente). O prazo é de 7 dias depois da conclusão (o
    // atualizadoEm: a verificação fechada não muda mais)
    async acaoSeguinte(cliente: ClientePrisma, usuarioId: string | null, teto: number) {
        const registros = await cliente.registro.findMany({
            where: {
                tipo: "VERIFICACAO",
                estado: "FECHADO",
                verificacao: {
                    resultado: "PARCIALMENTE_EFICAZ",
                    acaoSeguinte: { is: null },
                    acaoCorretiva: {
                        naoConformidade: { registro: { estado: { not: "CANCELADO" } } },
                        ...(usuarioId !== null && { registro: doColaborador(usuarioId) }),
                    },
                },
            },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map((r) => ({
            ...paraItem(r),
            prazo: new Date(Date.parse(diaEmSaoPaulo(r.atualizadoEm)) + DIAS_PARA_A_ACAO_SEGUINTE * UM_DIA_MS),
        }));
    },

    // As NCs com menção à pessoa ainda não vista (esquema §4.4): uma por NC, por mais menções que tenha
    async mencionado(cliente: ClientePrisma, usuarioId: string, teto: number) {
        const registros = await cliente.registro.findMany({
            where: {
                tipo: "NAO_CONFORMIDADE",
                naoConformidade: {
                    comentarios: { some: { mencoesDeUsuario: { some: { usuarioId, vistaEm: null } } } },
                },
            },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },

    // Publicados sem aprovador (RN-46), dos tipos que têm aprovação
    async semAprovador(cliente: ClientePrisma, tipos: TipoRegistro[], teto: number) {
        const registros = await cliente.registro.findMany({
            where: {
                estado: { in: ["ABERTO", "EM_APROVACAO"] },
                tipo: { in: tipos },
                atribuicoes: { none: { funcao: "APROVADOR" } },
            },
            select: COMO_ITEM,
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map(paraItem);
    },
};
