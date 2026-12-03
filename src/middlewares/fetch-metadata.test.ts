import { describe, expect, it } from "vitest";
import { app } from "../app.js";
import { loginComo } from "../testes/fabricas.js";

// O navegador diz, no Sec-Fetch-Site, de onde veio o pedido. O SameSite=Strict do cookie barra outro site, mas não um
// subdomínio irmão (outro *.nortetel.com é o mesmo "site"): o hook recusa a escrita que não vier da própria origem
// (D1, revisão de segurança da A4, S5)
describe("Fetch Metadata: escrita só da própria origem", () => {
    it.each(["cross-site", "same-site"])(
        "um POST com Sec-Fetch-Site %s é recusado com 403, e a sessão continua de pé",
        async (origem) => {
            // Prepara
            const editor = await loginComo("editor");

            // Chama: o pedido que derrubaria todas as sessões, vindo de fora
            const resposta = await app.inject({
                method: "POST",
                url: "/api/auth/sair-de-todos",
                headers: { ...editor.autenticacao, "sec-fetch-site": origem },
            });

            // Confere: recusado, e nada mudou (a sessão ainda vale)
            expect(resposta.statusCode).toBe(403);
            expect(resposta.json()).toEqual({ mensagem: "Pedido de outra origem recusado" });
            const eu = await app.inject({ method: "GET", url: "/api/auth/eu", headers: editor.autenticacao });
            expect(eu.statusCode).toBe(200);
        },
    );

    it.each<[string | undefined, string]>([
        ["same-origin", "a própria tela do sistema"],
        ["none", "o endereço digitado ou um favorito"],
        [undefined, "sem o cabeçalho: um cliente que não é navegador, ou um navegador antigo"],
    ])("um POST com Sec-Fetch-Site %s passa (%s)", async (origem) => {
        // Prepara
        const editor = await loginComo("editor");
        const cabecalho = origem === undefined ? {} : { "sec-fetch-site": origem };

        // Chama
        const resposta = await app.inject({
            method: "POST",
            url: "/api/auth/logout",
            headers: { ...editor.autenticacao, ...cabecalho },
        });

        // Confere
        expect(resposta.statusCode).toBe(204);
    });

    it("leitura de outra origem passa: o GET não muda nada, e o CORS já impede o outro site de ler a resposta", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await app.inject({
            method: "GET",
            url: "/api/auth/eu",
            headers: { ...editor.autenticacao, "sec-fetch-site": "cross-site" },
        });

        // Confere
        expect(resposta.statusCode).toBe(200);
    });
});
