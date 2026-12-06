import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { ComentarNCBodyConteudo } from "@/api/gerado";
import { ConteudoDoComentario, type Mencoes } from "./conteudo-do-comentario";

const SEM_MENCOES = { pessoas: [], itens: [], anexos: [] };

const html = (content: unknown[], mencoes: Mencoes = SEM_MENCOES) =>
    renderToStaticMarkup(
        <MemoryRouter>
            <ConteudoDoComentario conteudo={{ type: "doc", content } as ComentarNCBodyConteudo} mencoes={mencoes} />
        </MemoryRouter>,
    );

// O comentário vira elementos do React, nunca HTML: o risco de XSS do feed (plano §7)
describe("ConteudoDoComentario", () => {
    it("o texto que parece HTML sai escapado", () => {
        const saida = html([
            { type: "paragraph", content: [{ type: "text", text: '<img src=x onerror="alert(1)">' }] },
        ]);
        expect(saida).not.toContain("<img");
        expect(saida).toContain("&lt;img");
    });

    it("o link http(s) abre em outra aba, sem passar o opener; o javascript: (forjado no banco) sai como texto", () => {
        const link = (href: string) => ({
            type: "paragraph",
            content: [{ type: "text", text: "laudo", marks: [{ type: "link", attrs: { href } }] }],
        });
        expect(html([link("https://x.com/laudo")])).toContain(
            '<a href="https://x.com/laudo" target="_blank" rel="noopener noreferrer nofollow"',
        );
        expect(html([link("javascript:alert(1)")])).not.toContain("<a");
    });

    it("o negrito, o itálico e a quebra de linha", () => {
        const saida = html([
            {
                type: "paragraph",
                content: [
                    { type: "text", text: "forte", marks: [{ type: "bold" }, { type: "italic" }] },
                    { type: "hardBreak" },
                    { type: "text", text: "fim" },
                ],
            },
        ]);
        expect(saida).toContain("<strong><em>forte</em></strong><br/>fim");
    });
});

describe("ConteudoDoComentario, as menções (4.5)", () => {
    const PESSOA = "0190a2b3-c4d5-7e6f-8a9b-000000000001";
    const ITEM = "0190a2b3-c4d5-7e6f-8a9b-000000000002";
    const ANEXO = "0190a2b3-c4d5-7e6f-8a9b-000000000003";
    const nos = [
        { type: "mencaoPessoa", attrs: { id: PESSOA } },
        { type: "mencaoItem", attrs: { id: ITEM } },
        { type: "mencaoAnexo", attrs: { id: ANEXO } },
    ];

    it("a pessoa pelo nome, o item com o link da página dele e o anexo com o link do arquivo", () => {
        const saida = html([{ type: "paragraph", content: nos }], {
            pessoas: [{ id: PESSOA, nome: "Ana <b>", apelido: null, foto: null }],
            itens: [{ id: ITEM, tipo: "ACAO_CORRETIVA", codigo: "AC-2026-0001" }],
            anexos: [{ id: ANEXO, nome: "laudo.pdf" }],
        });
        expect(saida).toContain("@Ana &lt;b&gt;");
        expect(saida).toContain(`href="/acoes-corretivas/${ITEM}"`);
        expect(saida).toContain("#AC-2026-0001");
        expect(saida).toContain(`href="/api/anexos/${ANEXO}"`);
        expect(saida).toContain("laudo.pdf");
    });

    it("o anexo excluído aparece como removido, sem link; o que a API não resolveu não vira link", () => {
        const saida = html([{ type: "paragraph", content: nos }]);
        expect(saida).toContain("anexo removido");
        expect(saida).not.toContain("<a");
    });
});
