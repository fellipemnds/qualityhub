import {
    type AtualizarAcaoCorretivaBody,
    type AtualizarClassificacaoBody,
    type AtualizarContencaoBody,
    type AtualizarInvestigacaoBody,
    type AtualizarVerificacaoBody,
    atualizarAcaoCorretiva,
    atualizarClassificacao,
    atualizarContencao,
    atualizarInvestigacao,
    atualizarVerificacao,
    cancelarAcaoCorretiva,
    cancelarContencao,
    cancelarInvestigacao,
    cancelarVerificacao,
    concluirClassificacao,
    concluirVerificacao,
    decidirAcaoCorretiva,
    decidirContencao,
    decidirInvestigacao,
    excluirRascunhoAcaoCorretiva,
    excluirRascunhoClassificacao,
    excluirRascunhoContencao,
    excluirRascunhoInvestigacao,
    finalizarExecucaoAcaoCorretiva,
    publicarAcaoCorretiva,
    publicarClassificacao,
    publicarContencao,
    publicarInvestigacao,
    retirarAcaoCorretiva,
    retirarContencao,
    retirarInvestigacao,
    submeterAcaoCorretiva,
    submeterContencao,
    submeterInvestigacao,
} from "@/api/gerado";
import type { RespostaDaApi } from "@/lib/acao";
import type { TipoDoFilho } from "@/lib/itens-da-nc";
import { ROTULO } from "@/lib/rotulos";
import { corpoDaA3, telaDaA3 } from "./a3";

// O que o formulário guarda de cada campo: o texto da tela ("" é vazio; a data em "AAAA-MM-DD"; a opção pela chave)
export type Valores = Record<string, string>;

export type CampoDoItem = {
    id: string;
    rotulo: string;
    ajuda?: string;
    tipo: "texto-longo" | "data" | "opcao";
    opcoes?: Record<string, string>;
    // A data pode ser no futuro (o prazo); as outras param em hoje
    futuro?: boolean;
    // O nome do bloco no formulário ("Plano", "Execução"), quando o tipo tem blocos
    grupo?: string;
    // A explicação de cada opção: a opção vira cartões de rádio (a Disposição)
    explicacoes?: Record<string, string>;
    // Ocupa a linha toda no bloco em duas colunas
    largo?: boolean;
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
    // A ajuda embaixo do título de um bloco, pelo nome dele
    ajudaDosGrupos?: Record<string, string>;
    // Os blocos com os campos em duas colunas no computador (o Plano; 516:71589)
    duasColunas?: string[];
    // O bloco que ainda não abriu: o texto no lugar dos campos (a Execução antes do plano aprovado; 516:71511)
    avisoDoGrupo?: (item: Item) => Partial<Record<string, string>>;
    // O que o canto do bloco diz quando, para quem edita, nada nele se edita mais ("aprovado · só leitura")
    travadoDiz?: string;
    // A área de arrastar anexos dentro de um bloco, depois de um campo (a Execução; 516:71589)
    arrastar?: { grupo: string; depoisDe: string; titulo: string };
    // Os campos que se editam agora (a Ação Corretiva trava o plano depois de aprovado); sem ela, todos
    editaveis?: (item: Item) => string[];
    valores: (item: Item) => Valores;
    corpo: (valores: Valores, item: Item) => Corpo;
    atualizar: (id: string, corpo: Corpo) => Promise<RespostaDaApi>;
    // As transições que o tipo tem: sem a chamada, a ação some da barra (a Verificação não tem portão nem rascunho; a
    // Classificação não tem portão, Q22, nem se cancela, fluxo-app.md §7)
    publicar?: (id: string) => Promise<RespostaDaApi>;
    submeter?: (id: string) => Promise<RespostaDaApi>;
    retirar?: (id: string) => Promise<RespostaDaApi>;
    decidir?: (id: string, decisao: Decisao) => Promise<RespostaDaApi>;
    cancelar?: (id: string, corpo: { motivo: string }) => Promise<RespostaDaApi>;
    excluirRascunho?: (id: string) => Promise<RespostaDaApi>;
    finalizarExecucao?: (id: string, corpo: { diasParaVerificar: number }) => Promise<RespostaDaApi>;
    concluir?: (id: string) => Promise<RespostaDaApi>;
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
        {
            id: "valor",
            rotulo: "Classificação",
            tipo: "opcao",
            opcoes: ROTULO.classificacao,
            // ui-ux.md §7.9 (510:65828)
            explicacoes: {
                MAIOR: "Afeta o cliente, a segurança ou um requisito legal",
                MENOR: "Desvio pontual, sem efeito no produto final",
            },
        },
        { id: "justificativa", rotulo: "Justificativa", ajuda: "Pelo menos 20 caracteres.", tipo: "texto-longo" },
    ],
    valores: (c) => ({ valor: c.valor ?? "", justificativa: c.justificativa ?? "" }),
    corpo: (v) => ({ valor: opcao(v.valor), justificativa: opcional(v.justificativa) }),
    atualizar: atualizarClassificacao,
    publicar: publicarClassificacao,
    // Sem portão (Q22): quem classificou conclui direto
    concluir: concluirClassificacao,
    excluirRascunho: excluirRascunhoClassificacao,
};

