import { randomUUID } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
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

describe("armazenamento.listar", () => {
    const pastaOriginal = process.env.ANEXO_PASTA;
    afterEach(() => {
        process.env.ANEXO_PASTA = pastaOriginal;
    });

    it("lista só os arquivos com nome de chave, com a data da última escrita", async () => {
        // Prepara: uma pasta nova, com uma chave e um arquivo de outro dono
        process.env.ANEXO_PASTA = await mkdtemp(path.join(tmpdir(), "qh-listar-"));
        const chave = randomUUID();
        await armazenamento.salvar(chave, new Uint8Array([1]));
        await writeFile(path.join(process.env.ANEXO_PASTA, "leia-me.txt"), "não é anexo");

        // Chama
        const arquivos = await armazenamento.listar();

        // Confere
        expect(arquivos).toEqual([{ chave, modificadoEm: expect.any(Date) }]);
    });

    it("sem a pasta, a lista é vazia", async () => {
        // Prepara
        process.env.ANEXO_PASTA = path.join(tmpdir(), `qh-nao-existe-${randomUUID()}`);

        // Chama e confere
        expect(await armazenamento.listar()).toEqual([]);
    });

    it("outro erro ao ler a pasta sobe (a limpeza não roda às cegas)", async () => {
        // Prepara: a "pasta" é um arquivo
        const arquivo = path.join(await mkdtemp(path.join(tmpdir(), "qh-listar-")), "arquivo");
        await writeFile(arquivo, "x");
        process.env.ANEXO_PASTA = arquivo;

        // Chama e confere
        await expect(armazenamento.listar()).rejects.toThrow(/ENOTDIR/);
    });
});
