import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ComentarNCBodyConteudo } from "@/api/gerado";
import { ConteudoDoComentario } from "./conteudo-do-comentario";

const html = (content: unknown[]) =>
    renderToStaticMarkup(<ConteudoDoComentario conteudo={{ type: "doc", content } as ComentarNCBodyConteudo} />);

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
