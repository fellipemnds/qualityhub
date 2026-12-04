import { describe, expect, it } from "vitest";
import { recusaAntesDeEnviar, TAMANHO_MAXIMO, tamanhoNaTela } from "./anexos";

describe("tamanhoNaTela", () => {
    it.each([
        [500, "500 B"],
        [2048, "2 KB"],
        [1536 * 1024, "1,5 MB"],
    ])("%i bytes viram %s", (bytes, esperado) => {
        expect(tamanhoNaTela(bytes)).toBe(esperado);
    });
});

describe("recusaAntesDeEnviar", () => {
    it("aceita foto e PDF até 10 MB, e o arquivo sem tipo (o servidor confere)", () => {
        expect(recusaAntesDeEnviar({ size: 1000, type: "image/jpeg" })).toBeNull();
        expect(recusaAntesDeEnviar({ size: TAMANHO_MAXIMO, type: "application/pdf" })).toBeNull();
        expect(recusaAntesDeEnviar({ size: 1000, type: "" })).toBeNull();
    });

    it("recusa o vazio, o grande demais e o tipo de fora, dizendo o porquê", () => {
        expect(recusaAntesDeEnviar({ size: 0, type: "image/png" })).toBe("O arquivo está vazio.");
        expect(recusaAntesDeEnviar({ size: TAMANHO_MAXIMO + 1, type: "image/png" })).toMatch(/^Passa de 10 MB/);
        expect(recusaAntesDeEnviar({ size: 1000, type: "image/heic" })).toBe("Só fotos (JPEG, PNG ou WebP) e PDF.");
    });
});
