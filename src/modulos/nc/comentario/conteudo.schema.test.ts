import { describe, expect, it } from "vitest";
import { conteudoSchema } from "./conteudo.schema.js";

const texto = (text: string) => ({ type: "text", text });
const paragrafo = (...textos: string[]) => ({ type: "paragraph", content: textos.map(texto) });
const doc = (...paragrafos: object[]) => ({ type: "doc", content: paragrafos });

const valido = (conteudo: unknown) => conteudoSchema.safeParse(conteudo).success;

describe("conteudoSchema (o JSON do comentário, spec D-1 a D-3)", () => {
    it("o mínimo do editor passa: um parágrafo com um texto", () => {
        expect(valido(doc(paragrafo("Oi")))).toBe(true);
    });

    it("o parágrafo vazio passa (a linha em branco do editor)", () => {
        expect(valido(doc(paragrafo("Oi"), { type: "paragraph" }, paragrafo("tchau")))).toBe(true);
    });

    it("recusa nó fora da lista, atributo a mais e marca (a 4.4 abre as marcas)", () => {
        expect(valido(doc(paragrafo("Oi"), { type: "image", attrs: { src: "x" } }))).toBe(false);
        expect(valido(doc({ type: "paragraph", content: [{ type: "codeBlock", text: "x" }] }))).toBe(false);
        expect(valido(doc({ type: "paragraph", attrs: { textAlign: "left" }, content: [texto("Oi")] }))).toBe(false);
        expect(valido(doc({ type: "paragraph", content: [{ ...texto("Oi"), marks: [{ type: "bold" }] }] }))).toBe(
            false,
        );
        expect(valido({ ...doc(paragrafo("Oi")), html: "<b>Oi</b>" })).toBe(false);
    });

    it("recusa o comentário sem texto: nenhum parágrafo, texto vazio, só espaços", () => {
        expect(valido(doc())).toBe(false);
        expect(valido(doc({ type: "paragraph" }))).toBe(false);
        expect(valido(doc(paragrafo("")))).toBe(false);
        expect(valido(doc(paragrafo("   "), paragrafo("\n\t")))).toBe(false);
    });

    it("5.000 caracteres passam e 5.001 não, somando os parágrafos", () => {
        expect(valido(doc(paragrafo("a".repeat(2500)), paragrafo("b".repeat(2500))))).toBe(true);
        expect(valido(doc(paragrafo("a".repeat(2500)), paragrafo("b".repeat(2501))))).toBe(false);
    });

    it("recusa o JSON acima de 64 KB mesmo com menos de 5.000 caracteres (marcação demais)", () => {
        // 3.000 textos de 1 caractere: 3.000 caracteres e uns 80 KB de JSON
        const cheio = paragrafo(...Array.from({ length: 1000 }, () => "a"));
        const conteudo = doc(cheio, cheio, cheio);
        expect(JSON.stringify(conteudo).length).toBeGreaterThan(64 * 1024);

        expect(valido(conteudo)).toBe(false);
    });

    it("recusa o que o jsonb do Postgres não grava: o caractere nulo e a metade de um emoji (surrogate solto)", () => {
        expect(valido(doc(paragrafo("a\u0000b")))).toBe(false);
        expect(valido(doc(paragrafo("a\ud800")))).toBe(false);
        expect(valido(doc(paragrafo("fim\udc00")))).toBe(false);
        // O emoji inteiro (os dois surrogates juntos) passa
        expect(valido(doc(paragrafo("ok 👍")))).toBe(true);
    });
});
