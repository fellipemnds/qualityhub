import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { auditoriaRepository } from "../../compartilhado/auditoria/auditoria.repository.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { abrirDuasConexoes, chamar, pausarNoMeio, perfisDeFora } from "../../testes/cenarios.js";
import { loginComo } from "../../testes/fabricas.js";
import { usuarioRepository } from "../usuario/usuario.repository.js";

type Quem = Awaited<ReturnType<typeof loginComo>>;

const be16 = (n: number) => [(n >>> 8) & 255, n & 255];
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
// Uma foto mínima que a detecção e as dimensões aceitam: o começo do JPEG e o quadro (SOF0) com altura e largura
const jpeg = (lado = 512, marca = 1) =>
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, ...be16(11), 8, ...be16(lado), ...be16(lado), 1, marca, 0xff, 0xd9]);
const png = (lado: number) =>
    Buffer.concat([
        Buffer.from([0x89]),
        Buffer.from("PNG\r\n\x1a\n", "latin1"),
        Buffer.from([...be32(13)]),
        Buffer.from("IHDR"),
        Buffer.from([...be32(lado), ...be32(lado), 8, 6, 0, 0, 0]),
    ]);

const pastaOriginal = process.env.ANEXO_PASTA;
beforeEach(async () => {
    // Uma pasta só deste teste, para contar os arquivos
    process.env.ANEXO_PASTA = await mkdtemp(path.join(tmpdir(), "qh-foto-"));
});
afterEach(async () => {
    await rm(process.env.ANEXO_PASTA as string, { recursive: true, force: true });
    process.env.ANEXO_PASTA = pastaOriginal;
    vi.restoreAllMocks();
});

const arquivos = async () => (await readdir(process.env.ANEXO_PASTA as string).catch(() => [])).sort();
const noDisco = (chave: string) => readFile(path.join(process.env.ANEXO_PASTA as string, chave));
const fotoDe = async (id: string) => (await prisma.usuario.findUniqueOrThrow({ where: { id } })).foto;

function trocar(quem: Quem, conteudo: Buffer | object, tipo = "application/octet-stream") {
    return app.inject({
        method: "PUT",
        url: "/api/auth/eu/foto",
        headers: { ...quem.autenticacao, "content-type": tipo },
        payload: conteudo,
    });
}

