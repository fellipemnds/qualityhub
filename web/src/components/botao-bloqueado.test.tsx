import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BotaoBloqueado } from "./botao-bloqueado";

// O que o leitor de tela recebe: o botão no Tab, marcado como desabilitado, e descrito pela lista do que falta
describe("BotaoBloqueado", () => {
    const html = renderToStaticMarkup(
        <BotaoBloqueado
            rotulo="Enviar para aprovação"
            titulo="Para enviar, falta:"
            falta={["Descrição: é obrigatório.", "Executada em: é obrigatório."]}
        />,
    );
    // Sem DOM no teste (ambiente node): o HTML lido por expressão, o bastante para estes atributos
    const botao = html.match(/<button[^>]*>/)?.[0] ?? "";
    const descricaoId = botao.match(/aria-describedby="([^"]+)"/)?.[1];
    const descricao = html.match(new RegExp(`<div id="${descricaoId}"[^>]*>(.*?)</div>`))?.[0] ?? "";
    const texto = (trecho: string) => trecho.replace(/<[^>]+>/g, "");

    it("fica no Tab: aria-disabled, e não disabled", () => {
        expect(botao).toContain('aria-disabled="true"');
        expect(botao).not.toMatch(/\sdisabled[\s=>]/);
    });

    it("é descrito pelo que falta, mesmo com o balão fechado", () => {
        expect(texto(descricao)).toBe("Para enviar, falta:Descrição: é obrigatório.Executada em: é obrigatório.");
        expect(descricao).toMatch(/^<div[^>]*\shidden[\s=>]/);
    });
});
