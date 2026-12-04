import { describe, expect, it } from "vitest";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import {
    chamar,
    ncAbertaSemAprovador,
    ncPublicada,
    pausarNoMeio,
    perfisDeFora,
    statusDe,
} from "../../../testes/cenarios.js";
import { comentarioRepository } from "./comentario.repository.js";

// O conteúdo mínimo que o editor produz (spec D-1): um parágrafo com um texto
const doc = (texto: string) => ({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: texto }] }],
});

// As regras que o banco garante sozinho (a migration da 4.2), testadas por fora dos services: um caminho de código novo
// que as esqueça recebe o erro do banco, não grava
describe("As tabelas do feed (migration)", () => {
    const comentarNoBanco = (naoConformidadeId: string, autorId: string, respostaAId?: string) =>
        prisma.comentario.create({ data: { naoConformidadeId, autorId, conteudo: doc("Oi"), respostaAId } });

    it("o banco recusa excluir um comentário com resposta (RN-33: RESTRICT, nunca SET NULL)", async () => {
        // Prepara: um comentário raiz com uma resposta
        const { editor, nc } = await ncPublicada();
        const raiz = await comentarNoBanco(nc.id, editor.usuario.id);
        await comentarNoBanco(nc.id, editor.usuario.id, raiz.id);

        // Chama e confere: a exclusão falha pela chave estrangeira, e a resposta continua presa ao raiz
        await expect(prisma.comentario.delete({ where: { id: raiz.id } })).rejects.toMatchObject({ code: "P2003" });
        expect(await prisma.comentario.count({ where: { respostaAId: raiz.id } })).toBe(1);
    });

    it("excluir o comentário leva as menções dele", async () => {
        // Prepara: um comentário que menciona uma pessoa, um item e um anexo
        const { editor, aprovador, nc } = await ncPublicada();
        const comentario = await comentarNoBanco(nc.id, editor.usuario.id);
        const anexo = await prisma.anexo.create({
            data: {
                registroId: nc.id,
                nomeOriginal: "foto.png",
                tipoMime: "image/png",
                tamanhoBytes: 1,
                chave: "chave-a2",
                enviadoPorId: editor.usuario.id,
            },
        });
        await prisma.mencaoUsuario.create({ data: { comentarioId: comentario.id, usuarioId: aprovador.usuario.id } });
        await prisma.mencaoRegistro.create({ data: { comentarioId: comentario.id, registroId: nc.id } });
        await prisma.mencaoAnexo.create({ data: { comentarioId: comentario.id, anexoId: anexo.id } });

        // Chama
        await prisma.comentario.delete({ where: { id: comentario.id } });

        // Confere: nenhuma menção sobrou; a pessoa, o item e o anexo continuam
        expect(await prisma.mencaoUsuario.count()).toBe(0);
        expect(await prisma.mencaoRegistro.count()).toBe(0);
        expect(await prisma.mencaoAnexo.count()).toBe(0);
        expect(await prisma.anexo.count({ where: { id: anexo.id } })).toBe(1);
    });

    it("excluir o anexo leva a menção a ele, e o comentário fica (spec D-7: 'anexo removido')", async () => {
        // Prepara: um comentário que menciona um anexo
        const { editor, nc } = await ncPublicada();
        const comentario = await comentarNoBanco(nc.id, editor.usuario.id);
        const anexo = await prisma.anexo.create({
            data: {
                registroId: nc.id,
                nomeOriginal: "foto.png",
                tipoMime: "image/png",
                tamanhoBytes: 1,
                chave: "chave-a3",
                enviadoPorId: editor.usuario.id,
            },
        });
        await prisma.mencaoAnexo.create({ data: { comentarioId: comentario.id, anexoId: anexo.id } });

        // Chama
        await prisma.anexo.delete({ where: { id: anexo.id } });

        // Confere
        expect(await prisma.mencaoAnexo.count()).toBe(0);
        expect(await prisma.comentario.count({ where: { id: comentario.id } })).toBe(1);
    });
});

