import z from "zod";
import { ClassificacaoHipotese } from "../../../compartilhado/entidades/classificacao-hipotese.js";
import { TEXTO_LONGO } from "../../../compartilhado/validacao/tetos.js";

export const hipoteseBaseSchema = z.object({
    descricao: z.string().min(1).max(TEXTO_LONGO).nullish(),
    numeroIshikawa: z.number().int().positive().nullish(),
    // O teste que confirma ou descarta a hipótese (M6, Q26)
    comoVerificar: z.string().min(1).max(TEXTO_LONGO).nullish(),
    classificacao: z.enum(ClassificacaoHipotese).nullish(),
});

// A entrada das rotas (L1): tudo opcional, como no rascunho, e campo desconhecido recusado (L4)
export const hipoteseRascunhoSchema = hipoteseBaseSchema.partial().strict();
// A hipótese completa, para o envio da investigação (RN-24 da PRD, com o número do Ishikawa: Matthew, 2026-12-04).
// O trim: um texto só de espaços não conta como preenchido
export const hipoteseFechamentoSchema = hipoteseBaseSchema.extend({
    descricao: z.string().trim().min(1).max(TEXTO_LONGO),
    numeroIshikawa: z.number().int().positive(),
    comoVerificar: z.string().trim().min(1).max(TEXTO_LONGO),
    classificacao: z.enum(ClassificacaoHipotese),
});

export type HipoteseBaseInput = z.infer<typeof hipoteseBaseSchema>;
export type HipoteseRascunhoInput = z.infer<typeof hipoteseRascunhoSchema>;
export type HipoteseFechamentoInput = z.infer<typeof hipoteseFechamentoSchema>;

// O formato de saída, o mesmo no criar, no editar e no detalhe da investigação
export const hipoteseRespostaSchema = z.object({
    id: z.uuid(),
    investigacaoId: z.uuid(),
    descricao: z.string().nullable(),
    numeroIshikawa: z.number().int().nullable(),
    comoVerificar: z.string().nullable(),
    classificacao: z.enum(ClassificacaoHipotese).nullable(),
});
