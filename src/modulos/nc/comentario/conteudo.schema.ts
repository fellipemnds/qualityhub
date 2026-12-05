import { z } from "zod";
import { JSON_DO_COMENTARIO, TEXTO_LONGO } from "../../../compartilhado/validacao/tetos.js";

// O comentário é o JSON do editor (Tiptap, spec D-1), validado por estrutura: uma lista fechada de nós, cada um com os
// seus campos e nenhum outro (z.strictObject): os nós e as marcas da D-2. Regra: a lista de nós só cresce; tirar um nó
// faria o comentário antigo que o usa derrubar o feed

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

// As menções (4.5, D-2): o nó guarda só o id. O nome, o código e o arquivo vêm do banco na resposta, então renomear
// uma pessoa não deixa o comentário antigo desatualizado, e o texto do rótulo nunca é confiado ao cliente
const mencao = <T extends string>(type: T) =>
    z.strictObject({ type: z.literal(type), attrs: z.strictObject({ id: z.uuid() }) });
export const NOS_DE_MENCAO = ["mencaoPessoa", "mencaoItem", "mencaoAnexo"] as const;

// Cada menção é lida no banco ao gravar: o teto segura o tamanho dessa consulta (L4)
export const MENCOES_POR_COMENTARIO = 50;

const paragrafo = z.strictObject({
    type: z.literal("paragraph"),
    // O parágrafo vazio vale: é a linha em branco do editor
    content: z
        .array(z.discriminatedUnion("type", [texto, quebra, ...NOS_DE_MENCAO.map(mencao)]))
        .max(NOS_POR_LISTA)
        .optional(),
});

type No = NonNullable<z.infer<typeof paragrafo>["content"]>[number];
const ehMencao = (no: No) => no.type !== "text" && no.type !== "hardBreak";

// O texto puro do comentário, sem a marcação: o que a pessoa escreveu. A menção conta como um caractere, então o
// comentário só com uma menção não está vazio
const textoPuro = (doc: { content: { content?: No[] }[] }) =>
    doc.content
        .flatMap((p) => (p.content ?? []).map((no) => (no.type === "text" ? no.text : ehMencao(no) ? "@" : "")))
        .join("");

// Os ids mencionados, sem repetição, por tipo de nó (o que o service confere e grava)
export function mencoesDoConteudo(doc: { content: { content?: No[] }[] }) {
    const ids = { mencaoPessoa: new Set<string>(), mencaoItem: new Set<string>(), mencaoAnexo: new Set<string>() };
    for (const no of doc.content.flatMap((p) => p.content ?? [])) {
        if (no.type !== "text" && no.type !== "hardBreak") ids[no.type].add(no.attrs.id);
    }
    return { pessoas: [...ids.mencaoPessoa], itens: [...ids.mencaoItem], anexos: [...ids.mencaoAnexo] };
}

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
        const mencoes = doc.content.flatMap((p) => (p.content ?? []).filter(ehMencao)).length;
        if (mencoes > MENCOES_POR_COMENTARIO)
            ctx.addIssue({
                code: "custom",
                message: `O comentário pode ter no máximo ${MENCOES_POR_COMENTARIO} menções.`,
            });
        if (Buffer.byteLength(JSON.stringify(doc)) > JSON_DO_COMENTARIO)
            ctx.addIssue({ code: "custom", message: "O comentário passou do tamanho máximo." });
    });

export type Conteudo = z.infer<typeof conteudoSchema>;
