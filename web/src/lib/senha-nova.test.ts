import { describe, expect, it } from "vitest";
import { problemaDaSenhaNova } from "./senha-nova";

describe("problemaDaSenhaNova (T-02, ui-ux.md §7.8)", () => {
    it("aceita 12 caracteres ou mais, repetida igual", () => {
        expect(problemaDaSenhaNova("doze-letras!", "doze-letras!")).toBeNull();
    });

    it("recusa menos de 12 caracteres", () => {
        expect(problemaDaSenhaNova("curta", "curta")).toBe("A senha precisa de pelo menos 12 caracteres.");
    });

    it("recusa mais de 72 bytes, contando a letra com acento como 2 (o limite do bcrypt)", () => {
        // 40 letras com acento = 80 bytes, mesmo com só 40 caracteres
        const comAcento = "é".repeat(40);
        expect(problemaDaSenhaNova(comAcento, comAcento)).toBe("Senha longa demais.");
        expect(problemaDaSenhaNova("a".repeat(72), "a".repeat(72))).toBeNull();
    });

    it("recusa quando a repetição não é igual", () => {
        expect(problemaDaSenhaNova("doze-letras!", "doze-letras?")).toBe("As duas senhas não são iguais.");
    });
});
