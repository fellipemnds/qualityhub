import { hojeEmSaoPaulo } from "../../compartilhado/datas/hoje-em-sao-paulo.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import { SemPermissaoError } from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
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

export const relatorioService = {
    async ncsAbertas(ator: Ator) {
        exigirRelatorios(ator);
        const ncs = await relatorioRepository.ncsAbertas(prisma);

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
