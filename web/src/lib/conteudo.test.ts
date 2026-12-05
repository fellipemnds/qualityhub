import { describe, expect, it } from "vitest";
import { limparConteudo, paraOEditor } from "./conteudo";

const texto = (text: string, marks?: object[]) => ({ type: "text", text, ...(marks && { marks }) });
const paragrafo = (...content: object[]) => ({ type: "paragraph", content });

// O JSON do Tiptap vira o que a D-2 aceita: sem isso o backend recusa o comentário (400)
describe("limparConteudo", () => {
    it("o link fica só com o href: o Tiptap grava target, rel, class e title", () => {
        const doEditor = {
            type: "doc",
            content: [
                paragrafo(
                    texto("laudo", [
                        { type: "bold" },
                        {
                            type: "link",
                            attrs: {
                                href: "https://x.com",
                                target: "_blank",
                                rel: "noopener",
                                class: null,
                                title: null,
                            },
                        },
                    ]),
                ),
            ],
        };
        expect(limparConteudo(doEditor).content).toEqual([
            paragrafo(texto("laudo", [{ type: "bold" }, { type: "link", attrs: { href: "https://x.com" } }])),
        ]);
    });

    it("o link que não é http(s) e a marca ou o nó fora da D-2 caem, o texto fica", () => {
        const doEditor = {
            type: "doc",
            content: [
                paragrafo(
                    texto("clique", [{ type: "link", attrs: { href: "javascript:alert(1)" } }, { type: "code" }]),
                ),
                { type: "heading", content: [texto("título")] },
            ],
        };
        expect(limparConteudo(doEditor).content).toEqual([paragrafo(texto("clique"))]);
    });

    it("a quebra de linha fica; as linhas em branco das pontas saem, as do meio ficam", () => {
        const doEditor = {
            type: "doc",
            content: [
                { type: "paragraph" },
                paragrafo(texto("um"), { type: "hardBreak" }, texto("dois")),
                { type: "paragraph" },
                paragrafo(texto("três")),
                paragrafo(texto("   ")),
            ],
        };
        expect(limparConteudo(doEditor).content).toEqual([
            paragrafo(texto("um"), { type: "hardBreak" }, texto("dois")),
            { type: "paragraph" },
            paragrafo(texto("três")),
        ]);
    });
});

describe("limparConteudo, as menções (4.5)", () => {
    const ID = "0190a2b3-c4d5-7e6f-8a9b-0c1d2e3f4a5b";

    it("a menção fica só com o id: o rótulo e o caractere do editor caem (o nome vem do banco)", () => {
        const doEditor = {
            type: "doc",
            content: [
                paragrafo(texto("Veja "), {
                    type: "mencaoPessoa",
                    attrs: { id: ID, label: "Ana", mentionSuggestionChar: "@" },
                }),
            ],
        };
        expect(limparConteudo(doEditor).content).toEqual([
            paragrafo(texto("Veja "), { type: "mencaoPessoa", attrs: { id: ID } }),
        ]);
    });

    it("o parágrafo só com uma menção não é linha em branco; a menção sem id cai", () => {
        const doEditor = {
            type: "doc",
            content: [
                paragrafo({ type: "mencaoItem", attrs: { id: ID } }),
                paragrafo({ type: "mencaoAnexo", attrs: { id: null } }, texto("ok")),
            ],
        };
        expect(limparConteudo(doEditor).content).toEqual([
            paragrafo({ type: "mencaoItem", attrs: { id: ID } }),
            paragrafo(texto("ok")),
        ]);
    });
});

describe("paraOEditor", () => {
    it("devolve o rótulo e o caractere de cada menção; o anexo que saiu fica como removido", () => {
        const conteudo = {
            type: "doc" as const,
            content: [
                {
                    type: "paragraph" as const,
                    content: [
                        { type: "text" as const, text: "Oi " },
                        { type: "mencaoPessoa" as const, attrs: { id: "p" } },
                        { type: "mencaoItem" as const, attrs: { id: "i" } },
                        { type: "mencaoAnexo" as const, attrs: { id: "a" } },
                    ],
                },
            ],
        };
        const doc = paraOEditor(conteudo, {
            pessoas: [{ id: "p", nome: "Ana" }],
            itens: [{ id: "i", codigo: "AC-2026-0001" }],
            anexos: [],
        });
        expect(doc.content?.[0]?.content).toEqual([
            { type: "text", text: "Oi " },
            { type: "mencaoPessoa", attrs: { id: "p", label: "Ana", mentionSuggestionChar: "@" } },
            { type: "mencaoItem", attrs: { id: "i", label: "AC-2026-0001", mentionSuggestionChar: "#" } },
            { type: "mencaoAnexo", attrs: { id: "a", label: "anexo removido", mentionSuggestionChar: "#" } },
        ]);
    });
});
