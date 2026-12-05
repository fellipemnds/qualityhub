import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { chamar, ncAbertaSemAprovador, ncPublicada, perfisDeFora } from "../../testes/cenarios.js";
import { loginComo } from "../../testes/fabricas.js";
import { levarClassificacaoAte } from "../../testes/levar-ate/classificacao.js";
import { levarContencaoAte } from "../../testes/levar-ate/contencao.js";
import { levarNCAte } from "../../testes/levar-ate/nc.js";
import { anexoRepository } from "./anexo.repository.js";

type Quem = Awaited<ReturnType<typeof loginComo>>;

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PDF = Buffer.from("%PDF-1.7\nconteúdo de teste");

// O arquivo cru, como o front manda (decisão de 2026-12-04): o corpo é o arquivo, o nome vai na URL
function enviar(
    quem: Quem,
    registroId: string,
    conteudo: Buffer,
    nome = "foto.jpg",
    tipo = "application/octet-stream",
) {
    return app.inject({
        method: "POST",
        url: `/api/registros/${registroId}/anexos?nome=${encodeURIComponent(nome)}`,
        headers: { ...quem.autenticacao, "content-type": tipo },
        payload: conteudo,
    });
}

const noDisco = (chave: string) => readFile(path.join(process.env.ANEXO_PASTA as string, chave));
const arquivosNoDisco = async () => (await readdir(process.env.ANEXO_PASTA as string).catch(() => [])).length;
const chaveDe = async (id: string) => (await prisma.anexo.findUniqueOrThrow({ where: { id } })).chave;

describe("POST /registros/:id/anexos", () => {
    it("quem colabora anexa uma foto: o tipo vem dos bytes, não do nome, e o arquivo vai para o disco", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama: o nome diz PDF, os bytes dizem JPEG
        const resposta = await enviar(editor, nc.id, JPEG, "Foto da peça.pdf");

        // Confere
        expect(resposta.statusCode, resposta.body).toBe(201);
        const anexo = resposta.json();
        expect(anexo).toMatchObject({
            registroId: nc.id,
            nomeOriginal: "Foto da peça.pdf",
            tipoMime: "image/jpeg",
            tamanhoBytes: JPEG.length,
            enviadoPor: { id: editor.usuario.id },
        });
        expect(anexo).not.toHaveProperty("chave");
        expect(await noDisco(await chaveDe(anexo.id))).toEqual(JPEG);
        const auditoria = await prisma.auditoria.findFirst({ where: { entidadeId: nc.id, acao: "ADICIONAR_ANEXO" } });
        expect(auditoria).not.toBeNull();
    });

    it("arquivo que não é foto nem PDF responde 400 e não grava nada (TRD §8.2)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const antes = await arquivosNoDisco();

        // Chama: um HTML com nome de foto
        const resposta = await enviar(editor, nc.id, Buffer.from("<html><script>alert(1)</script>"), "foto.jpg");

        // Confere
        expect(resposta.statusCode).toBe(400);
        expect(await prisma.anexo.count()).toBe(0);
        expect(await arquivosNoDisco()).toBe(antes);
    });

    it("acima de 10 MB responde 413, antes de chegar à rota", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const grande = Buffer.concat([JPEG, Buffer.alloc(10 * 1024 * 1024)]);

        // Chama
        const resposta = await enviar(editor, nc.id, grande);

        // Confere
        expect(resposta.statusCode).toBe(413);
        expect(await prisma.anexo.count()).toBe(0);
    });

    it("corpo JSON responde 415: só esta rota aceita o arquivo cru", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama e confere
        expect((await enviar(editor, nc.id, Buffer.from("{}"), "a.jpg", "application/json")).statusCode).toBe(400);
        expect((await enviar(editor, nc.id, JPEG, "a.jpg", "image/jpeg")).statusCode).toBe(415);
    });

    it("sem nome na URL responde 400", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama e confere
        expect((await enviar(editor, nc.id, JPEG, "   ")).statusCode).toBe(400);
    });

    it("quem não colabora no item, ou só vê, recebe 403", async () => {
        // Prepara: o QA tem os papéis, mas não está no item
        const { qa, nc } = await ncPublicada();
        const { visualizador } = await perfisDeFora();

        // Chama e confere
        expect((await enviar(qa, nc.id, JPEG)).statusCode).toBe(403);
        expect((await enviar(visualizador, nc.id, JPEG)).statusCode).toBe(403);
        expect(await prisma.anexo.count()).toBe(0);
    });

    it("a Classificação aceita anexo de quem classifica (CLASSIFICAR), como a edição dela", async () => {
        // Prepara
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");

        // Chama e confere
        expect((await enviar(aprovador, classificacao.id, PDF, "laudo.pdf")).statusCode).toBe(201);
    });

    it("item em aprovação responde 409: só o editável ganha anexo", async () => {
        // Prepara (a Classificação não tem mais portão, Q22: a Contenção tem)
        const { editor, contencao } = await levarContencaoAte("EM_APROVACAO");

        // Chama e confere
        expect((await enviar(editor, contencao.id, JPEG)).statusCode).toBe(409);
    });

    it("item que não existe responde 404", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama e confere
        expect((await enviar(editor, ID_INEXISTENTE, JPEG)).statusCode).toBe(404);
    });

    it("se o banco recusar, o arquivo gravado é apagado: nada fica órfão no disco (TRD §8.2)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const antes = await arquivosNoDisco();
        vi.spyOn(anexoRepository, "criar").mockRejectedValueOnce(new Error("o banco caiu"));

        // Chama
        const resposta = await enviar(editor, nc.id, JPEG);

        // Confere
        expect(resposta.statusCode).toBe(500);
        expect(await arquivosNoDisco()).toBe(antes);
    });
});