describe("PUT /auth/eu/foto", () => {
    it("troca a foto: o arquivo no disco é o enviado, a resposta traz a chave e a auditoria não", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await trocar(editor, jpeg());

        // Confere
        expect(resposta.statusCode, resposta.body).toBe(200);
        const chave = await fotoDe(editor.usuario.id);
        expect(resposta.json()).toMatchObject({ foto: chave });
        expect(await noDisco(chave as string)).toEqual(jpeg());
        const auditoria = await prisma.auditoria.findFirstOrThrow({ where: { acao: "TROCAR_FOTO" } });
        expect(auditoria.depois).toEqual({ tipoMime: "image/jpeg", tamanhoBytes: jpeg().length });
        expect(JSON.stringify(auditoria)).not.toContain(chave);
    });

    it.each([
        ["HTML", Buffer.from("<html><script>alert(1)</script></html>")],
        ["SVG", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
        ["PDF", Buffer.from("%PDF-1.7\nnão é foto")],
        ["JPEG sem o quadro (o tamanho não se lê)", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0])],
    ])(
        "o arquivo que mente (%s) responde 400, nada vai para o disco e a foto anterior fica",
        async (_nome, conteudo) => {
            // Prepara: já com uma foto
            const editor = await loginComo("editor");
            await trocar(editor, jpeg());
            const antes = await fotoDe(editor.usuario.id);

            // Chama
            const resposta = await trocar(editor, conteudo);

            // Confere
            expect(resposta.statusCode).toBe(400);
            expect(await arquivos()).toEqual([antes]);
            expect(await fotoDe(editor.usuario.id)).toBe(antes);
        },
    );

    it("acima de 1024 px responde 400 e diz o limite (a imagem-bomba)", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await trocar(editor, png(2000));

        // Confere
        expect(resposta.statusCode).toBe(400);
        expect(resposta.json().mensagem).toContain("1024");
        expect(await arquivos()).toEqual([]);
    });

    it("acima de 1 MB responde 413, antes de chegar à rota", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama e confere
        const resposta = await trocar(editor, Buffer.concat([jpeg(), Buffer.alloc(1024 * 1024)]));
        expect(resposta.statusCode).toBe(413);
    });

    it("o corpo JSON responde 400; o tipo image/jpeg, 415", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama e confere
        expect((await trocar(editor, { foto: "x" }, "application/json")).statusCode).toBe(400);
        expect((await trocar(editor, jpeg(), "image/jpeg")).statusCode).toBe(415);
    });

    it("trocar apaga o arquivo antigo: o disco guarda uma foto por pessoa", async () => {
        // Prepara
        const editor = await loginComo("editor");
        await trocar(editor, jpeg(512, 1));

        // Chama
        await trocar(editor, jpeg(512, 2));

        // Confere
        const chave = await fotoDe(editor.usuario.id);
        expect(await arquivos()).toEqual([chave]);
        expect(await noDisco(chave as string)).toEqual(jpeg(512, 2));
    });

    it("o banco falha depois de salvar: o arquivo novo não fica no disco, e a foto anterior fica", async () => {
        // Prepara
        const editor = await loginComo("editor");
        await trocar(editor, jpeg());
        const antes = await fotoDe(editor.usuario.id);
        vi.spyOn(auditoriaRepository, "registrar").mockRejectedValueOnce(new Error("o banco caiu"));

        // Chama
        const resposta = await trocar(editor, jpeg(512, 2));

        // Confere
        expect(resposta.statusCode).toBe(500);
        expect(await arquivos()).toEqual([antes]);
        expect(await fotoDe(editor.usuario.id)).toBe(antes);
    });

    // As corridas (plano C-6 §2.5): a trava da pessoa vem antes de ler a chave antiga. Sem ela, as duas leriam a mesma
    // chave antiga, e o arquivo de uma delas ficaria sem dono
    it("duas trocas ao mesmo tempo: um arquivo só no disco, o da chave gravada", async () => {
        // Prepara
        const editor = await loginComo("editor");
        await trocar(editor, jpeg(512, 1));
        await abrirDuasConexoes();
        const pausa = pausarNoMeio(
            usuarioRepository,
            "gravarFoto",
            async () => (await trocar(editor, jpeg(512, 3))).statusCode,
        );

        // Chama
        expect((await trocar(editor, jpeg(512, 2))).statusCode).toBe(200);

        // Confere: a segunda esperou e foi a última
        expect(await pausa.outra()).toBe(200);
        const chave = await fotoDe(editor.usuario.id);
        expect(await arquivos()).toEqual([chave]);
        expect(await noDisco(chave as string)).toEqual(jpeg(512, 3));
    });

    it("a troca da pessoa e a remoção do ADMIN ao mesmo tempo: nenhum arquivo sem dono", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const { admin } = await perfisDeFora();
        await trocar(editor, jpeg(512, 1));
        await abrirDuasConexoes();
        const pausa = pausarNoMeio(usuarioRepository, "gravarFoto", async () => {
            const resposta = await app.inject({
                method: "DELETE",
                url: `/api/usuarios/${editor.usuario.id}/foto`,
                headers: admin.autenticacao,
            });
            return resposta.statusCode;
        });

        // Chama
        expect((await trocar(editor, jpeg(512, 2))).statusCode).toBe(200);

        // Confere: o ADMIN esperou e tirou a foto nova; nada sobrou no disco
        expect(await pausa.outra()).toBe(200);
        expect(await fotoDe(editor.usuario.id)).toBeNull();
        expect(await arquivos()).toEqual([]);
    });
});

describe("DELETE /auth/eu/foto", () => {
    it("a pessoa tira a própria foto; sem foto, 200 sem auditoria", async () => {
        // Prepara
        const editor = await loginComo("editor");
        await trocar(editor, jpeg());

        // Chama
        const eu = await chamar(editor, "DELETE", "/api/auth/eu/foto", 200);
        await chamar(editor, "DELETE", "/api/auth/eu/foto", 200);

        // Confere
        expect(eu).toMatchObject({ foto: null });
        expect(await arquivos()).toEqual([]);
        expect(await prisma.auditoria.findMany({ where: { acao: "REMOVER_FOTO" } })).toMatchObject([
            { usuarioId: editor.usuario.id },
        ]);
    });
});

