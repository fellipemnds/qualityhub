import type { JSONContent } from "@tiptap/react";
import type { ComentarNCBodyConteudo } from "@/api/gerado";

type Paragrafo = ComentarNCBodyConteudo["content"][number];
type No = NonNullable<Paragrafo["content"]>[number];
type Marca = NonNullable<Extract<No, { type: "text" }>["marks"]>[number];

// O que o backend aceita (spec D-2): o link só http e https. A mesma régua aqui, para nunca pôr outro href na tela
export const ehEnderecoWeb = (href: unknown): href is string => typeof href === "string" && /^https?:\/\//i.test(href);

// Os nós de menção (4.5): o editor grava o id, o rótulo e o caractere; o backend aceita só o id
const NOS_DE_MENCAO = ["mencaoPessoa", "mencaoItem", "mencaoAnexo"] as const;
type NoDeMencao = (typeof NOS_DE_MENCAO)[number];
const ehMencao = (tipo: string | undefined): tipo is NoDeMencao => NOS_DE_MENCAO.includes(tipo as NoDeMencao);

// O JSON do editor só com o que a D-2 aceita: o Tiptap grava no link o target, o rel, o class e o title, e o backend
// recusa atributo a mais (400). O resto (um nó que o editor não tem) cai fora em vez de recusar o comentário inteiro
export function limparConteudo(json: JSONContent): ComentarNCBodyConteudo {
    const paragrafos = (json.content ?? []).filter((p) => p.type === "paragraph");
    // As linhas em branco das pontas saem, como no trim do texto
    const temAlgo = (p: JSONContent) =>
        (p.content ?? []).some((no) => (no.type === "text" && no.text?.trim()) || ehMencao(no.type));
    const primeiro = paragrafos.findIndex(temAlgo);
    const ultimo = paragrafos.findLastIndex(temAlgo);
    return {
        type: "doc",
        content: paragrafos.slice(primeiro, ultimo + 1).map((p) => {
            const nos = (p.content ?? []).flatMap((no): No[] => {
                if (no.type === "hardBreak") return [{ type: "hardBreak" }];
                if (ehMencao(no.type)) {
                    const id = no.attrs?.id;
                    return typeof id === "string" ? [{ type: no.type, attrs: { id } }] : [];
                }
                if (no.type !== "text" || !no.text) return [];
                const marks = (no.marks ?? []).flatMap((m): Marca[] => {
                    if (m.type === "bold" || m.type === "italic") return [{ type: m.type }];
                    if (m.type === "link" && ehEnderecoWeb(m.attrs?.href))
                        return [{ type: "link", attrs: { href: m.attrs.href } }];
                    return [];
                });
                return [marks.length > 0 ? { type: "text", text: no.text, marks } : { type: "text", text: no.text }];
            });
            return nos.length > 0 ? { type: "paragraph", content: nos } : { type: "paragraph" };
        }),
    } as ComentarNCBodyConteudo;
}

type Mencoes = {
    pessoas: { id: string; nome: string }[];
    itens: { id: string; codigo: string | null }[];
    anexos: { id: string; nome: string }[];
};

// O caminho de volta, para editar: o comentário gravado tem só o id de cada menção, e o editor mostra o rótulo e o
// caractere. O rótulo vem da resposta da API; o que saiu (o anexo excluído) fica com o rótulo de quando foi removido
export function paraOEditor(conteudo: ComentarNCBodyConteudo, mencoes: Mencoes): JSONContent {
    const rotulo = (tipo: NoDeMencao, id: string) => {
        if (tipo === "mencaoPessoa") return mencoes.pessoas.find((p) => p.id === id)?.nome ?? "pessoa";
        if (tipo === "mencaoItem") return mencoes.itens.find((i) => i.id === id)?.codigo ?? "item";
        return mencoes.anexos.find((a) => a.id === id)?.nome ?? "anexo removido";
    };
    return {
        type: "doc",
        content: conteudo.content.map((p) => ({
            ...p,
            content: p.content?.map((no) =>
                ehMencao(no.type) && "attrs" in no
                    ? {
                          type: no.type,
                          attrs: {
                              id: no.attrs.id,
                              label: rotulo(no.type, no.attrs.id),
                              mentionSuggestionChar: no.type === "mencaoPessoa" ? "@" : "#",
                          },
                      }
                    : no,
            ),
        })),
    };
}