describe("GET /registros/:id/anexos", () => {
    it("quem vê o item vê os anexos, com quem enviou, na ordem do envio", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        await enviar(editor, nc.id, JPEG, "primeira.jpg");
        await enviar(editor, nc.id, PDF, "segundo.pdf");
        const { visualizador } = await perfisDeFora();

        // Chama
        const pagina = await chamar(visualizador, "GET", `/api/registros/${nc.id}/anexos`, 200);

        // Confere
        expect(pagina.itensDaPagina.map((a: { nomeOriginal: string }) => a.nomeOriginal)).toEqual([
            "primeira.jpg",
            "segundo.pdf",
        ]);
        expect(pagina.itensDaPagina[0].enviadoPor.nome).toBe(editor.usuario.nome);
        expect(pagina.proximoCursor).toBeNull();
    });

    it("sem papel de leitura responde 403; item que não existe, 404", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/registros/${nc.id}/anexos`, 403);
        await chamar(editor, "GET", `/api/registros/${ID_INEXISTENTE}/anexos`, 404);
    });
});

describe("GET /nc/:id/anexos", () => {
    it("traz os anexos da NC e dos filhos, filtrando pelo nome; os de outra NC não vêm (o # do comentário, D-7)", async () => {
        // Prepara: um anexo na NC, um na contenção e um numa NC de fora
        const { editor, nc, contencao } = await levarContencaoAte("ABERTO");
        await enviar(editor, nc.id, JPEG, "foto-da-linha.jpg");
        await enviar(editor, contencao.id, PDF, "Laudo-tecnico.pdf");
        const outra = await ncAbertaSemAprovador(editor, "Outra NC");
        await enviar(editor, outra.id, PDF, "laudo-de-fora.pdf");
        const { visualizador } = await perfisDeFora();

        // Chama
        const todos = await chamar(visualizador, "GET", `/api/nc/${nc.id}/anexos`, 200);
        const laudos = await chamar(visualizador, "GET", `/api/nc/${nc.id}/anexos?busca=LAUDO`, 200);

        // Confere
        const nomes = (pagina: { itensDaPagina: { nomeOriginal: string }[] }) =>
            pagina.itensDaPagina.map((a) => a.nomeOriginal);
        expect(nomes(todos)).toEqual(["foto-da-linha.jpg", "Laudo-tecnico.pdf"]);
        expect(nomes(laudos)).toEqual(["Laudo-tecnico.pdf"]);
    });

    it("quem não vê NC recebe 403", async () => {
        // Prepara
        const { nc } = await ncPublicada();
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/nc/${nc.id}/anexos`, 403);
    });
});