describe("DELETE /usuarios/:id/foto", () => {
    it("o ADMIN tira a foto de alguém, e a auditoria registra o ADMIN", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const { admin } = await perfisDeFora();
        await trocar(editor, jpeg());

        // Chama
        const usuario = await chamar(admin, "DELETE", `/api/usuarios/${editor.usuario.id}/foto`, 200);

        // Confere
        expect(usuario).toMatchObject({ id: editor.usuario.id, foto: null });
        expect(await arquivos()).toEqual([]);
        expect(await prisma.auditoria.findMany({ where: { acao: "REMOVER_FOTO" } })).toMatchObject([
            { entidadeId: editor.usuario.id, usuarioId: admin.usuario.id },
        ]);
    });

    it("quem não é ADMIN, 403 (com id que existe ou não); pessoa que não existe, 404", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const gerente = await loginComo("gerente");
        const { admin } = await perfisDeFora();
        const inexistente = "00000000-0000-0000-0000-000000000000";

        // Chama e confere
        await chamar(gerente, "DELETE", `/api/usuarios/${editor.usuario.id}/foto`, 403);
        await chamar(gerente, "DELETE", `/api/usuarios/${inexistente}/foto`, 403);
        await chamar(admin, "DELETE", `/api/usuarios/${inexistente}/foto`, 404);
    });
});

describe("GET /usuarios/:id/foto", () => {
    it("qualquer papel vê a foto, com o tipo dos bytes, nosniff e sem cache", async () => {
        // Prepara: o editor põe um PNG; o visualizador e o admin (sem papel de negócio) olham
        const editor = await loginComo("editor");
        const { admin, visualizador } = await perfisDeFora();
        await trocar(editor, png(64));

        for (const quem of [visualizador, admin]) {
            // Chama
            const resposta = await app.inject({
                method: "GET",
                url: `/api/usuarios/${editor.usuario.id}/foto?v=qualquer`,
                headers: quem.autenticacao,
            });

            // Confere
            expect(resposta.statusCode).toBe(200);
            expect(resposta.headers["content-type"]).toBe("image/png");
            expect(resposta.headers["x-content-type-options"]).toBe("nosniff");
            expect(resposta.headers["cache-control"]).toBe("private, no-store");
            expect(resposta.rawPayload).toEqual(png(64));
        }
    });

    it("sem foto, ou pessoa que não existe: 404; o arquivo que sumiu do disco: 404 com aviso no log", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const gerente = await loginComo("gerente");
        await trocar(gerente, jpeg());
        await rm(path.join(process.env.ANEXO_PASTA as string, (await fotoDe(gerente.usuario.id)) as string));
        const aviso = vi.spyOn(app.log, "warn");

        // Chama e confere
        await chamar(editor, "GET", `/api/usuarios/${editor.usuario.id}/foto`, 404);
        await chamar(editor, "GET", "/api/usuarios/00000000-0000-0000-0000-000000000000/foto", 404);
        await chamar(editor, "GET", `/api/usuarios/${gerente.usuario.id}/foto`, 404);
        expect(aviso).toHaveBeenCalled();
    });

    it("um arquivo que deixou de ser imagem no disco não sai com tipo nenhum: 404", async () => {
        // Prepara: alguém trocou o conteúdo do arquivo por fora
        const editor = await loginComo("editor");
        await trocar(editor, jpeg());
        const { writeFile } = await import("node:fs/promises");
        await writeFile(
            path.join(process.env.ANEXO_PASTA as string, (await fotoDe(editor.usuario.id)) as string),
            "<html>",
        );

        // Chama e confere
        await chamar(editor, "GET", `/api/usuarios/${editor.usuario.id}/foto`, 404);
    });

    it("sem sessão, 401", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama e confere
        const resposta = await app.inject({ method: "GET", url: `/api/usuarios/${editor.usuario.id}/foto` });
        expect(resposta.statusCode).toBe(401);
    });
});

describe("POST /usuarios/:id/inativar (a foto)", () => {
    it("inativar tira a foto e apaga o arquivo (pergunta 4)", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const { admin } = await perfisDeFora();
        await trocar(editor, jpeg());

        // Chama
        await chamar(admin, "POST", `/api/usuarios/${editor.usuario.id}/inativar`, 200);

        // Confere
        expect(await fotoDe(editor.usuario.id)).toBeNull();
        expect(await arquivos()).toEqual([]);
    });
});
