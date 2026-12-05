import type { BuscarEu200PapeisItem, ListarPendencias200ItensItem } from "@/api/gerado";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import { caminhoDoItem } from "@/lib/itens-da-nc";
import { rotuloDoItem } from "@/lib/rotulos";

export type Pendencia = ListarPendencias200ItensItem;
type TipoPendencia = Pendencia["tipo"];
type Papel = BuscarEu200PapeisItem;
export type IdDoGrupo = "VENCIDAS" | TipoPendencia;

// As gavetas na ordem da T-03 (ui-ux.md §7.1): as vencidas primeiro, de qualquer tipo; depois um grupo por tipo
export const GRUPOS_DE_PENDENCIA: { id: IdDoGrupo; nome: string }[] = [
    { id: "VENCIDAS", nome: "Vencidas" },
    { id: "APROVAR", nome: "Aprovar" },
    { id: "CORRIGIR", nome: "Corrigir" },
    { id: "CRIAR_ACAO_SEGUINTE", nome: "Parcialmente eficaz" },
    { id: "VERIFICAR", nome: "Verificar" },
    { id: "EXECUTAR", nome: "Executar" },
    { id: "SUBMETER_FECHAMENTO", nome: "Enviar para fechamento" },
    { id: "TRIAGEM", nome: "Triagem" },
    { id: "CONTINUAR_RASCUNHO", nome: "Rascunhos" },
    { id: "MENCIONADO", nome: "Mencionado" },
];

// Os tipos que cada papel pode receber, para a linha "em dia" (os mesmos limites do pendencia.service: a Triagem é de
// quem define aprovador; Aprovar e Verificar, de quem aprova; o resto, de quem edita). O "Parcialmente eficaz" e o
// "Mencionado" ficam de fora: são exceção, e "em dia" neles não diz nada; a gaveta só aparece quando tem item
const TIPOS_DO_PAPEL: Partial<Record<Papel, TipoPendencia[]>> = {
    EDITOR: ["CORRIGIR", "EXECUTAR", "SUBMETER_FECHAMENTO", "CONTINUAR_RASCUNHO"],
    APROVADOR: ["APROVAR", "VERIFICAR", "TRIAGEM"],
    GERENTE: [
        "APROVAR",
        "CORRIGIR",
        "CRIAR_ACAO_SEGUINTE",
        "VERIFICAR",
        "EXECUTAR",
        "SUBMETER_FECHAMENTO",
        "TRIAGEM",
        "CONTINUAR_RASCUNHO",
    ],
};

// A lista da API (já na ordem da urgência) nas gavetas, só as que têm itens. A vencida vai só para Vencidas: em duas
// gavetas, a soma das contagens passaria do total
export function agruparPendencias(itens: Pendencia[]) {
    return GRUPOS_DE_PENDENCIA.map((grupo) => ({
        ...grupo,
        itens: itens.filter((p) =>
            grupo.id === "VENCIDAS"
                ? p.situacaoDoPrazo === "VENCIDO"
                : p.situacaoDoPrazo !== "VENCIDO" && p.tipo === grupo.id,
        ),
    })).filter((grupo) => grupo.itens.length > 0);
}

// Os nomes dos tipos que a pessoa pode ter e estão vazios: viram a linha "em dia" no fim
export function tiposEmDia(itens: Pendencia[], papeis: Papel[]): string[] {
    const possiveis = new Set(papeis.flatMap((papel) => TIPOS_DO_PAPEL[papel] ?? []));
    return GRUPOS_DE_PENDENCIA.filter((g) => g.id !== "VENCIDAS" && possiveis.has(g.id as TipoPendencia))
        .filter((g) => !itens.some((p) => p.tipo === g.id))
        .map((g) => g.nome);
}

const UM_DIA_MS = 24 * 60 * 60 * 1000;

// O prazo em palavras, contado em dias do calendário de São Paulo (o hoje vem do hojeEmSaoPaulo; o prazo é um dia da
// API, que pode vir com a hora zerada em UTC). Até 7 dias, como a situação do backend; depois, a data
export function textoDoPrazo(prazo: string, hoje: string): string {
    const dia = prazo.slice(0, 10);
    const dias = Math.round((Date.parse(dia) - Date.parse(hoje)) / UM_DIA_MS);
    if (dias < -1) return `Vencido há ${-dias} dias`;
    if (dias === -1) return "Venceu ontem";
    if (dias === 0) return "Vence hoje";
    if (dias === 1) return "Vence amanhã";
    if (dias <= 7) return `Vence em ${dias} dias`;
    return `Prazo ${diaNaTela(dia)}`;
}