export const CONTENCAO: ConfigDoItem<Contencao, AtualizarContencaoBody> = {
    tipo: "CONTENCAO",
    nome: "a contenção",
    caminho: "/contencoes",
    campos: [
        {
            id: "descricao",
            rotulo: "Descrição",
            ajuda: "Pelo menos 20 caracteres.",
            tipo: "texto-longo",
            grupo: "Ação imediata",
        },
        { id: "executadaEm", rotulo: "Executada em", tipo: "data", grupo: "Execução" },
        {
            id: "disposicao",
            rotulo: "Disposição",
            tipo: "opcao",
            opcoes: ROTULO.disposicao,
            // Proposta do ui-ux.md §7.10, a conferir com a analista (o PRD só diz que os termos são genéricos)
            explicacoes: {
                ACEITO: "Usado como está, com a liberação de quem pode autorizar",
                CORRIGIDO: "Ajustado ou refeito até atender ao requisito",
                ANULADO: "Descartado, cancelado ou recolhido",
                EM_ANALISE: "Separado, esperando a decisão",
            },
            grupo: "Execução",
        },
    ],
    ajudaDosGrupos: { Execução: "Preencha depois de executar: as duas são necessárias para enviar." },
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

// A investigação usa o formulário da A3 (formulario-a3.tsx), que entrega o corpo à página: a tabela só guarda as
// chamadas, e o corpo dela devolve o que já está no item
export const INVESTIGACAO: ConfigDoItem<Investigacao, AtualizarInvestigacaoBody> = {
    tipo: "INVESTIGACAO",
    nome: "a investigação",
    caminho: "/investigacoes",
    campos: [],
    valores: () => ({}),
    corpo: (_v, i) => corpoDaA3(telaDaA3(i)),
    atualizar: atualizarInvestigacao,
    publicar: publicarInvestigacao,
    submeter: submeterInvestigacao,
    retirar: retirarInvestigacao,
    decidir: decidirInvestigacao,
    cancelar: cancelarInvestigacao,
    excluirRascunho: excluirRascunhoInvestigacao,
};

type AcaoCorretiva = {
    planoAprovado: boolean;
    descricao: string | null;
    prazo: string | null;
    instrucoesVerificacao: string | null;
    executadoEm: string | null;
    evidencia: string | null;
};
type Verificacao = {
    resultado: AtualizarVerificacaoBody["resultado"] | null;
    conclusao: string | null;
    verificadoEm: string | null;
};

const PLANO = ["descricao", "prazo", "instrucoesVerificacao"];
const EXECUCAO = ["executadoEm", "evidencia"];

// A Ação Corretiva tem um portão só, o do plano (B2): antes da aprovação, edita-se o plano; depois, só a execução,
// e o PATCH leva só o bloco editável (o backend recusa o plano depois de aprovado)
export const ACAO_CORRETIVA: ConfigDoItem<AcaoCorretiva, AtualizarAcaoCorretivaBody> = {
    tipo: "ACAO_CORRETIVA",
    nome: "a ação corretiva",
    caminho: "/acoes-corretivas",
    campos: [
        {
            id: "descricao",
            rotulo: "O que será feito",
            ajuda: "Pelo menos 20 caracteres.",
            tipo: "texto-longo",
            grupo: "Plano",
        },
        {
            id: "instrucoesVerificacao",
            rotulo: "Como verificar a eficácia",
            ajuda: "Vai para a verificação, que nasce quando a execução é finalizada.",
            tipo: "texto-longo",
            grupo: "Plano",
        },
        { id: "prazo", rotulo: "Prazo", tipo: "data", futuro: true, grupo: "Plano" },
        {
            id: "executadoEm",
            rotulo: "Executada em",
            ajuda: "Para finalizar: a data e a evidência. Ao finalizar, a verificação nasce.",
            tipo: "data",
            grupo: "Execução",
        },
        {
            id: "evidencia",
            rotulo: "Evidência",
            ajuda: "O que mostra que foi feito.",
            tipo: "texto-longo",
            grupo: "Execução",
            largo: true,
        },
    ],
    duasColunas: ["Plano", "Execução"],
    avisoDoGrupo: (a) =>
        a.planoAprovado ? {} : { Execução: "Abre depois que o plano for aprovado: a data de execução e a evidência." },
    travadoDiz: "aprovado · só leitura",
    arrastar: { grupo: "Execução", depoisDe: "executadoEm", titulo: "Arraste fotos ou PDF da execução" },
    editaveis: (a) => (a.planoAprovado ? EXECUCAO : PLANO),
    valores: (a) => ({
        descricao: a.descricao ?? "",
        prazo: a.prazo ?? "",
        instrucoesVerificacao: a.instrucoesVerificacao ?? "",
        executadoEm: a.executadoEm ?? "",
        evidencia: a.evidencia ?? "",
    }),
    corpo: (v, a) =>
        a.planoAprovado
            ? { executadoEm: opcional(v.executadoEm), evidencia: opcional(v.evidencia) }
            : {
                  descricao: opcional(v.descricao),
                  prazo: opcional(v.prazo),
                  instrucoesVerificacao: opcional(v.instrucoesVerificacao),
              },
    atualizar: atualizarAcaoCorretiva,
    publicar: publicarAcaoCorretiva,
    submeter: submeterAcaoCorretiva,
    retirar: retirarAcaoCorretiva,
    decidir: decidirAcaoCorretiva,
    cancelar: cancelarAcaoCorretiva,
    excluirRascunho: excluirRascunhoAcaoCorretiva,
    finalizarExecucao: finalizarExecucaoAcaoCorretiva,
};

// A Verificação nasce aberta da execução da ação (J5) e conclui direto, sem portão. As instruções e o prazo vêm da
// ação e aparecem no "Sobre a ação"; aqui, só o que a pessoa preenche
export const VERIFICACAO: ConfigDoItem<Verificacao, AtualizarVerificacaoBody> = {
    tipo: "VERIFICACAO",
    nome: "a verificação",
    caminho: "/verificacoes",
    campos: [
        {
            id: "resultado",
            rotulo: "Resultado",
            tipo: "opcao",
            opcoes: ROTULO.resultado,
            // O efeito de cada um (ui-ux.md §7.11, 510:66857); o diálogo do Concluir repete, com os códigos
            explicacoes: {
                EFICAZ: "Nada mais acontece",
                PARCIALMENTE_EFICAZ: "Pede outra ação aos responsáveis",
                NAO_EFICAZ: "Reabre a investigação e a NC",
            },
        },
        { id: "conclusao", rotulo: "Conclusão", ajuda: "O que foi conferido e o que se viu.", tipo: "texto-longo" },
        { id: "verificadoEm", rotulo: "Verificada em", tipo: "data" },
    ],
    valores: (v) => ({
        resultado: v.resultado ?? "",
        conclusao: v.conclusao ?? "",
        verificadoEm: v.verificadoEm ?? "",
    }),
    corpo: (v) => ({
        resultado: opcao(v.resultado),
        conclusao: opcional(v.conclusao),
        verificadoEm: opcional(v.verificadoEm),
    }),
    atualizar: atualizarVerificacao,
    cancelar: cancelarVerificacao,
    concluir: concluirVerificacao,
};

// O que o "Concluir verificação" explica antes de confirmar (J7, ui-ux.md §7.11): o efeito do resultado escolhido
export function efeitoDaConclusao(resultado: string, codigoDaNC: string) {
    switch (resultado) {
        case "EFICAZ":
            return { titulo: "Concluir como Eficaz?", texto: "Nada mais acontece.", destrutivo: false };
        case "PARCIALMENTE_EFICAZ":
            return {
                titulo: "Concluir como Parcialmente eficaz?",
                texto: 'A ação não é criada sozinha: os responsáveis recebem a pendência para criar outra ação em até 7 dias, pelo botão "Criar outra ação".',
                destrutivo: false,
            };
        case "NAO_EFICAZ":
            return {
                titulo: "Concluir como Não eficaz?",
                texto: `A investigação da ação e a ${codigoDaNC} serão reabertas, as que estiverem fechadas.`,
                destrutivo: true,
            };
        default:
            return {
                titulo: "Concluir a verificação?",
                texto: "Escolha o resultado antes: é ele que decide o que acontece depois.",
                destrutivo: false,
            };
    }
}
