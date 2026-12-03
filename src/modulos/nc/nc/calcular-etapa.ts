import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import { avaliarFechamentoNC, type FilhoNaGuarda, GrupoFechamento, RequisitoFechamento } from "./avaliar-fechamento.js";

// A etapa da NC (RF-16, fluxo-app.md §4): o "em que pé está" da lista e do detalhe, nunca armazenada
export const EtapaNC = {
    RASCUNHO: "RASCUNHO",
    AGUARDANDO_APROVACAO_FECHAMENTO: "AGUARDANDO_APROVACAO_FECHAMENTO",
    AGUARDANDO_CLASSIFICACAO: "AGUARDANDO_CLASSIFICACAO",
    EM_INVESTIGACAO: "EM_INVESTIGACAO",
    AGUARDANDO_CONTENCAO: "AGUARDANDO_CONTENCAO",
    PRONTA_PARA_FECHAMENTO: "PRONTA_PARA_FECHAMENTO",
    FECHADA_ACAO_EM_EXECUCAO: "FECHADA_ACAO_EM_EXECUCAO",
    FECHADA_EM_VERIFICACAO: "FECHADA_EM_VERIFICACAO",
    CONCLUIDA: "CONCLUIDA",
} as const;

export type EtapaNC = (typeof EtapaNC)[keyof typeof EtapaNC];

// Uma Ação Corretiva ou Verificação como a etapa a vê: o estado e o prazo (um dia, @db.Date)
export type ItemComPrazo = { estado: EstadoRegistro; prazo: Date | null };

// Tudo já carregado do banco: a função não consulta nada
export type DadosEtapaNC = {
    estado: EstadoRegistro;
    classificacoes: FilhoNaGuarda[];
    investigacoes: FilhoNaGuarda[];
    contencoes: FilhoNaGuarda[];
    acoes: ItemComPrazo[];
    verificacoes: ItemComPrazo[];
    reaberturas: number;
};

export type EtapaComIndicadores = {
    etapa: EtapaNC;
    contencaoEmAndamento: boolean;
    prazoVencido: boolean;
    reaberta: boolean;
};

// As regras 4 a 7 são a guarda de fechamento (RN-21), só o grupo dos filhos: a etapa aponta o primeiro requisito que
// falta. Uma definição só do que é "classificação fechada", "investigação pendente" e "contenção pendente"
const ETAPA_DO_REQUISITO: Partial<Record<RequisitoFechamento, EtapaNC>> = {
    [RequisitoFechamento.CLASSIFICACAO_FECHADA]: EtapaNC.AGUARDANDO_CLASSIFICACAO,
    [RequisitoFechamento.INVESTIGACOES_FECHADAS]: EtapaNC.EM_INVESTIGACAO,
    [RequisitoFechamento.CONTENCOES_RESOLVIDAS]: EtapaNC.AGUARDANDO_CONTENCAO,
};

function etapaDosFilhos(dados: DadosEtapaNC): EtapaNC {
    const faltando = avaliarFechamentoNC({ ...dados, riscosRevisados: null, mudancasSGQ: null, temAprovador: false })
        .filter((item) => item.grupo === GrupoFechamento.FILHOS && !item.atendido)
        .map((item) => ETAPA_DO_REQUISITO[item.requisito]);
    return faltando[0] ?? EtapaNC.PRONTA_PARA_FECHAMENTO;
}

const terminado = (estado: EstadoRegistro) => estado === "FECHADO" || estado === "CANCELADO";

// O prazo é um dia: vence quando o dia dele já passou (o prazo de hoje ainda vale hoje). Os dias em UTC, como o banco
// guarda o @db.Date
const dia = (data: Date) => data.toISOString().slice(0, 10);

// Etapa e indicadores da NC (fluxo-app.md §4). Função pura — o "hoje" vem de fora —, testada sem banco
export function calcularEtapa(dados: DadosEtapaNC, hoje: Date): EtapaComIndicadores {
    const indicadores = {
        contencaoEmAndamento: dados.contencoes.some((c) => c.estado === "ABERTO" || c.estado === "EM_APROVACAO"),
        prazoVencido: [...dados.acoes, ...dados.verificacoes].some(
            (item) => !terminado(item.estado) && item.prazo !== null && dia(item.prazo) < dia(hoje),
        ),
        reaberta: dados.reaberturas > 0,
    };
    return { etapa: etapa(dados), ...indicadores };
}

function etapa(dados: DadosEtapaNC): EtapaNC {
    switch (dados.estado) {
        case "RASCUNHO":
            return EtapaNC.RASCUNHO;
        case "EM_APROVACAO":
            return EtapaNC.AGUARDANDO_APROVACAO_FECHAMENTO;
        // A cancelada mostra onde parou (Matthew, 2026-11-03): o badge do estado já diz que foi cancelada
        case "CANCELADO":
        case "ABERTO":
            return etapaDosFilhos(dados);
        case "FECHADO":
            if (dados.acoes.some((a) => !terminado(a.estado))) {
                return EtapaNC.FECHADA_ACAO_EM_EXECUCAO;
            }
            if (dados.verificacoes.some((v) => !terminado(v.estado))) {
                return EtapaNC.FECHADA_EM_VERIFICACAO;
            }
            return EtapaNC.CONCLUIDA;
    }
}
