import { meiaNoiteUtc } from "../../compartilhado/datas/dia-de-calendario.js";
import { diaEmSaoPaulo, hojeEmSaoPaulo } from "../../compartilhado/datas/hoje-em-sao-paulo.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import { ClassificacaoNC } from "../../compartilhado/entidades/classificacao-nc.js";
import { ResultadoVerificacao } from "../../compartilhado/entidades/resultado-verificacao.js";
import { SemPermissaoError } from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { type Periodo, periodoAnterior, resolverPeriodo } from "./periodo.js";
import { relatorioRepository } from "./relatorio.repository.js";

export const TETO_ATRASADOS = 200;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

function exigirRelatorios(ator: Ator) {
    if (!temPapel(ator, "GERAR_RELATORIOS")) {
        throw new SemPermissaoError("Você não tem permissões suficientes para ver relatórios.");
    }
}

// Conta por uma chave, do maior para o menor (empate: na ordem em que apareceu)
function contar<T>(itens: T[], chave: (item: T) => string) {
    const contagem = new Map<string, { item: T; quantidade: number }>();
    for (const item of itens) {
        const atual = contagem.get(chave(item));
        contagem.set(chave(item), { item, quantidade: (atual?.quantidade ?? 0) + 1 });
    }
    return [...contagem.values()].sort((a, b) => b.quantidade - a.quantidade);
}

const ncsDetectadas = ({ de, ate }: Periodo) =>
    relatorioRepository.ncsDetectadas(prisma, meiaNoiteUtc(de), meiaNoiteUtc(ate));

function porSetorEOrigem(ncs: Awaited<ReturnType<typeof ncsDetectadas>>) {
    return {
        total: ncs.length,
        porSetor: contar(ncs, (nc) => String(nc.setor?.id ?? "")).map(({ item, quantidade }) => ({
            setorId: item.setor?.id ?? null,
            setor: item.setor?.nome ?? null,
            quantidade,
        })),
        porOrigem: contar(ncs, (nc) => nc.origem ?? "").map(({ item, quantidade }) => ({
            origem: item.origem,
            quantidade,
        })),
    };
}

const inicioDoHistorico = async () =>
    (await relatorioRepository.inicioDoHistorico(prisma))?.toISOString().slice(0, 10) ?? null;

const dentro = (dia: string, { de, ate }: Periodo) => de <= dia && dia <= ate;

// Os instantes que cobrem o anterior e o período em qualquer fuso, com um dia de folga em cada ponta; o recorte fino é
// pelo dia em São Paulo (diaEmSaoPaulo)
const janelaDeInstantes = (anterior: Periodo, periodo: Periodo) => ({
    desde: new Date(meiaNoiteUtc(anterior.de).getTime() - UM_DIA_MS),
    antes: new Date(meiaNoiteUtc(periodo.ate).getTime() + 2 * UM_DIA_MS),
});

const umaCasa = (valor: number) => Math.round(valor * 10) / 10;

const media = (dias: number[]) => ({
    fechadas: dias.length,
    mediaDias: dias.length === 0 ? null : umaCasa(dias.reduce((soma, d) => soma + d, 0) / dias.length),
});

// Todo mês que o período toca, como "AAAA-MM"
function mesesDoPeriodo({ de, ate }: Periodo) {
    const meses: string[] = [];
    let [ano, mes] = [Number(de.slice(0, 4)), Number(de.slice(5, 7))];
    for (let atual = de.slice(0, 7); atual <= ate.slice(0, 7); atual = `${ano}-${String(mes).padStart(2, "0")}`) {
        meses.push(atual);
        [ano, mes] = mes === 12 ? [ano + 1, 1] : [ano, mes + 1];
    }
    return meses;
}

