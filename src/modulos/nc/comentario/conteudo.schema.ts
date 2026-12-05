import { z } from "zod";
import { JSON_DO_COMENTARIO, TEXTO_LONGO } from "../../../compartilhado/validacao/tetos.js";

// O comentário é o JSON do editor (Tiptap, spec D-1), validado por estrutura: uma lista fechada de nós, cada um com os
// seus campos e nenhum outro (z.strictObject): os nós e as marcas da D-2 (as menções chegam na 4.5). Regra: a lista de
// nós só cresce; tirar um nó faria o comentário antigo que o usa derrubar o feed

// Alto o bastante para os 64 KB serem alcançáveis (um texto de 1 caractere ocupa uns 27 bytes), baixo o bastante para
// a lista ter teto (L4)
const NOS_POR_LISTA = 2000;

// O link só http e https (B8): o javascript: e o data: nunca chegam ao href do feed (risco de XSS)
const ENDERECO = 2000;
const marca = z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("bold") }),
    z.strictObject({ type: z.literal("italic") }),
    z.strictObject({
        type: z.literal("link"),
        attrs: z.strictObject({ href: z.url({ protocol: /^https?$/ }).max(ENDERECO) }),
    }),
]);

const texto = z.strictObject({
    type: z.literal("text"),
    // O jsonb do Postgres recusa o caractere nulo e a metade de um emoji (o surrogate solto, que o JSON.stringify
    // escreve como \ud800): os dois dariam 500 na gravação
    text: z
        .string()
        .min(1)
        .max(TEXTO_LONGO)
        .refine((t) => !t.includes("\u0000") && !/\p{Cs}/u.test(t), "O texto tem um caractere inválido."),
    // As três marcas no máximo, uma de cada
    marks: z.array(marca).max(3).optional(),
});

// A quebra de linha dentro do parágrafo (Shift+Enter)
const quebra = z.strictObject({ type: z.literal("hardBreak") });

const paragrafo = z.strictObject({
    type: z.literal("paragraph"),
    // O parágrafo vazio vale: é a linha em branco do editor
    content: z
        .array(z.discriminatedUnion("type", [texto, quebra]))
        .max(NOS_POR_LISTA)
        .optional(),
});

// O texto puro do comentário, sem a marcação: o que a pessoa escreveu
const textoPuro = (doc: { content: { content?: ({ type: "text"; text: string } | { type: "hardBreak" })[] }[] }) =>
    doc.content.flatMap((p) => (p.content ?? []).map((no) => (no.type === "text" ? no.text : ""))).join("");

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
