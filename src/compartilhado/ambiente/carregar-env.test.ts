import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { carregarEnv } from "./carregar-env.js";

describe("carregarEnv", () => {
    afterEach(() => {
        delete process.env.QH_TESTE_SO_NO_ARQUIVO;
        delete process.env.QH_TESTE_JA_EXISTIA;
    });

    it("lê o .env quando ele existe, sem trocar o que já está no ambiente", () => {
        // Prepara: o ambiente já tem uma variável, e o arquivo traz outro valor para ela e uma nova
        const pasta = mkdtempSync(join(tmpdir(), "qh-env-"));
        const arquivo = join(pasta, ".env");
        writeFileSync(arquivo, 'QH_TESTE_SO_NO_ARQUIVO="do-arquivo"\nQH_TESTE_JA_EXISTIA="do-arquivo"\n');
        process.env.QH_TESTE_JA_EXISTIA = "do-ambiente";

        // Chama
        carregarEnv(arquivo);

        // Confere: a nova entra, e a do ambiente vale (é o que protege o banco de teste de um .env no PC)
        expect(process.env.QH_TESTE_SO_NO_ARQUIVO).toBe("do-arquivo");
        expect(process.env.QH_TESTE_JA_EXISTIA).toBe("do-ambiente");
    });

    it("sem o .env (produção, CI), não faz nada e não dá erro", () => {
        // Prepara
        const inexistente = join(mkdtempSync(join(tmpdir(), "qh-env-")), ".env");

        // Chama e confere
        expect(() => carregarEnv(inexistente)).not.toThrow();
        expect(process.env.QH_TESTE_SO_NO_ARQUIVO).toBeUndefined();
    });
});