export function fraseDoDia(itens: Pendencia[], cortada: boolean): string {
    const total = itens.length;
    if (total === 0) return "Nada espera por você agora.";
    const vencidas = itens.filter((p) => p.situacaoDoPrazo === "VENCIDO").length;
    const quantas = `${total}${cortada ? "+" : ""}`;
    const espera = total === 1 && !cortada ? "1 coisa espera por você." : `${quantas} coisas esperam por você.`;
    if (vencidas === 0) return espera;
    return `${espera} ${vencidas === 1 ? "1 está vencida." : `${vencidas} estão vencidas.`}`;
}

// Bom dia até o meio-dia, boa tarde até as 18h, boa noite depois, pela hora de São Paulo
export function saudacao(agora = new Date()): string {
    const hora = Number(
        new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(
            agora,
        ),
    );
    if (hora >= 5 && hora < 12) return "Bom dia";
    if (hora >= 12 && hora < 18) return "Boa tarde";
    return "Boa noite";
}

// Para onde a linha leva: a página do item (a NC, se o item é ela)
export function caminhoDaPendencia(p: Pendencia): string {
    // A menção abre a NC já com a Atividade aberta: é lá que está o comentário
    if (p.tipo === "MENCIONADO") return `/ncs/${p.registro.id}?atividade=1`;
    return caminhoDoItem(p.registro.tipo, p.registro.id);
}

// O rótulo da linha (ui-ux.md §10.3): o código e o começo do texto do item, que a API manda pronto em "texto"
export function rotuloDaPendencia(p: Pendencia): string {
    const { tipo, codigo } = p.registro;
    const texto = p.texto;
    switch (tipo) {
        case "NAO_CONFORMIDADE":
            return rotuloDoItem({ tipo, codigo, titulo: texto });
        case "CLASSIFICACAO":
            return rotuloDoItem({ tipo, codigo, valor: texto === "MAIOR" || texto === "MENOR" ? texto : null });
        case "CONTENCAO":
        case "ACAO_CORRETIVA":
            return rotuloDoItem({ tipo, codigo, descricao: texto });
        case "INVESTIGACAO":
            return rotuloDoItem({ tipo, codigo, realProblema: texto });
        case "VERIFICACAO":
            return rotuloDoItem({ tipo, codigo, codigoDaAcao: texto });
    }
}

// O item com o artigo, para o botão do mais urgente ("Abrir a ação")
export const O_ITEM: Record<Pendencia["registro"]["tipo"], string> = {
    NAO_CONFORMIDADE: "a NC",
    CLASSIFICACAO: "a classificação",
    CONTENCAO: "a contenção",
    INVESTIGACAO: "a investigação",
    ACAO_CORRETIVA: "a ação",
    VERIFICACAO: "a verificação",
};

// Há quanto tempo, em dias do calendário de São Paulo: "hoje", "há 1 dia", "há 3 dias"
export function haQuanto(quando: string, hoje: string): string {
    const dias = Math.round((Date.parse(hoje) - Date.parse(hojeEmSaoPaulo(new Date(quando)))) / UM_DIA_MS);
    if (dias <= 0) return "hoje";
    return dias === 1 ? "há 1 dia" : `há ${dias} dias`;
}

// O lado direito da linha sem prazo: quando o item chegou ("Enviada há 1 dia" no Aprovar; nos outros, a última
// mudança, porque o item pode ter sido editado depois de chegar)
export function quandoMudou(p: Pendencia, hoje: string): string {
    return `${p.tipo === "APROVAR" ? "Enviada" : "Atualizada"} ${haQuanto(p.atualizadoEm, hoje)}`;
}

// As pessoas do item numa frase, a própria pessoa primeiro como "Você": "Você e Ciclano Reis", "Ana, Bia e mais 2"
export function nomesDasPessoas(pessoas: { id: string; nome: string }[], euId: string | undefined): string {
    const nomes = [...pessoas]
        .sort((a, b) => Number(b.id === euId) - Number(a.id === euId))
        .map((p) => (p.id === euId ? "Você" : p.nome));
    if (nomes.length <= 3) {
        return nomes.length <= 1 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
    }
    return `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2}`;
}

// O rodapé das gavetas: "Corrigir e Verificar: em dia"; com muitos, "Corrigir, Verificar e mais 3 tipos: em dia"
export function textoEmDia(nomes: string[]): string {
    const lista =
        nomes.length <= 3
            ? nomes.length === 1
                ? nomes[0]
                : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`
            : `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2} tipos`;
    return `${lista}: em dia`;
}
