import { createReadStream } from "node:fs";
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// Onde os anexos ficam (TRD §8.1): em produção, o volume do Docker (ANEXO_PASTA=/anexos, exigida no exigir-ambiente);
// em desenvolvimento e nos testes, uma pasta local. O resto do código só usa salvar, ler e apagar
function pasta() {
    return process.env.ANEXO_PASTA ?? path.resolve("anexos");
}

// A chave é sempre um UUID gerado pelo servidor, nunca o nome original: não há como ela sair da pasta. A conferência
// fica por garantia, para um erro futuro de quem chama não virar escrita fora dela
const CHAVE = /^[0-9a-f-]{36}$/;

function caminho(chave: string) {
    if (!CHAVE.test(chave)) {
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

    // Os arquivos da pasta com a data da última escrita, para a limpeza dos órfãos (TRD §10.4). Só os de nome de chave:
    // um arquivo de outro dono na pasta nunca entra. Sem a pasta, nada; o que some entre listar e ler a data, também
    async listar() {
        const nomes = await readdir(pasta()).catch((erro: NodeJS.ErrnoException) => {
            if (erro.code === "ENOENT") return [];
            throw erro;
        });
        const arquivos = await Promise.all(
            nomes
                .filter((nome) => CHAVE.test(nome))
                .map(async (chave) => {
                    const dados = await stat(caminho(chave)).catch(() => null);
                    return dados && { chave, modificadoEm: dados.mtime };
                }),
        );
        return arquivos.filter((arquivo) => arquivo !== null);
    },

    // Sem erro se o arquivo já não existir: apagar duas vezes dá no mesmo
    async apagar(chave: string) {
        await rm(caminho(chave), { force: true });
    },
};
