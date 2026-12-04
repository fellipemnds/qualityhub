import { describe, expect, it } from "vitest";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { ncPublicada } from "../../../testes/cenarios.js";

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
