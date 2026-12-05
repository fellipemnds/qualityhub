import { describe, expect, it } from "vitest";
import { paraConteudo } from "./painel-atividade";

// O texto do campo vira o JSON que o backend aceita (spec D-1): nó de texto nunca vazio (min 1 no conteudo.schema)
describe("paraConteudo", () => {
    it("uma linha vira um parágrafo, a linha em branco um parágrafo vazio", () => {
        expect(paraConteudo("Primeira\n\nTerceira")).toEqual({
            type: "doc",
            content: [
                { type: "paragraph", content: [{ type: "text", text: "Primeira" }] },
                { type: "paragraph" },
                { type: "paragraph", content: [{ type: "text", text: "Terceira" }] },
            ],
        });
    });

    it("tira as linhas em branco das pontas", () => {
        expect(paraConteudo("\n  Só isto  \n\n").content).toEqual([
            { type: "paragraph", content: [{ type: "text", text: "Só isto" }] },
        ]);
    });
});
