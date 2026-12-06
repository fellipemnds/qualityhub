import type { RelatorioNcsAbertas200 } from "@/api/gerado";
import { ROTULO } from "@/lib/rotulos";

export type FraseDoQueMudou = { texto: string; alerta: boolean };

// O mínimo de diferença para uma mudança virar frase (PRD RF-19, "O que mudou")
const MINIMO = 3;

// Até 3 frases, nesta ordem (PRD RF-19): as atrasadas de hoje, o total de NCs abertas que mudou mais de 20%, e o setor
// ou a origem que mais cresceu. Sempre com pelo menos 3 de diferença
export function oQueMudou(abertas: RelatorioNcsAbertas200, atrasadas: number): FraseDoQueMudou[] {
    const frases: FraseDoQueMudou[] = [];

    if (atrasadas > 0) {
        const texto =
            atrasadas === 1
                ? "1 ação ou verificação atrasada hoje."
                : `${atrasadas} ações ou verificações atrasadas hoje.`;
        frases.push({ texto, alerta: true });
    }

    const diferenca = abertas.total - abertas.anterior.total;
    if (Math.abs(diferenca) >= MINIMO && Math.abs(diferenca) > abertas.anterior.total * 0.2) {
        const sentido = diferenca > 0 ? "a mais" : "a menos";
        frases.push({
            texto: `Foram abertas ${abertas.total} NCs no período, ${Math.abs(diferenca)} ${sentido} que no período anterior.`,
            alerta: false,
        });
    }

    const crescimentos = [
        ...abertas.porSetor.map((linha) => ({
            texto: (n: number) =>
                linha.setor === null
                    ? `NCs sem setor: ${n} a mais que no período anterior.`
                    : `${linha.setor} abriu ${n} a mais que no período anterior.`,
            cresceu:
                linha.quantidade -
                (abertas.anterior.porSetor.find((antes) => antes.setorId === linha.setorId)?.quantidade ?? 0),
        })),
        ...abertas.porOrigem.map((linha) => ({
            texto: (n: number) =>
                linha.origem === null
                    ? `NCs sem origem: ${n} a mais que no período anterior.`
                    : `${ROTULO.origem[linha.origem]} abriu ${n} a mais que no período anterior.`,
            cresceu:
                linha.quantidade -
                (abertas.anterior.porOrigem.find((antes) => antes.origem === linha.origem)?.quantidade ?? 0),
        })),
    ];
    // O primeiro maior vence o empate: o setor antes da origem, na ordem da resposta
    const maior = crescimentos.reduce<(typeof crescimentos)[number] | undefined>(
        (atual, c) => (c.cresceu > (atual?.cresceu ?? 0) ? c : atual),
        undefined,
    );
    if (maior && maior.cresceu >= MINIMO) {
        frases.push({ texto: maior.texto(maior.cresceu), alerta: false });
    }

    return frases;
}
