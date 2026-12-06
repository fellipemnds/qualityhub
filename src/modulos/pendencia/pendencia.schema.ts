import z from "zod";
import { EstadoRegistro } from "../../compartilhado/entidades/estados.js";
import { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import { pessoaResumidaSchema } from "../../compartilhado/pessoa/pessoa-resumida.js";
import { SituacaoDoPrazo } from "./situacao-do-prazo.js";

// Os tipos de pendência na ordem de urgência (esquema-backend §4.4): a lista sai nesta ordem, e o primeiro item é o
// cartão do mais urgente da T-03
export const TipoPendencia = {
    APROVAR: "APROVAR",
    CORRIGIR: "CORRIGIR",
    // A verificação parcialmente eficaz espera a ação seguinte (docs/specs/acao-seguinte.md)
    CRIAR_ACAO_SEGUINTE: "CRIAR_ACAO_SEGUINTE",
    CONTINUAR_RASCUNHO: "CONTINUAR_RASCUNHO",
    TRIAGEM: "TRIAGEM",
    EXECUTAR: "EXECUTAR",
    VERIFICAR: "VERIFICAR",
    SUBMETER_FECHAMENTO: "SUBMETER_FECHAMENTO",
    // Alguém mencionou a pessoa num comentário da NC, e ela ainda não abriu o feed (4.5): uma por NC
    MENCIONADO: "MENCIONADO",
} as const;

export type TipoPendencia = (typeof TipoPendencia)[keyof typeof TipoPendencia];

export const pendenciaSchema = z.object({
    tipo: z.enum(TipoPendencia),
    registro: z.object({
        id: z.uuid(),
        tipo: z.enum(TipoRegistro),
        codigo: z.string().nullable(),
        estado: z.enum(EstadoRegistro),
    }),
    // A NC do item (a própria, se o item for a NC): a pendência mostra de qual NC ela é
    nc: z.object({ id: z.uuid(), codigo: z.string().nullable(), titulo: z.string().nullable() }),
    // Só no Corrigir: o motivo da reprovação (§4.5, L7)
    motivo: z.string().nullable(),
    // Só na ação corretiva e na verificação: o dia do prazo e a situação dele no dia de hoje em São Paulo (na ação
    // seguinte, 7 dias depois da conclusão da verificação)
    prazo: z.date().nullable(),
    situacaoDoPrazo: z.enum(SituacaoDoPrazo).nullable(),
    // A T-03 (3.5): o texto principal do item (o título da NC, a descrição da ação; na classificação, o valor; na
    // verificação, o código da ação), para a linha dizer do que se trata
    texto: z.string().nullable(),
    // Quando o item mudou pela última vez (o "Enviada há 1 dia" do Aprovar)
    atualizadoEm: z.date(),
    // Os responsáveis do item, no cartão do mais urgente
    responsaveis: z.array(pessoaResumidaSchema),
});

// A lista inteira, com teto (decisão de Matthew, 2026-12-04): as pendências de uma pessoa são poucas, e a tela agrupa
// por tipo. O cortada diz que passou do teto, para a tela avisar em vez de mostrar uma lista que parece completa
export const pendenciasRespostaSchema = z.object({
    itens: z.array(pendenciaSchema),
    cortada: z.boolean(),
});
