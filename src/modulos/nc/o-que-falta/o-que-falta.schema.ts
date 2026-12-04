import z from "zod";
import { RequisitoSubmissaoInvestigacao } from "../investigacao/avaliar-submissao.js";
import { TransicaoComFalta } from "./proxima-transicao.js";

// A resposta do "o que falta" (B6). Os campos vêm no formato do 400 de um .parse() de service (o code, o path e os
// limites do Zod), para a tela traduzir com o mesmo explicarErro; a guarda, no do 409 (o checklist)
export const oQueFaltaRespostaSchema = z.object({
    acao: z.enum(TransicaoComFalta).nullable(),
    semAprovador: z.boolean(),
    guarda: z.array(
        z.object({
            requisito: z.enum(RequisitoSubmissaoInvestigacao),
            atendido: z.boolean(),
            mensagem: z.string(),
            pendentes: z.array(z.object({ id: z.uuid(), codigo: z.string().nullable() })),
        }),
    ),
    campos: z.array(
        z.looseObject({
            code: z.string(),
            path: z.array(z.union([z.string(), z.number()])),
            message: z.string(),
        }),
    ),
});
