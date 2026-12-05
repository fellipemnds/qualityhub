import { describe, expect, it } from "vitest";
import {
    chamar,
    investigacaoAberta,
    ncAbertaSemAprovador,
    ncPublicada,
    perfisDeFora,
} from "../../../testes/cenarios.js";

describe("GET /registros/busca", () => {
    it("acha o item publicado por parte do código, sem diferenciar maiúscula, com o texto; o rascunho não vem (RN-11)", async () => {
        // Prepara: uma NC com a investigação publicada e um rascunho de NC
        const { editor, nc, investigacao } = await investigacaoAberta();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "Rascunho sem código" });
        const { visualizador } = await perfisDeFora();

        // Chama
        const porCodigo = await chamar(visualizador, "GET", "/api/registros/busca?q=nc-20", 200);
        const todos = await chamar(visualizador, "GET", "/api/registros/busca", 200);

        // Confere: sem q, os mais novos primeiro
        expect(porCodigo.itens).toEqual([
            {
                id: nc.id,
                tipo: "NAO_CONFORMIDADE",
                codigo: expect.stringMatching(/^NC-\d{4}-0001$/),
                texto: "Vazamento de óleo na linha 2",
            },
        ]);
        expect(todos.itens.map((item: { id: string }) => item.id)).toEqual([investigacao.id, nc.id]);
    });

    it("traz no máximo 10 itens (L4)", async () => {
        // Prepara: 11 NCs publicadas
        const { editor } = await ncPublicada();
        for (let i = 0; i < 10; i++) await ncAbertaSemAprovador(editor, `Outra NC ${i}`);

        // Chama e confere
        expect((await chamar(editor, "GET", "/api/registros/busca?q=NC", 200)).itens).toHaveLength(10);
    });

    it("quem não vê NC recebe 403", async () => {
        // Prepara
        const { semPapel, admin } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", "/api/registros/busca", 403);
        await chamar(admin, "GET", "/api/registros/busca", 403);
    });
});
