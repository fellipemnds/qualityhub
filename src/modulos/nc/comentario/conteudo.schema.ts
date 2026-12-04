import { z } from "zod";
import { JSON_DO_COMENTARIO, TEXTO_LONGO } from "../../../compartilhado/validacao/tetos.js";

// O comentário é o JSON do editor (Tiptap, spec D-1), validado por estrutura: uma lista fechada de nós, cada um com os
// seus campos e nenhum outro (z.strictObject). A 4.4 abre os outros nós da D-2. Regra: a lista de nós só cresce; tirar
// um nó faria o comentário antigo que o usa derrubar o feed

// Alto o bastante para os 64 KB serem alcançáveis (um texto de 1 caractere ocupa uns 27 bytes), baixo o bastante para
// a lista ter teto (L4)
const NOS_POR_LISTA = 2000;

const texto = z.strictObject({
    type: z.literal("text"),
    // O caractere nulo não cabe num texto do Postgres (daria 500)
    text: z
        .string()
        .min(1)
        .max(TEXTO_LONGO)
        .refine((t) => !t.includes("\u0000"), "O texto tem um caractere inválido."),
});

const paragrafo = z.strictObject({
    type: z.literal("paragraph"),
    // O parágrafo vazio vale: é a linha em branco do editor
    content: z.array(texto).max(NOS_POR_LISTA).optional(),
});

// O texto puro do comentário, sem a marcação: o que a pessoa escreveu
const textoPuro = (doc: { content: { content?: { text: string }[] }[] }) =>
    doc.content.flatMap((p) => (p.content ?? []).map((t) => t.text)).join("");

export const conteudoSchema = z
    .strictObject({
        type: z.literal("doc"),
        content: z.array(paragrafo).min(1).max(NOS_POR_LISTA),
    })
    .superRefine((doc, ctx) => {
        const puro = textoPuro(doc);
        if (puro.trim() === "") ctx.addIssue({ code: "custom", message: "O comentário está vazio." });
        if (puro.length > TEXTO_LONGO)
            ctx.addIssue({ code: "custom", message: `O comentário pode ter no máximo ${TEXTO_LONGO} caracteres.` });
        if (Buffer.byteLength(JSON.stringify(doc)) > JSON_DO_COMENTARIO)
            ctx.addIssue({ code: "custom", message: "O comentário passou do tamanho máximo." });
    });

export type Conteudo = z.infer<typeof conteudoSchema>;

export const comentarSchema = z.strictObject({
    conteudo: conteudoSchema,
    // A quem responde: um comentário da mesma NC (RN-34)
    respostaAId: z.uuid().optional(),
});

export const editarComentarioSchema = z.strictObject({ conteudo: conteudoSchema });
