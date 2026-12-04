import type { ROTULO } from "@/lib/rotulos";

type Tipo = keyof typeof ROTULO.tipo;
type Estado = keyof typeof ROTULO.estado;
type Papel = keyof typeof ROTULO.papel;

export type AcaoDoItem =
    | "SALVAR"
    | "PUBLICAR"
    | "EXCLUIR_RASCUNHO"
    | "SUBMETER"
    | "FINALIZAR_EXECUCAO"
    | "CONCLUIR"
    | "RETIRAR"
    | "APROVAR"
    | "REPROVAR"
    | "CANCELAR"
    | "REABRIR";

// O que a barra de ações precisa saber de um item e de quem o vê
export type ContextoDaAcao = {
    tipo: Tipo;
    estado: Estado;
    papeis: readonly Papel[];
    // As funções da pessoa NESTE item (GET /registros/:id/atribuicoes)
    colaborador: boolean;
    aprovador: boolean;
    // Só a Ação Corretiva: o plano já aprovado troca o Submeter pelo Finalizar execução
    planoAprovado?: boolean;
};

const tem = (papeis: readonly Papel[], ...algum: Papel[]) => papeis.some((papel) => algum.includes(papel));

// A barra de ações (fluxo-app.md §7): o que faz sentido no estado, filtrado pelo papel e pela atribuição. Espelha as
// checagens do backend (catalogo.ts e ciclo-vida.service.ts), para o botão não aparecer só para receber 403 ou 409; quem
// decide continua sendo a API. A ordem é a da barra: o caminho principal primeiro, o "Mais" depois
export function acoesDisponiveis(c: ContextoDaAcao): AcaoDoItem[] {
    // Na Classificação, criar, editar, publicar, concluir e excluir são do APROVADOR e do GERENTE (RN-20); na
    // Verificação, editar e concluir também (CONCLUIR_VERIFICACAO, verificacao.service.ts)
    const preenche =
        c.tipo === "CLASSIFICACAO" || c.tipo === "VERIFICACAO"
            ? tem(c.papeis, "APROVADOR", "GERENTE")
            : tem(c.papeis, "EDITOR", "GERENTE");
    const noItem = c.colaborador || c.aprovador;
    // Sem portão (Q22), o item aberto conclui direto, pelo colaborador: espelha o portoes.ts
    const temPortao = c.tipo !== "VERIFICACAO" && c.tipo !== "CLASSIFICACAO";
    const acoes: AcaoDoItem[] = [];

    switch (c.estado) {
        case "RASCUNHO":
            if (preenche && noItem) acoes.push("PUBLICAR");
            if (preenche && c.colaborador) acoes.push("SALVAR");
            if (preenche && noItem) acoes.push("EXCLUIR_RASCUNHO");
            break;
        case "ABERTO":
            if (c.tipo === "ACAO_CORRETIVA" && c.planoAprovado) {
                if (tem(c.papeis, "EDITOR", "GERENTE") && c.colaborador) acoes.push("FINALIZAR_EXECUCAO");
            } else if (!temPortao) {
                if (preenche && c.colaborador) acoes.push("CONCLUIR");
            } else if (preenche && noItem) {
                acoes.push("SUBMETER");
            }
            if (preenche && c.colaborador) acoes.push("SALVAR");
            break;
        case "EM_APROVACAO":
            if (temPortao && tem(c.papeis, "APROVADOR", "GERENTE") && c.aprovador) acoes.push("APROVAR", "REPROVAR");
            if (temPortao && preenche && noItem) acoes.push("RETIRAR");
            break;
        case "FECHADO":
            if (c.tipo === "NAO_CONFORMIDADE" && tem(c.papeis, "APROVADOR", "GERENTE")) acoes.push("REABRIR");
            break;
        case "CANCELADO":
            break;
    }

    // Cancelar: em aberto ou em aprovação, pelo aprovador do item ou pelo GERENTE; a Classificação não se cancela
    const cancelavel = c.estado === "ABERTO" || c.estado === "EM_APROVACAO";
    if (cancelavel && c.tipo !== "CLASSIFICACAO" && (c.aprovador || tem(c.papeis, "GERENTE"))) {
        acoes.push("CANCELAR");
    }

    return acoes;
}
