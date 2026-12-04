import type { ClassificacaoHipotese } from "../../../compartilhado/entidades/classificacao-hipotese.js";
import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import type { ItemChecklist } from "../../../compartilhado/registro/checklist.js";
import { hipoteseFechamentoSchema } from "./hipotese.schema.js";

// Os requisitos da RN-24 que olham outras linhas: as ações e as hipóteses (M6, Q26). Os campos do A3 continuam no
// schema de fechamento da investigação
export const RequisitoSubmissaoInvestigacao = {
    PLANOS_APROVADOS: "PLANOS_APROVADOS",
    HIPOTESES_COMPLETAS: "HIPOTESES_COMPLETAS",
    CAUSA_DIRETA_DEFINIDA: "CAUSA_DIRETA_DEFINIDA",
} as const;

export type RequisitoSubmissaoInvestigacao =
    (typeof RequisitoSubmissaoInvestigacao)[keyof typeof RequisitoSubmissaoInvestigacao];

export type ItemSubmissaoInvestigacao = ItemChecklist<RequisitoSubmissaoInvestigacao>;

// Uma ação ligada à investigação como a guarda a vê; "plano aprovado" vem das decisões registradas (esquema §4.2)
export type AcaoNaGuarda = { id: string; codigo: string | null; estado: EstadoRegistro; planoAprovado: boolean };

// Uma hipótese como a guarda a vê, na ordem de criação (a mesma da tela, que as numera H1, H2...)
export type HipoteseNaGuarda = {
    id: string;
    descricao: string | null;
    numeroIshikawa: number | null;
    comoVerificar: string | null;
    classificacao: ClassificacaoHipotese | null;
};

// Tudo já carregado do banco: a função não consulta nada
export type DadosSubmissaoInvestigacao = {
    acoes: AcaoNaGuarda[];
    hipoteses: HipoteseNaGuarda[];
};

// Guarda de submissão da investigação (RN-24, esquema §4.3): toda ação não cancelada ligada a ela precisa estar com o
// plano aprovado (sem nenhuma ação, também pode ser submetida, PRD Q17); toda hipótese completa (descrição, causa do
// Ishikawa, como verificar e classificação); e ao menos uma de causa direta, o que pede ao menos uma hipótese (Q26).
// Função pura, como a avaliarFechamentoNC
export function avaliarSubmissaoInvestigacao(dados: DadosSubmissaoInvestigacao): ItemSubmissaoInvestigacao[] {
    const acoesPendentes = dados.acoes
        .filter((acao) => acao.estado !== "CANCELADO" && !acao.planoAprovado)
        .map((acao) => ({ id: acao.id, codigo: acao.codigo }));
    const planosAprovados = acoesPendentes.length === 0;
    // A hipótese não tem código: o pendente leva o número da tela, para a recusa dizer qual
    const hipotesesPendentes = dados.hipoteses
        .map((hipotese, i) => ({ hipotese, codigo: `H${i + 1}` }))
        .filter(({ hipotese }) => !hipoteseFechamentoSchema.safeParse(hipotese).success)
        .map(({ hipotese, codigo }) => ({ id: hipotese.id, codigo }));
    const hipotesesCompletas = hipotesesPendentes.length === 0;
    const causaDireta = dados.hipoteses.some((hipotese) => hipotese.classificacao === "CAUSA_DIRETA");

    return [
        {
            requisito: RequisitoSubmissaoInvestigacao.PLANOS_APROVADOS,
            atendido: planosAprovados,
            mensagem: planosAprovados
                ? "Planos das ações corretivas aprovados"
                : "Falta aprovar o plano das ações corretivas",
            pendentes: acoesPendentes,
        },
        {
            requisito: RequisitoSubmissaoInvestigacao.HIPOTESES_COMPLETAS,
            atendido: hipotesesCompletas,
            mensagem: hipotesesCompletas
                ? "Hipóteses completas"
                : "Completar a hipótese (descrição, causa do Ishikawa, como verificar e classificação)",
            pendentes: hipotesesPendentes,
        },
        {
            requisito: RequisitoSubmissaoInvestigacao.CAUSA_DIRETA_DEFINIDA,
            atendido: causaDireta,
            mensagem: causaDireta ? "Hipótese de causa direta definida" : "Classificar uma hipótese como causa direta",
            pendentes: [],
        },
    ];
}
