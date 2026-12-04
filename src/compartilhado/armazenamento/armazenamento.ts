import { createReadStream } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Onde os anexos ficam (TRD §8.1): em produção, o volume do Docker (ANEXO_PASTA=/anexos, exigida no exigir-ambiente);
// em desenvolvimento e nos testes, uma pasta local. O resto do código só usa salvar, ler e apagar
function pasta() {
    return process.env.ANEXO_PASTA ?? path.resolve("anexos");
}

// A chave é sempre um UUID gerado pelo servidor, nunca o nome original: não há como ela sair da pasta. A conferência
// fica por garantia, para um erro futuro de quem chama não virar escrita fora dela
function caminho(chave: string) {
    if (!/^[0-9a-f-]{36}$/.test(chave)) {
        throw new Error(`Chave de anexo inválida: ${chave}`);
    }
    return path.join(pasta(), chave);
}

export const armazenamento = {
    async salvar(chave: string, conteudo: Uint8Array) {
        await mkdir(pasta(), { recursive: true });
        // "wx": falha se o arquivo já existir, em vez de sobrescrever outro anexo
        await writeFile(caminho(chave), conteudo, { flag: "wx" });
    },

    ler(chave: string) {
        return createReadStream(caminho(chave));
    },

    // Sem erro se o arquivo já não existir: apagar duas vezes dá no mesmo
    async apagar(chave: string) {
        await rm(caminho(chave), { force: true });
    },
};
