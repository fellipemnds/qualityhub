import { randomUUID } from "node:crypto";
import { access, mkdtemp, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { ncPublicada } from "../../testes/cenarios.js";
import { agendarLimpezaDeAnexos, limparArquivosOrfaos } from "./limpeza-de-orfaos.js";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const DUAS_HORAS = 2 * 60 * 60 * 1000;

const pastaOriginal = process.env.ANEXO_PASTA;
beforeEach(async () => {
    // Uma pasta só deste teste: a dos outros testes guarda arquivos de todos eles
    process.env.ANEXO_PASTA = await mkdtemp(path.join(tmpdir(), "qh-limpeza-"));
});
afterEach(() => {
    process.env.ANEXO_PASTA = pastaOriginal;
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const existe = (chave: string) =>
    access(path.join(process.env.ANEXO_PASTA as string, chave)).then(
        () => true,
        () => false,
    );

async function arquivo(idadeMs = 0) {
    const chave = randomUUID();
    await armazenamento.salvar(chave, JPEG);
    const quando = new Date(Date.now() - idadeMs);
    await utimes(path.join(process.env.ANEXO_PASTA as string, chave), quando, quando);
    return chave;
}

// Um anexo de verdade, pela rota, com o arquivo na pasta deste teste
async function anexoEnviado() {
    const { editor, nc } = await ncPublicada();
    const resposta = await app.inject({
        method: "POST",
        url: `/api/registros/${nc.id}/anexos?nome=foto.jpg`,
        headers: { ...editor.autenticacao, "content-type": "application/octet-stream" },
        payload: JPEG,
    });
    expect(resposta.statusCode, resposta.body).toBe(201);
    return (await prisma.anexo.findUniqueOrThrow({ where: { id: resposta.json().id } })).chave;
}

describe("limparArquivosOrfaos", () => {
    it("apaga o arquivo antigo sem anexo; fica o do anexo, o novo demais e o anexo sem arquivo vai para o log", async () => {
        // Prepara
        const emUso = await anexoEnviado();
        const orfaoAntigo = await arquivo(DUAS_HORAS);
        const orfaoNovo = await arquivo();
        // Um anexo cujo arquivo sumiu (um backup restaurado pela metade, um volume trocado)
        const semArquivo = randomUUID();
        const { registroId, enviadoPorId } = await prisma.anexo.findUniqueOrThrow({ where: { chave: emUso } });
        await prisma.anexo.create({
            data: {
                registroId,
                enviadoPorId,
                chave: semArquivo,
                nomeOriginal: "sumiu.jpg",
                tipoMime: "image/jpeg",
                tamanhoBytes: 1,
            },
        });
        const aviso = vi.spyOn(app.log, "warn");

        // Chama
        const resultado = await limparArquivosOrfaos(app.log);

        // Confere
        expect(resultado).toEqual({ apagados: [orfaoAntigo], semArquivo: [semArquivo] });
        expect(await existe(orfaoAntigo)).toBe(false);
        expect(await existe(emUso)).toBe(true);
        expect(await existe(orfaoNovo)).toBe(true);
        expect(aviso).toHaveBeenCalledWith({ chaves: [semArquivo] }, expect.stringContaining("sem arquivo"));
    });

    it("com o banco sem nenhum anexo, não apaga nada: o mais provável é o banco errado", async () => {
        // Prepara
        const antigo = await arquivo(DUAS_HORAS);
        const erro = vi.spyOn(app.log, "error");

        // Chama
        const resultado = await limparArquivosOrfaos(app.log);

        // Confere
        expect(resultado).toEqual({ apagados: [], semArquivo: [] });
        expect(await existe(antigo)).toBe(true);
        expect(erro).toHaveBeenCalledWith({ arquivos: 1 }, expect.stringContaining("suspensa"));
    });
});

describe("limparArquivosOrfaos e as fotos (C-6)", () => {
    it("a foto de uma pessoa está em uso: o arquivo antigo dela fica", async () => {
        // Prepara: só a foto no banco, sem nenhum anexo
        const foto = await arquivo(DUAS_HORAS);
        const orfao = await arquivo(DUAS_HORAS);
        await prisma.usuario.update({ where: { id: (await ncPublicada()).editor.usuario.id }, data: { foto } });

        // Chama
        const resultado = await limparArquivosOrfaos(app.log);

        // Confere
        expect(resultado.apagados).toEqual([orfao]);
        expect(await existe(foto)).toBe(true);
    });
});

describe("agendarLimpezaDeAnexos", () => {
    it("roda depois da espera e de novo a cada intervalo; parar o servidor desliga o relógio", async () => {
        // Prepara: um servidor só para o relógio, com o tempo controlado pelo teste
        await anexoEnviado();
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const servidor = Fastify();
        agendarLimpezaDeAnexos(servidor, 1000, 5000);
        await servidor.ready();
        const primeiro = await arquivo(DUAS_HORAS);

        // Chama e confere: antes da espera, nada; depois, o órfão sai
        await vi.advanceTimersByTimeAsync(999);
        expect(await existe(primeiro)).toBe(true);
        await vi.advanceTimersByTimeAsync(1);
        await vi.waitFor(async () => expect(await existe(primeiro)).toBe(false));

        // Chama e confere: o próximo órfão sai no intervalo seguinte
        const segundo = await arquivo(DUAS_HORAS);
        await vi.advanceTimersByTimeAsync(5000);
        await vi.waitFor(async () => expect(await existe(segundo)).toBe(false));

        // Chama e confere: parado o servidor, o relógio não roda mais
        await servidor.close();
        const terceiro = await arquivo(DUAS_HORAS);
        await vi.advanceTimersByTimeAsync(10_000);
        expect(await existe(terceiro)).toBe(true);
    });

    it("um erro na limpeza vai para o log e não derruba o servidor", async () => {
        // Prepara: a "pasta" é um arquivo, e a listagem falha
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        process.env.ANEXO_PASTA = path.join(process.env.ANEXO_PASTA as string, await arquivo());
        const servidor = Fastify();
        const erro = vi.spyOn(servidor.log, "error");
        agendarLimpezaDeAnexos(servidor, 1000, 5000);
        await servidor.ready();

        // Chama
        await vi.advanceTimersByTimeAsync(1000);

        // Confere
        await vi.waitFor(() => expect(erro).toHaveBeenCalledWith(expect.any(Error), "A limpeza de anexos falhou"));
        await servidor.close();
    });
});
