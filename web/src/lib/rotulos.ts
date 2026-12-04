// Os enums do backend na tela (ui-ux.md §4; DESIGN.md regra 7: variante é enum). Todo item é feminino (a NC, a
// Contenção, a Ação...), por isso ABERTO é "Aberta". Um mapa só: tela nenhuma escreve o rótulo de um enum à mão
export const ROTULO = {
    estado: {
        RASCUNHO: "Rascunho",
        ABERTO: "Aberta",
        EM_APROVACAO: "Em aprovação",
        FECHADO: "Fechada",
        CANCELADO: "Cancelada",
    },
    // A etapa calculada da NC (fluxo-app.md §4)
    etapa: {
        RASCUNHO: "Rascunho",
        AGUARDANDO_APROVACAO_FECHAMENTO: "Aguardando aprovação do fechamento",
        AGUARDANDO_CLASSIFICACAO: "Aguardando classificação",
        EM_INVESTIGACAO: "Em investigação",
        AGUARDANDO_CONTENCAO: "Aguardando contenção",
        PRONTA_PARA_FECHAMENTO: "Pronta para fechamento",
        FECHADA_ACAO_EM_EXECUCAO: "Fechada · ação em execução",
        FECHADA_EM_VERIFICACAO: "Fechada · em verificação",
        CONCLUIDA: "Concluída",
    },
    tipo: {
        NAO_CONFORMIDADE: "Não Conformidade",
        CLASSIFICACAO: "Classificação",
        CONTENCAO: "Contenção",
        INVESTIGACAO: "Investigação",
        ACAO_CORRETIVA: "Ação Corretiva",
        VERIFICACAO: "Verificação",
    },
    origem: {
        AUDITORIA_INTERNA: "Auditoria interna",
        AUDITORIA_EXTERNA: "Auditoria externa",
        OPERACAO: "Operação",
        RECLAMACAO_CLIENTE: "Reclamação de cliente",
    },
    classificacao: { MAIOR: "Maior", MENOR: "Menor" },
    decisao: { APROVADO: "Aprovada", REPROVADO: "Reprovada" },
    disposicao: { ACEITO: "Aceito", CORRIGIDO: "Corrigido", ANULADO: "Anulado", EM_ANALISE: "Em análise" },
    metodo: { A3_SPS: "A3 (SPS)" },
    resultado: { EFICAZ: "Eficaz", PARCIALMENTE_EFICAZ: "Parcialmente eficaz", NAO_EFICAZ: "Não eficaz" },
    // "Responsável" na tela (U1, ui-ux.md §10.2); o código e o banco seguem com "colaborador"
    funcao: { COLABORADOR: "Responsável", APROVADOR: "Aprovador" },
    hipotese: { CAUSA_DIRETA: "Causa direta", FATOR_CONTRIBUINTE: "Fator contribuinte", SEM_RELACAO: "Sem relação" },
    // Na ordem da hierarquia do PRD
    papel: {
        VISUALIZADOR: "Visualizador",
        EDITOR: "Editor",
        APROVADOR: "Aprovador",
        GERENTE: "Gerente",
        ADMIN: "Administrador",
    },
} as const;

type Texto = string | null | undefined;

// Um item como o rótulo o vê: o tipo, o código (null no rascunho) e o texto principal de cada tipo
export type ItemParaRotulo =
    | { tipo: "NAO_CONFORMIDADE"; codigo: string | null; titulo: Texto }
    | { tipo: "CLASSIFICACAO"; codigo: string | null; valor: keyof typeof ROTULO.classificacao | null | undefined }
    | { tipo: "CONTENCAO"; codigo: string | null; descricao: Texto }
    | { tipo: "INVESTIGACAO"; codigo: string | null; realProblema: Texto }
    | { tipo: "ACAO_CORRETIVA"; codigo: string | null; descricao: Texto }
    | { tipo: "VERIFICACAO"; codigo: string | null; codigoDaAcao: Texto };

const LIMITE = 40;

// O começo do texto, cortado na última palavra inteira antes do limite, com "…"
function comeco(texto: string): string {
    if (texto.length <= LIMITE) {
        return texto;
    }
    const corte = texto.slice(0, LIMITE + 1);
    const espaco = corte.lastIndexOf(" ");
    return `${(espaco > 0 ? corte.slice(0, espaco) : texto.slice(0, LIMITE)).trimEnd()}…`;
}

function textoPrincipal(item: ItemParaRotulo): string {
    switch (item.tipo) {
        case "NAO_CONFORMIDADE":
            return item.titulo ?? "";
        case "CLASSIFICACAO":
            return item.valor ? ROTULO.classificacao[item.valor] : "";
        case "CONTENCAO":
        case "ACAO_CORRETIVA":
            return item.descricao ?? "";
        case "INVESTIGACAO":
            return item.realProblema ?? "";
        case "VERIFICACAO":
            return item.codigoDaAcao ? `da ${item.codigoDaAcao}` : "";
    }
}

// Como um item aparece numa lista, no feed, nas pendências e no caminho de volta (ui-ux.md §10.3): o código + o começo
// do texto principal do tipo. Os filhos não têm título no MVP: se ganharem, muda só esta função
export function rotuloDoItem(item: ItemParaRotulo): string {
    const texto = textoPrincipal(item).trim().replace(/\s+/g, " ");
    if (item.codigo) {
        return texto ? `${item.codigo} · ${comeco(texto)}` : item.codigo;
    }
    return `Rascunho · ${texto ? comeco(texto) : ROTULO.tipo[item.tipo]}`;
}