describe("GET /anexos/:id", () => {
    it("a foto volta com o tipo dela, para aparecer na página (inline), com o nome acentuado codificado", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const anexo = (await enviar(editor, nc.id, JPEG, 'Peça "torta".jpg')).json();

        // Chama
        const resposta = await app.inject({
            method: "GET",
            url: `/api/anexos/${anexo.id}`,
            headers: editor.autenticacao,
        });

        // Confere
        expect(resposta.statusCode).toBe(200);
        expect(resposta.headers["content-type"]).toBe("image/jpeg");
        expect(resposta.headers["content-disposition"]).toBe(
            `inline; filename="Peca _torta_.jpg"; filename*=UTF-8''${encodeURIComponent('Peça "torta".jpg')}`,
        );
        expect(resposta.headers["x-content-type-options"]).toBe("nosniff");
        expect(resposta.rawPayload).toEqual(JPEG);
    });

    it("o PDF sempre baixa (attachment): aberto na página, rodaria no endereço do sistema (TRD §8.3)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const anexo = (await enviar(editor, nc.id, PDF, "laudo.pdf")).json();

        // Chama
        const resposta = await app.inject({
            method: "GET",
            url: `/api/anexos/${anexo.id}`,
            headers: editor.autenticacao,
        });

        // Confere
        expect(resposta.headers["content-type"]).toBe("application/pdf");
        expect(resposta.headers["content-disposition"]).toMatch(/^attachment;/);
        expect(resposta.rawPayload).toEqual(PDF);
    });

    it("sem papel de leitura responde 403; anexo que não existe, 404", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const anexo = (await enviar(editor, nc.id, JPEG)).json();
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/anexos/${anexo.id}`, 403);
        await chamar(editor, "GET", `/api/anexos/${ID_INEXISTENTE}`, 404);
    });
});

describe("DELETE /anexos/:id", () => {
    it("quem colabora remove: some do banco e do disco, e a remoção fica na auditoria", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const anexo = (await enviar(editor, nc.id, JPEG)).json();
        const chave = await chaveDe(anexo.id);

        // Chama
        await chamar(editor, "DELETE", `/api/anexos/${anexo.id}`, 204);

        // Confere
        expect(await prisma.anexo.count()).toBe(0);
        await expect(noDisco(chave)).rejects.toThrow();
        const auditoria = await prisma.auditoria.findFirst({ where: { entidadeId: nc.id, acao: "REMOVER_ANEXO" } });
        expect(auditoria).not.toBeNull();
    });

    it("quem não colabora recebe 403, e o anexo fica", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();
        const anexo = (await enviar(editor, nc.id, JPEG)).json();

        // Chama e confere
        await chamar(qa, "DELETE", `/api/anexos/${anexo.id}`, 403);
        expect(await prisma.anexo.count()).toBe(1);
    });

    it("item fechado nunca perde anexo: 409 (RN-45)", async () => {
        // Prepara: o anexo entra com a classificação aberta, e ela fecha depois
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");
        const anexo = (await enviar(aprovador, classificacao.id, JPEG)).json();
        await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/concluir`, 200);

        // Chama e confere
        await chamar(aprovador, "DELETE", `/api/anexos/${anexo.id}`, 409);
        expect(await prisma.anexo.count()).toBe(1);
    });
});

describe("Excluir rascunho com anexos", () => {
    it("o rascunho excluído leva os anexos: as linhas e os arquivos (M3)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("RASCUNHO");
        const anexo = (await enviar(editor, nc.id, JPEG)).json();
        const chave = await chaveDe(anexo.id);

        // Chama
        await chamar(editor, "DELETE", `/api/nc/${nc.id}`, 204);

        // Confere
        expect(await prisma.anexo.count()).toBe(0);
        await expect(noDisco(chave)).rejects.toThrow();
    });
});
