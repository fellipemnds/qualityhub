import {
    type AtualizarClassificacaoBody,
    type AtualizarContencaoBody,
    type AtualizarInvestigacaoBody,
    atualizarClassificacao,
    atualizarContencao,
    atualizarInvestigacao,
    cancelarContencao,
    cancelarInvestigacao,
    decidirClassificacao,
    decidirContencao,
    decidirInvestigacao,
    excluirRascunhoClassificacao,
    excluirRascunhoContencao,
    excluirRascunhoInvestigacao,
    publicarClassificacao,
    publicarContencao,
    publicarInvestigacao,
    retirarClassificacao,
    retirarContencao,
    retirarInvestigacao,
    submeterClassificacao,
    submeterContencao,
    submeterInvestigacao,
} from "@/api/gerado";
import type { RespostaDaApi } from "@/lib/acao";
import type { TipoDoFilho } from "@/lib/itens-da-nc";
import { ROTULO } from "@/lib/rotulos";

// O que o formulário guarda de cada campo: o texto da tela ("" é vazio; a data em "AAAA-MM-DD"; a opção pela chave)
export type Valores = Record<string, string>;

export type CampoDoItem = {
    id: string;
    rotulo: string;
    ajuda?: string;
    tipo: "texto-longo" | "data" | "opcao";
    opcoes?: Record<string, string>;
};

type Decisao = { decisao: "APROVADO" | "REPROVADO"; motivo?: string };

// Uma linha da tabela por tipo (T-07): os campos do formulário, como lê-los do item e como mandá-los à API, e as
// chamadas do ciclo de vida. A página do item (pagina-do-item.tsx) é a mesma para todos
export type ConfigDoItem<Item, Corpo> = {
    tipo: TipoDoFilho;
    // Com o artigo, para os textos da tela ("a classificação")
    nome: string;
    caminho: string;
    campos: CampoDoItem[];
    valores: (item: Item) => Valores;
    corpo: (valores: Valores) => Corpo;
    atualizar: (id: string, corpo: Corpo) => Promise<RespostaDaApi>;
    publicar: (id: string) => Promise<RespostaDaApi>;
    submeter: (id: string) => Promise<RespostaDaApi>;
    retirar: (id: string) => Promise<RespostaDaApi>;
    decidir: (id: string, decisao: Decisao) => Promise<RespostaDaApi>;
    // A Classificação não se cancela (fluxo-app.md §7)
    cancelar?: (id: string, corpo: { motivo: string }) => Promise<RespostaDaApi>;
    excluirRascunho: (id: string) => Promise<RespostaDaApi>;
};

// O vazio fica de fora nos obrigatórios (o PATCH não os aceita nulos) e vai como null nos opcionais
const t = (v: string | undefined) => (v ?? "").trim();
const obrigatorio = (v: string | undefined) => t(v) || undefined;
const opcional = (v: string | undefined) => t(v) || null;
const opcao = <T extends string>(v: string | undefined) => (t(v) ? (t(v) as T) : null);

type Classificacao = { valor: AtualizarClassificacaoBody["valor"] | null; justificativa: string | null };
type Contencao = { descricao: string | null; executadaEm: string | null; disposicao: string | null };
type Investigacao = {
    realProblema: string | null;
    conteudo: { [chave: string]: unknown } | null;
    causaDireta: string | null;
    causaRaiz: string | null;
};

export const CLASSIFICACAO: ConfigDoItem<Classificacao, AtualizarClassificacaoBody> = {
    tipo: "CLASSIFICACAO",
    nome: "a classificação",
    caminho: "/classificacoes",
    campos: [
        { id: "valor", rotulo: "Classificação", tipo: "opcao", opcoes: ROTULO.classificacao },
        { id: "justificativa", rotulo: "Justificativa", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
    ],
    valores: (c) => ({ valor: c.valor ?? "", justificativa: c.justificativa ?? "" }),
    corpo: (v) => ({ valor: opcao(v.valor), justificativa: opcional(v.justificativa) }),
    atualizar: atualizarClassificacao,
    publicar: publicarClassificacao,
    submeter: submeterClassificacao,
    retirar: retirarClassificacao,
    decidir: decidirClassificacao,
    excluirRascunho: excluirRascunhoClassificacao,
};

export const CONTENCAO: ConfigDoItem<Contencao, AtualizarContencaoBody> = {
    tipo: "CONTENCAO",
    nome: "a contenção",
    caminho: "/contencoes",
    campos: [
        { id: "descricao", rotulo: "Descrição", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
        { id: "executadaEm", rotulo: "Executada em", tipo: "data" },
        { id: "disposicao", rotulo: "Disposição", tipo: "opcao", opcoes: ROTULO.disposicao },
    ],
    valores: (c) => ({
        descricao: c.descricao ?? "",
        executadaEm: c.executadaEm ?? "",
        disposicao: c.disposicao ?? "",
    }),
    corpo: (v) => ({
        descricao: obrigatorio(v.descricao),
        executadaEm: opcional(v.executadaEm),
        disposicao: opcao(v.disposicao),
    }),
    atualizar: atualizarContencao,
    publicar: publicarContencao,
    submeter: submeterContencao,
    retirar: retirarContencao,
    decidir: decidirContencao,
    cancelar: cancelarContencao,
    excluirRascunho: excluirRascunhoContencao,
};

// A investigação básica da entrega (plano da entrega, T18): o A3 como um texto livre, em conteudo.textoLivre, até a
// T20 trazer as seções. shortcut: sem as hipóteses (L1), que chegam com a T21
export const INVESTIGACAO: ConfigDoItem<Investigacao, AtualizarInvestigacaoBody> = {
    tipo: "INVESTIGACAO",
    nome: "a investigação",
    caminho: "/investigacoes",
    campos: [
        { id: "realProblema", rotulo: "Real problema", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
        {
            id: "analise",
            rotulo: "Análise (A3)",
            ajuda: "O que foi observado, o Ishikawa e os porquês, em texto livre.",
            tipo: "texto-longo",
        },
        { id: "causaDireta", rotulo: "Causa direta", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
        { id: "causaRaiz", rotulo: "Causa raiz", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
    ],
    valores: (i) => ({
        realProblema: i.realProblema ?? "",
        analise: typeof i.conteudo?.textoLivre === "string" ? i.conteudo.textoLivre : "",
        causaDireta: i.causaDireta ?? "",
        causaRaiz: i.causaRaiz ?? "",
    }),
    corpo: (v) => ({
        realProblema: obrigatorio(v.realProblema),
        // O método é um só (A3 SPS, decisão da analista): vai sempre
        metodo: "A3_SPS",
        conteudo: t(v.analise) ? { textoLivre: t(v.analise) } : null,
        causaDireta: opcional(v.causaDireta),
        causaRaiz: opcional(v.causaRaiz),
    }),
    atualizar: atualizarInvestigacao,
    publicar: publicarInvestigacao,
    submeter: submeterInvestigacao,
    retirar: retirarInvestigacao,
    decidir: decidirInvestigacao,
    cancelar: cancelarInvestigacao,
    excluirRascunho: excluirRascunhoInvestigacao,
};
