import { describe, expect, it } from "vitest";
import { armazenamento } from "./armazenamento.js";

// A trava do caminho: uma chave que não é UUID nunca vira arquivo, nem fora da pasta nem dentro dela
describe("armazenamento", () => {
    it.each(["../fora", "/etc/passwd", "foto.jpg", ""])("recusa a chave %j", async (chave) => {
        // Chama e confere
        await expect(armazenamento.salvar(chave, new Uint8Array([1]))).rejects.toThrow(/Chave de anexo inválida/);
        await expect(armazenamento.apagar(chave)).rejects.toThrow(/Chave de anexo inválida/);
        expect(() => armazenamento.ler(chave)).toThrow(/Chave de anexo inválida/);
    });
});
