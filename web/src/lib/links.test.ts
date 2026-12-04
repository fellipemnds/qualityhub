import { describe, expect, it } from "vitest";
import { pedacosComLinks } from "./links";

describe("pedacosComLinks (B8)", () => {
    it("sem link, um pedaço só de texto", () => {
        expect(pedacosComLinks("Rebarba no furo")).toEqual([{ texto: "Rebarba no furo" }]);
    });

    it("separa o link do texto em volta, e a pontuação do fim fica fora do link", () => {
        expect(pedacosComLinks("Ver https://exemplo.com/a?b=1. E http://x.io/doc).")).toEqual([
            { texto: "Ver " },
            { link: "https://exemplo.com/a?b=1" },
            { texto: ". E " },
            { link: "http://x.io/doc" },
            { texto: ")." },
        ]);
    });

    it("só http e https viram link (Matthew, 04/12): javascript:, ftp: e www. ficam texto", () => {
        for (const texto of ["javascript:alert(1)", "ftp://x.io/a", "www.exemplo.com", "HTTPS//quebrado"]) {
            expect(pedacosComLinks(texto)).toEqual([{ texto }]);
        }
    });

    it("o link no começo e no fim, e a quebra de linha fica no texto", () => {
        expect(pedacosComLinks("https://a.com\nfoto: https://b.com/f.jpg")).toEqual([
            { link: "https://a.com" },
            { texto: "\nfoto: " },
            { link: "https://b.com/f.jpg" },
        ]);
    });
});
