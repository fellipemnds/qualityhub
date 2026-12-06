import { z } from "zod";
import { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { pessoaResumidaSchema } from "../../../compartilhado/pessoa/pessoa-resumida.js";
import { paginacaoCursorSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { historicoNCItemSchema } from "../nc/nc.schema.js";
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
    autor: pessoaResumidaSchema,
    conteudo: conteudoSchema,
    respostaAId: z.uuid().nullable(),
    criadoEm: z.date(),
    // Preenchido só pela edição: o marcador "editado" (RN-31)
    editadoEm: z.date().nullable(),
    // O que os nós de menção do conteúdo apontam, resolvido no banco (4.5). O anexo excluído não vem: a tela o mostra
    // como removido
    mencoes: z.object({
        pessoas: z.array(pessoaResumidaSchema),
        itens: z.array(z.object({ id: z.uuid(), tipo: z.enum(TipoRegistro), codigo: z.string().nullable() })),
        anexos: z.array(z.object({ id: z.uuid(), nome: z.string() })),
    }),
});

// O filtro do painel Atividade (4.3)
export const TipoDoFeed = { TUDO: "TUDO", COMENTARIOS: "COMENTARIOS", EVENTOS: "EVENTOS" } as const;

export const feedQuerySchema = paginacaoCursorSchema.extend({
    // Um filho da NC (ou ela mesma): só os eventos dele, sem comentários (o atalho "Atividade deste item", J10)
    item: z.uuid().optional(),
    tipo: z.enum(TipoDoFeed).default("TUDO"),
});

export type FeedQuery = z.infer<typeof feedQuerySchema>;

// Uma linha do feed: um evento (o item do histórico, que já tem um campo "tipo", vai dentro de "evento") ou um
// comentário raiz com as respostas dentro
export const linhaDoFeedSchema = z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("EVENTO"), id: z.uuid(), evento: historicoNCItemSchema }),
    // As primeiras respostas (o teto do feed, L4) e o total: o resto vem do GET /comentarios/:id/respostas
    comentarioRespostaSchema.extend({
        tipo: z.literal("COMENTARIO"),
        respostas: z.array(comentarioRespostaSchema),
        totalDeRespostas: z.number().int(),
    }),
]);
