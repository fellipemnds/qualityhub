import z from "zod";
import { FuncaoAtribuicao } from "../entidades/funcoes-atribuicao.js";
import { pessoaResumidaSchema } from "../pessoa/pessoa-resumida.js";

export const definirAprovadorSchema = z
    .object({
        usuarioId: z.uuid(),
    })
    .strict();

export const colaboradoresSchema = z
    .object({
        // Cada id custa consultas ao banco: sem teto, uma requisição com milhares deles vira milhares de consultas (L4)
        colaboradores: z.array(z.uuid()).min(1).max(50),
    })
    .strict();

// A atribuição gravada, como está (o que a tela precisar, como o nome da pessoa, entra na C1, acrescentando: D5)
export const atribuicaoRespostaSchema = z.object({
    registroId: z.uuid(),
    usuarioId: z.uuid(),
    funcao: z.enum(FuncaoAtribuicao),
    atribuidoPorId: z.uuid(),
    atribuidoEm: z.date(),
});

export const colaboradoresAdicionadosRespostaSchema = z.object({
    adicionados: z.array(atribuicaoRespostaSchema),
    jaEramColaboradores: z.array(z.uuid()),
});

export const colaboradoresRemovidosRespostaSchema = z.object({
    removidos: z.array(atribuicaoRespostaSchema),
    naoEramColaboradores: z.array(z.uuid()),
});

// Quem está no item (T09): uma pessoa por linha, com o nome e as funções dela no item; a inativa continua, marcada
// (é histórico)
export const pessoaDoRegistroSchema = pessoaResumidaSchema.extend({
    ativo: z.boolean(),
    funcoes: z.array(z.object({ funcao: z.enum(FuncaoAtribuicao), atribuidoEm: z.date() })),
});

export type AprovadorInput = z.infer<typeof definirAprovadorSchema>;
export type ColaboradoresInput = z.infer<typeof colaboradoresSchema>;