export const relatorioService = {
    async ncsAbertas(ator: Ator, pedido: Partial<Periodo>) {
        exigirRelatorios(ator);
        const periodo = resolverPeriodo(pedido, hojeEmSaoPaulo());
        const anterior = periodoAnterior(periodo);
        const [ncs, ncsDoAnterior, inicio] = await Promise.all([
            ncsDetectadas(periodo),
            ncsDetectadas(anterior),
            inicioDoHistorico(),
        ]);

        return {
            periodo,
            inicioDoHistorico: inicio,
            ...porSetorEOrigem(ncs),
            anterior: { periodo: anterior, ...porSetorEOrigem(ncsDoAnterior) },
        };
    },

    async tempoFechamento(ator: Ator, pedido: Partial<Periodo>) {
        exigirRelatorios(ator);
        const periodo = resolverPeriodo(pedido, hojeEmSaoPaulo());
        const anterior = periodoAnterior(periodo);
        const { desde, antes } = janelaDeInstantes(anterior, periodo);
        const [aprovacoes, inicio] = await Promise.all([
            relatorioRepository.fechamentosDeNC(prisma, desde, antes),
            inicioDoHistorico(),
        ]);

        // Uma por NC: a última aprovação do fechamento no recorte (a NC reaberta pode fechar de novo)
        const fechamentos = (recorte: Periodo) => {
            const ultima = new Map<string, { dia: string; dias: number; classificacao: ClassificacaoNC | null }>();
            for (const { registroId, decididoEm, registro } of aprovacoes) {
                const dia = diaEmSaoPaulo(decididoEm);
                // A consulta só traz fechamento de NC com a detecção preenchida
                const nc = registro.naoConformidade as NonNullable<typeof registro.naoConformidade>;
                if (dentro(dia, recorte) && (ultima.get(registroId)?.dia ?? "") < dia) {
                    ultima.set(registroId, {
                        dia,
                        dias: (meiaNoiteUtc(dia).getTime() - (nc.detectadoEm as Date).getTime()) / UM_DIA_MS,
                        classificacao: nc.classificacoes[0]?.valor ?? null,
                    });
                }
            }
            return [...ultima.values()];
        };
        const doPeriodo = fechamentos(periodo);
        const dias = (lista: typeof doPeriodo) => lista.map((f) => f.dias);
        const porClassificacao = (lista: typeof doPeriodo) =>
            [...Object.values(ClassificacaoNC), null].map((classificacao) => ({
                classificacao,
                ...media(dias(lista.filter((f) => f.classificacao === classificacao))),
            }));

        return {
            periodo,
            inicioDoHistorico: inicio,
            ...media(dias(doPeriodo)),
            porClassificacao: porClassificacao(doPeriodo),
            porMes: mesesDoPeriodo(periodo).map((mes) => {
                const doMes = doPeriodo.filter((f) => f.dia.startsWith(mes));
                return { mes, ...media(dias(doMes)), porClassificacao: porClassificacao(doMes) };
            }),
            anterior: { periodo: anterior, ...media(dias(fechamentos(anterior))) },
        };
    },

    async eficacia(ator: Ator, pedido: Partial<Periodo>) {
        exigirRelatorios(ator);
        const periodo = resolverPeriodo(pedido, hojeEmSaoPaulo());
        const anterior = periodoAnterior(periodo);
        const { desde, antes } = janelaDeInstantes(anterior, periodo);
        const [verificacoes, reaberturas, inicio] = await Promise.all([
            relatorioRepository.verificacoesConcluidas(prisma, meiaNoiteUtc(anterior.de), meiaNoiteUtc(periodo.ate)),
            relatorioRepository.reaberturasDeNC(prisma, desde, antes),
            inicioDoHistorico(),
        ]);

        // A consulta só traz verificação concluída, com o dia e o resultado
        const verificacoesDo = (recorte: Periodo) =>
            verificacoes.filter((v) => dentro((v.verificadoEm as Date).toISOString().slice(0, 10), recorte));
        const eficacia = (recorte: Periodo) => {
            const doRecorte = verificacoesDo(recorte);
            const eficazes = doRecorte.filter((v) => v.resultado === "EFICAZ").length;
            const reabertas = reaberturas.filter((r) => dentro(diaEmSaoPaulo(r.reabertoEm), recorte));
            return {
                verificacoes: doRecorte.length,
                percentualEficaz: doRecorte.length === 0 ? null : umaCasa((eficazes / doRecorte.length) * 100),
                ncsReabertas: new Set(reabertas.map((r) => r.registroId)).size,
            };
        };

        return {
            periodo,
            inicioDoHistorico: inicio,
            ...eficacia(periodo),
            porResultado: Object.values(ResultadoVerificacao).map((resultado) => ({
                resultado,
                quantidade: verificacoesDo(periodo).filter((v) => v.resultado === resultado).length,
            })),
            anterior: { periodo: anterior, ...eficacia(anterior) },
        };
    },

    async atrasados(ator: Ator) {
        exigirRelatorios(ator);
        const hoje = hojeEmSaoPaulo();
        const itens = await relatorioRepository.atrasados(
            prisma,
            new Date(`${hoje}T00:00:00.000Z`),
            TETO_ATRASADOS + 1,
        );

        // A consulta só traz quem tem prazo (ação corretiva e verificação), e vencido
        const comAtraso = itens.map((item) => {
            const prazo = item.prazo as Date;
            return { ...item, prazo, diasDeAtraso: Math.round((Date.parse(hoje) - prazo.getTime()) / UM_DIA_MS) };
        });
        comAtraso.sort((a, b) => b.diasDeAtraso - a.diasDeAtraso);

        return { itens: comAtraso.slice(0, TETO_ATRASADOS), cortada: comAtraso.length > TETO_ATRASADOS };
    },
};
