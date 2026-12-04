import { z } from "zod";
import { conteudoSchema } from "./conteudo.schema.js";

export const comentarSchema = z.strictObject({
    conteudo: conteudoSchema,
    // A quem responde: um comentário da mesma NC. A resposta de uma resposta vai para o raiz (RN-34)
    respostaAId: z.uuid().optional(),
});

export type ComentarInput = z.infer<typeof comentarSchema>;

export const editarComentarioSchema = z.strictObject({ conteudo: conteudoSchema });

export type EditarComentarioInput = z.infer<typeof editarComentarioSchema>;

export const comentarioRespostaSchema = z.object({
    id: z.uuid(),
    naoConformidadeId: z.uuid(),
    autor: z.object({ id: z.uuid(), nome: z.string() }),
    conteudo: conteudoSchema,
    respostaAId: z.uuid().nullable(),
    criadoEm: z.date(),
    // Preenchido só pela edição: o marcador "editado" (RN-31)
    editadoEm: z.date().nullable(),
});
