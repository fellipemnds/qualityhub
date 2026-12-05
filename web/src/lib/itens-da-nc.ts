import type { BuscarEu200PapeisItem, BuscarPorIdNC200Estado } from "@/api/gerado";

type Papel = BuscarEu200PapeisItem;

export type TipoDoFilho = "CLASSIFICACAO" | "CONTENCAO" | "INVESTIGACAO" | "ACAO_CORRETIVA" | "VERIFICACAO";

// Os grupos na ordem do processo (fluxo-app.md, T-06 §5), com o endereço da página do item (T-07)
// A dica diz de onde nasce o item que não se cria solto (503:63847)
export const GRUPOS: { tipo: TipoDoFilho; titulo: string; caminho: string; dica?: string }[] = [
    { tipo: "CLASSIFICACAO", titulo: "Classificação", caminho: "/classificacoes" },
    { tipo: "CONTENCAO", titulo: "Contenção", caminho: "/contencoes" },
    { tipo: "INVESTIGACAO", titulo: "Investigação", caminho: "/investigacoes" },
    {
        tipo: "ACAO_CORRETIVA",
        titulo: "Ação Corretiva",
        caminho: "/acoes-corretivas",
        dica: "nasce de uma investigação aberta",
    },
    {
        tipo: "VERIFICACAO",
        titulo: "Verificação",
        caminho: "/verificacoes",
        dica: "nasce sozinha ao finalizar uma ação",
    },
];

// Quem cria cada filho: os mesmos limites do backend, para o "+ Nova" não aparecer quando a API vai recusar. Só com a
// NC aberta (RN-51); a Classificação é de quem classifica (RN-20); a Ação Corretiva nasce de uma investigação aberta
// (RN-49); a Verificação nunca: nasce sozinha, da execução da ação
export function podeCriar(
    tipo: TipoDoFilho,
    estadoDaNC: BuscarPorIdNC200Estado,
    papeis: Papel[],
    investigacoesAbertas: number,
) {
    if (estadoDaNC !== "ABERTO" || tipo === "VERIFICACAO") return false;
    const tem = (...quais: Papel[]) => quais.some((p) => papeis.includes(p));
    if (tipo === "CLASSIFICACAO") return tem("APROVADOR", "GERENTE");
    if (tipo === "ACAO_CORRETIVA") return tem("EDITOR", "GERENTE") && investigacoesAbertas > 0;
    return tem("EDITOR", "GERENTE");
}

// A página de um item, pelo tipo: a NC ou a do filho
export function caminhoDoItem(tipo: TipoDoFilho | "NAO_CONFORMIDADE", id: string): string {
    if (tipo === "NAO_CONFORMIDADE") return `/ncs/${id}`;
    return `${GRUPOS.find((g) => g.tipo === tipo)?.caminho ?? "/ncs"}/${id}`;
}
