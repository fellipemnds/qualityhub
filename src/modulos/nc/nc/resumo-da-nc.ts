import { calcularEtapa } from "./calcular-etapa.js";
import type { ncRepository } from "./nc.repository.js";

export type NCComFilhos = NonNullable<Awaited<ReturnType<typeof ncRepository.buscarComFilhos>>>;

type ComRegistro = {
    registro: { id: string; codigo: string | null; estado: NCComFilhos["registro"]["estado"]; criadoEm: Date };
};

const basico = ({ registro }: ComRegistro) => ({
    id: registro.id,
    codigo: registro.codigo,
    estado: registro.estado,
    criadoEm: registro.criadoEm,
});

const comoFilho = ({ registro }: ComRegistro) => ({
    id: registro.id,
    codigo: registro.codigo,
    estado: registro.estado,
});

// A etapa, os indicadores e os filhos de uma NC já carregada com o INCLUIR_FILHOS (T08). O "hoje" vem de fora, no
// formato "AAAA-MM-DD" do hojeEmSaoPaulo: o calcularEtapa compara dias
export function resumoDaNC(nc: NCComFilhos, hoje: string) {
    const verificacoes = nc.acoesCorretivas.flatMap((acao) =>
        acao.verificacoes.map((v) => ({ ...v, codigoDaAcao: acao.registro.codigo })),
    );

    const { etapa, ...indicadores } = calcularEtapa(
        {
            estado: nc.registro.estado,
            classificacoes: nc.classificacoes.map(comoFilho),
            investigacoes: nc.investigacoes.map(comoFilho),
            contencoes: nc.contencoes.map(comoFilho),
            acoes: nc.acoesCorretivas.map((a) => ({ estado: a.registro.estado, prazo: a.prazo })),
            verificacoes: verificacoes.map((v) => ({ estado: v.registro.estado, prazo: v.prazo })),
            reaberturas: nc.registro._count.reaberturas,
        },
        new Date(`${hoje}T00:00:00.000Z`),
    );

    const filhos = {
        classificacoes: nc.classificacoes.map((c) => ({ ...basico(c), valor: c.valor })),
        contencoes: nc.contencoes.map((c) => ({ ...basico(c), descricao: c.descricao })),
        investigacoes: nc.investigacoes.map((i) => ({ ...basico(i), realProblema: i.realProblema })),
        acoesCorretivas: nc.acoesCorretivas.map((a) => ({
            ...basico(a),
            descricao: a.descricao,
            prazo: a.prazo,
            investigacaoId: a.investigacaoId,
            planoAprovado: a.registro.aprovacoes.length > 0,
        })),
        verificacoes: verificacoes.map((v) => ({
            ...basico(v),
            prazo: v.prazo,
            acaoCorretivaId: v.acaoCorretivaId,
            codigoDaAcao: v.codigoDaAcao,
        })),
    };

    return { etapa, indicadores, filhos };
}
