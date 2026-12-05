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

    it("recusa nó fora da lista, atributo a mais e marca fora da lista", () => {
        expect(valido(doc(paragrafo("Oi"), { type: "image", attrs: { src: "x" } }))).toBe(false);
        expect(valido(doc({ type: "paragraph", content: [{ type: "codeBlock", text: "x" }] }))).toBe(false);
        expect(valido(doc({ type: "paragraph", attrs: { textAlign: "left" }, content: [texto("Oi")] }))).toBe(false);
        expect(valido(doc({ type: "paragraph", content: [{ ...texto("Oi"), marks: [{ type: "code" }] }] }))).toBe(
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

    // A 4.4 abre a quebra de linha e as marcas da D-2
    const comMarcas = (...marks: object[]) => doc({ type: "paragraph", content: [{ ...texto("Oi"), marks }] });
    const link = (href: string) => ({ type: "link", attrs: { href } });

    it("a quebra de linha (Shift+Enter) e o negrito, o itálico e o link http(s) passam (D-2)", () => {
        expect(valido(doc({ type: "paragraph", content: [texto("Oi"), { type: "hardBreak" }, texto("tchau")] }))).toBe(
            true,
        );
        expect(valido(comMarcas({ type: "bold" }, { type: "italic" }))).toBe(true);
        expect(valido(comMarcas(link("https://nortetel.com.br/po-07")))).toBe(true);
        expect(valido(comMarcas(link("http://intranet/laudo")))).toBe(true);
    });

    it("recusa o link que não é http(s): javascript:, data:, relativo (B8, risco de XSS)", () => {
        expect(valido(comMarcas(link("javascript:alert(1)")))).toBe(false);
        expect(valido(comMarcas(link("JaVaScRiPt:alert(1)")))).toBe(false);
        expect(valido(comMarcas(link("data:text/html,<script>alert(1)</script>")))).toBe(false);
        expect(valido(comMarcas(link("/api/usuarios")))).toBe(false);
        expect(valido(comMarcas(link(`https://x.com/${"a".repeat(2000)}`)))).toBe(false);
    });

    it("recusa atributo a mais no link e na marca, e a marca repetida em excesso", () => {
        expect(valido(comMarcas({ type: "link", attrs: { href: "https://x.com", target: "_blank" } }))).toBe(false);
        expect(valido(comMarcas({ type: "bold", attrs: { cor: "red" } }))).toBe(false);
        expect(valido(comMarcas(...Array.from({ length: 4 }, () => ({ type: "bold" }))))).toBe(false);
        expect(valido(doc({ type: "paragraph", content: [{ type: "hardBreak", text: "x" }] }))).toBe(false);
    });

    it("o comentário só com quebras de linha está vazio", () => {
        expect(valido(doc({ type: "paragraph", content: [{ type: "hardBreak" }, { type: "hardBreak" }] }))).toBe(false);
    });

    // A 4.5 abre as menções da D-2: o nó guarda só o id; o nome vem do banco na resposta
    const ID = "0190a2b3-c4d5-7e6f-8a9b-0c1d2e3f4a5b";
    const mencao = (type: string, attrs: object = { id: ID }) => ({ type, attrs });
    const comNos = (...nos: object[]) => doc({ type: "paragraph", content: nos });

    it("as menções de pessoa, item e anexo passam, e o comentário só com uma menção não está vazio (D-2, 4.5)", () => {
        expect(
            valido(comNos(texto("Veja "), mencao("mencaoPessoa"), mencao("mencaoItem"), mencao("mencaoAnexo"))),
        ).toBe(true);
        expect(valido(comNos(mencao("mencaoPessoa")))).toBe(true);
    });

    it("recusa a menção com o rótulo do editor, sem id ou com um id que não é UUID", () => {
        expect(valido(comNos(mencao("mencaoPessoa", { id: ID, label: "Ana" })))).toBe(false);
        expect(valido(comNos(mencao("mencaoItem", {})))).toBe(false);
        expect(valido(comNos(mencao("mencaoAnexo", { id: "1 OR 1=1" })))).toBe(false);
        expect(valido(comNos(mencao("mention")))).toBe(false);
    });

    it("até 50 menções por comentário; a 51ª recusa (L4: a validação lê cada uma no banco)", () => {
        expect(valido(comNos(...Array.from({ length: 50 }, () => mencao("mencaoPessoa"))))).toBe(true);
        expect(valido(comNos(...Array.from({ length: 51 }, () => mencao("mencaoPessoa"))))).toBe(false);
    });
});