describe("POST /nc/:id/comentarios", () => {
    it("o editor comenta numa NC aberta: 201 com o autor, sem resposta e sem editadoEm", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama
        const comentario = await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo: doc("Oi") });

        // Confere
        expect(comentario).toMatchObject({
            naoConformidadeId: nc.id,
            autor: { id: editor.usuario.id },
            conteudo: doc("Oi"),
            respostaAId: null,
            editadoEm: null,
        });
        expect(await prisma.comentario.count()).toBe(1);
    });

    it("quem não tem papel de escrita não comenta: visualizador, admin e sem papel → 403 (spec D-5)", async () => {
        // Prepara
        const { nc } = await ncPublicada();
        const { admin, visualizador, semPapel } = await perfisDeFora();

        // Chama e confere
        for (const quem of [visualizador, admin, semPapel]) {
            expect(await statusDe(quem, "POST", `/api/nc/${nc.id}/comentarios`, { conteudo: doc("Oi") })).toBe(403);
        }
        expect(await prisma.comentario.count()).toBe(0);
    });

    it("a NC em rascunho não recebe comentário: 409 (spec D-4)", async () => {
        // Prepara: uma NC criada e não publicada
        const { editor } = await ncPublicada();
        const rascunho = await chamar(editor, "POST", "/api/nc", 201, { titulo: "Rascunho sem publicar" });

        // Chama e confere
        await chamar(editor, "POST", `/api/nc/${rascunho.id}/comentarios`, 409, { conteudo: doc("Oi") });
    });

    it("o id de uma contenção na rota da NC responde 404 (B23)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Segregar o lote suspeito na linha 2.",
        });

        // Chama e confere
        await chamar(editor, "POST", `/api/nc/${contencao.id}/comentarios`, 404, { conteudo: doc("Oi") });
    });

    it("a resposta de uma resposta é gravada no comentário raiz: um nível só (RN-34)", async () => {
        // Prepara: um raiz e uma resposta a ele
        const { editor, aprovador, nc } = await ncPublicada();
        const url = `/api/nc/${nc.id}/comentarios`;
        const raiz = await chamar(editor, "POST", url, 201, { conteudo: doc("Raiz") });
        const resposta = await chamar(aprovador, "POST", url, 201, { conteudo: doc("Resposta"), respostaAId: raiz.id });

        // Chama: responde à resposta
        const daResposta = await chamar(editor, "POST", url, 201, {
            conteudo: doc("Tréplica"),
            respostaAId: resposta.id,
        });

        // Confere
        expect(resposta.respostaAId).toBe(raiz.id);
        expect(daResposta.respostaAId).toBe(raiz.id);
    });

    it("responder a um comentário de outra NC (ou que não existe) responde 404", async () => {
        // Prepara: um comentário em outra NC
        const { editor, nc } = await ncPublicada();
        const outra = await ncAbertaSemAprovador(editor, "Outra NC");
        const deFora = await chamar(editor, "POST", `/api/nc/${outra.id}/comentarios`, 201, { conteudo: doc("Lá") });

        // Chama e confere
        const url = `/api/nc/${nc.id}/comentarios`;
        await chamar(editor, "POST", url, 404, { conteudo: doc("Aqui"), respostaAId: deFora.id });
        await chamar(editor, "POST", url, 404, {
            conteudo: doc("Aqui"),
            respostaAId: "019ae000-0000-7000-8000-000000000000",
        });
        expect(await prisma.comentario.count({ where: { naoConformidadeId: nc.id } })).toBe(0);
    });

    it("o conteúdo acima do teto responde 400 e não grava (spec D-3)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama e confere
        const grande = doc("a".repeat(5001));
        await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 400, { conteudo: grande });
        expect(await prisma.comentario.count()).toBe(0);
    });

    it("a resposta a um raiz excluído no meio responde 404, não 500 (corrida, RN-33)", async () => {
        // Prepara: um raiz sem resposta
        const { editor, nc } = await ncPublicada();
        const url = `/api/nc/${nc.id}/comentarios`;
        const raiz = await chamar(editor, "POST", url, 201, { conteudo: doc("Raiz") });

        // Chama: a resposta já conferiu o raiz; o raiz some antes de ela gravar
        const pausa = pausarNoMeio(comentarioRepository, "criar", async () => {
            await prisma.comentario.delete({ where: { id: raiz.id } });
            return 204;
        });
        await chamar(editor, "POST", url, 404, { conteudo: doc("Resposta"), respostaAId: raiz.id });

        // Confere
        expect(await pausa.outra()).toBe(204);
        expect(await prisma.comentario.count()).toBe(0);
    });
});
