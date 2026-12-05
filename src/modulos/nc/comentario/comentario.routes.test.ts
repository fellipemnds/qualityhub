import { describe, expect, it } from "vitest";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import {
    abrirDuasConexoes,
    chamar,
    fecharNC,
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

    it("a metade de um emoji (surrogate solto) responde 400, não 500: o jsonb a recusaria", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama e confere
        await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 400, { conteudo: doc("a\ud800") });
        expect(await prisma.comentario.count()).toBe(0);
    });

    it("o nó proibido e o link javascript: respondem 400 e não gravam; o texto formatado grava (D-2, 4.4)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const comMarca = (marks: object[]) => ({
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: "Veja o laudo", marks }] }],
        });

        // Chama e confere
        const url = `/api/nc/${nc.id}/comentarios`;
        const imagem = { type: "doc", content: [{ type: "image", attrs: { src: "https://x.com/a.png" } }] };
        await chamar(editor, "POST", url, 400, { conteudo: imagem });
        await chamar(editor, "POST", url, 400, {
            conteudo: comMarca([{ type: "link", attrs: { href: "javascript:alert(1)" } }]),
        });
        expect(await prisma.comentario.count()).toBe(0);
        const formatado = comMarca([{ type: "bold" }, { type: "link", attrs: { href: "https://x.com/laudo" } }]);
        await chamar(editor, "POST", url, 201, { conteudo: formatado });
        expect((await prisma.comentario.findFirstOrThrow()).conteudo).toEqual(formatado);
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

// Um comentário do editor numa NC publicada, com os perfis do fluxo
async function comentarioDoEditor() {
    const cenario = await ncPublicada();
    const comentario = await chamar(cenario.editor, "POST", `/api/nc/${cenario.nc.id}/comentarios`, 201, {
        conteudo: doc("Antes"),
    });
    return { ...cenario, comentario, url: `/api/comentarios/${comentario.id}` };
}

describe("PATCH /comentarios/:id", () => {
    it("só o autor edita: outra pessoa, mesmo o gerente, recebe 403 (RN-31)", async () => {
        // Prepara
        const { gerente, aprovador, url } = await comentarioDoEditor();

        // Chama e confere
        for (const quem of [gerente, aprovador]) {
            expect(await statusDe(quem, "PATCH", url, { conteudo: doc("Outro") })).toBe(403);
        }
        expect((await prisma.comentario.findFirstOrThrow()).conteudo).toEqual(doc("Antes"));
    });

    it("o autor edita: 200 com o conteúdo novo e o editadoEm; o criadoEm não muda (RN-31, RN-36)", async () => {
        // Prepara
        const { editor, comentario, url } = await comentarioDoEditor();

        // Chama
        const editado = await chamar(editor, "PATCH", url, 200, { conteudo: doc("Depois") });

        // Confere
        expect(editado).toMatchObject({ id: comentario.id, conteudo: doc("Depois"), criadoEm: comentario.criadoEm });
        expect(editado.editadoEm).not.toBeNull();
    });

    it("com a NC fechada, ainda se comenta e se edita (RN-37)", async () => {
        // Prepara
        const { editor, nc } = await fecharNC();

        // Chama e confere
        const comentario = await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, {
            conteudo: doc("Fechou"),
        });
        await chamar(editor, "PATCH", `/api/comentarios/${comentario.id}`, 200, { conteudo: doc("Fechou mesmo") });
    });

    it("o autor que ficou só visualizador não edita mais: 403", async () => {
        // Prepara: o editor perde o papel de escrita depois de comentar
        const { editor, url } = await comentarioDoEditor();
        await prisma.usuarioPapel.deleteMany({ where: { usuarioId: editor.usuario.id } });
        await prisma.usuarioPapel.create({
            data: { usuarioId: editor.usuario.id, papel: "VISUALIZADOR", concedidoPorId: editor.usuario.id },
        });

        // Chama e confere
        await chamar(editor, "PATCH", url, 403, { conteudo: doc("Depois") });
    });

    it("o comentário que não existe responde 404", async () => {
        // Prepara
        const { editor, nc } = await comentarioDoEditor();

        // Chama e confere: o id da NC não é de comentário
        await chamar(editor, "PATCH", `/api/comentarios/${nc.id}`, 404, { conteudo: doc("Depois") });
    });
});

describe("DELETE /comentarios/:id", () => {
    it("o autor exclui: 204, e a auditoria da NC guarda o comentário inteiro", async () => {
        // Prepara
        const { editor, nc, comentario, url } = await comentarioDoEditor();

        // Chama
        await chamar(editor, "DELETE", url, 204);

        // Confere
        expect(await prisma.comentario.count()).toBe(0);
        const auditoria = await prisma.auditoria.findFirstOrThrow({ where: { acao: "EXCLUIR_COMENTARIO" } });
        expect(auditoria).toMatchObject({
            entidade: "NAO_CONFORMIDADE",
            entidadeId: nc.id,
            usuarioId: editor.usuario.id,
        });
        expect(auditoria.antes).toMatchObject({ id: comentario.id, conteudo: doc("Antes") });
    });

    it("o gerente exclui o comentário de outra pessoa: 204 (RN-32)", async () => {
        // Prepara
        const { gerente, url } = await comentarioDoEditor();

        // Chama e confere
        await chamar(gerente, "DELETE", url, 204);
        expect(await prisma.comentario.count()).toBe(0);
    });

    it("o aprovador que não é o autor não exclui: 403", async () => {
        // Prepara
        const { aprovador, url } = await comentarioDoEditor();

        // Chama e confere
        await chamar(aprovador, "DELETE", url, 403);
        expect(await prisma.comentario.count()).toBe(1);
    });

    it("o autor que ficou só visualizador não exclui mais: 403 (resposta 1 do plano)", async () => {
        // Prepara: o editor perde o papel de escrita depois de comentar
        const { editor, url } = await comentarioDoEditor();
        await prisma.usuarioPapel.deleteMany({ where: { usuarioId: editor.usuario.id } });
        await prisma.usuarioPapel.create({
            data: { usuarioId: editor.usuario.id, papel: "VISUALIZADOR", concedidoPorId: editor.usuario.id },
        });

        // Chama e confere
        await chamar(editor, "DELETE", url, 403);
        expect(await prisma.comentario.count()).toBe(1);
    });

    it("o comentário com resposta não é excluído: 409 (RN-33)", async () => {
        // Prepara
        const { editor, aprovador, nc, comentario, url } = await comentarioDoEditor();
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/comentarios`, 201, {
            conteudo: doc("Resposta"),
            respostaAId: comentario.id,
        });

        // Chama e confere
        await chamar(editor, "DELETE", url, 409);
        expect(await prisma.comentario.count()).toBe(2);
        expect(await prisma.auditoria.count({ where: { acao: "EXCLUIR_COMENTARIO" } })).toBe(0);
    });

    it("a resposta que chega no meio da exclusão entra, e a exclusão dá 409 (corrida, RN-33)", async () => {
        // Prepara
        const { editor, aprovador, nc, comentario, url } = await comentarioDoEditor();

        // Chama: a exclusão já conferiu o comentário; a resposta chega antes de ela apagar
        const pausa = pausarNoMeio(comentarioRepository, "excluir", () =>
            statusDe(aprovador, "POST", `/api/nc/${nc.id}/comentarios`, {
                conteudo: doc("Resposta"),
                respostaAId: comentario.id,
            }),
        );
        await chamar(editor, "DELETE", url, 409);

        // Confere
        expect(await pausa.outra()).toBe(201);
        expect(await prisma.comentario.count()).toBe(2);
    });

    it("editar e excluir ao mesmo tempo: a exclusão espera a edição, 200 e 204, sem 500", async () => {
        // Prepara
        const { editor, url } = await comentarioDoEditor();
        await abrirDuasConexoes();

        // Chama: a edição já leu o comentário; a exclusão chega antes de ela gravar
        const pausa = pausarNoMeio(comentarioRepository, "atualizar", () => statusDe(editor, "DELETE", url));
        await chamar(editor, "PATCH", url, 200, { conteudo: doc("Depois") });

        // Confere
        expect(await pausa.outra()).toBe(204);
        expect(await prisma.comentario.count()).toBe(0);
    });

    it("o comentário que não existe responde 404", async () => {
        // Prepara
        const { gerente, nc } = await comentarioDoEditor();

        // Chama e confere
        await chamar(gerente, "DELETE", `/api/comentarios/${nc.id}`, 404);
    });
});

describe("GET /nc/:id/feed", () => {
    type Linha = { tipo: "EVENTO" | "COMENTARIO"; id: string; evento?: { acao: string; registroId: string } };
    const feed = async (quem: Parameters<typeof chamar>[0], ncId: string, query = "") =>
        (await chamar(quem, "GET", `/api/nc/${ncId}/feed?limit=100${query}`, 200)).itensDaPagina as Linha[];

    it("junta os eventos e os comentários do mais novo ao mais antigo, com a resposta dentro do raiz", async () => {
        // Prepara: os eventos da publicação, um raiz com uma resposta e a exclusão de outro comentário
        const { editor, aprovador, nc, comentario } = await comentarioDoEditor();
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/comentarios`, 201, {
            conteudo: doc("Resposta"),
            respostaAId: comentario.id,
        });
        const excluido = await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo: doc("Some") });
        await chamar(editor, "DELETE", `/api/comentarios/${excluido.id}`, 204);

        // Chama
        const linhas = await feed(editor, nc.id);

        // Confere: a ordem é a do id, desc; a resposta não é linha própria; a exclusão aparece como evento
        expect(linhas.map((l) => l.id)).toEqual([...linhas.map((l) => l.id)].sort().reverse());
        const comentarios = linhas.filter((l) => l.tipo === "COMENTARIO");
        expect(comentarios).toEqual([
            expect.objectContaining({
                id: comentario.id,
                respostas: [expect.objectContaining({ respostaAId: comentario.id })],
            }),
        ]);
        expect(linhas[0]).toMatchObject({ tipo: "EVENTO", evento: { acao: "EXCLUIR_COMENTARIO", registroId: nc.id } });
        expect(linhas.some((l) => l.evento?.acao === "PUBLICAR")).toBe(true);
    });

    it("em páginas de 1, o cursor percorre eventos e comentários sem repetir nem pular", async () => {
        // Prepara: comentários e eventos intercalados
        const { editor, gerente, nc } = await comentarioDoEditor();
        await chamar(gerente, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Segregar o lote suspeito da linha.",
        });
        await chamar(gerente, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo: doc("Mais um") });
        const inteira = await feed(editor, nc.id);

        // Chama: página a página
        const percorridas: string[] = [];
        let cursor: string | null = null;
        do {
            const pagina = await chamar(
                editor,
                "GET",
                `/api/nc/${nc.id}/feed?limit=1${cursor ? `&cursor=${cursor}` : ""}`,
                200,
            );
            percorridas.push(...pagina.itensDaPagina.map((l: Linha) => l.id));
            cursor = pagina.proximoCursor;
        } while (cursor !== null);

        // Confere
        expect(inteira.length).toBeGreaterThan(5);
        expect(percorridas).toEqual(inteira.map((l) => l.id));
    });

    it("editar o comentário não o muda de lugar (RN-36)", async () => {
        // Prepara: um comentário antigo e eventos depois dele
        const { editor, gerente, nc, comentario, url } = await comentarioDoEditor();
        await chamar(gerente, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo: doc("Novo") });
        const antes = (await feed(editor, nc.id)).map((l) => l.id);

        // Chama
        await chamar(editor, "PATCH", url, 200, { conteudo: doc("Editado") });

        // Confere
        expect((await feed(editor, nc.id)).map((l) => l.id)).toEqual(antes);
        expect(antes).toContain(comentario.id);
    });

    it("com item=, só os eventos daquele item e nenhum comentário; o item de fora da NC responde 404", async () => {
        // Prepara: uma contenção e um comentário; outra NC
        const { editor, nc } = await comentarioDoEditor();
        const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Segregar o lote suspeito da linha.",
        });
        const outra = await ncAbertaSemAprovador(editor, "Outra NC");

        // Chama
        const linhas = await feed(editor, nc.id, `&item=${contencao.id}`);

        // Confere
        expect(linhas.length).toBeGreaterThan(0);
        expect(linhas.every((l) => l.tipo === "EVENTO" && l.evento?.registroId === contencao.id)).toBe(true);
        await chamar(editor, "GET", `/api/nc/${nc.id}/feed?item=${outra.id}`, 404);
        await chamar(editor, "GET", `/api/nc/${nc.id}/feed?item=${outra.id}&tipo=COMENTARIOS`, 404);
        expect(await feed(editor, nc.id, `&item=${contencao.id}&tipo=COMENTARIOS`)).toEqual([]);
    });

    it("tipo= separa os comentários dos eventos", async () => {
        // Prepara
        const { editor, nc } = await comentarioDoEditor();

        // Chama
        const comentarios = await feed(editor, nc.id, "&tipo=COMENTARIOS");
        const eventos = await feed(editor, nc.id, "&tipo=EVENTOS");

        // Confere
        expect(comentarios.map((l) => l.tipo)).toEqual(["COMENTARIO"]);
        expect(eventos.length).toBeGreaterThan(0);
        expect(eventos.every((l) => l.tipo === "EVENTO")).toBe(true);
    });

    it("quem não vê NC recebe 403; o visualizador lê o feed", async () => {
        // Prepara
        const { nc } = await comentarioDoEditor();
        const { admin, visualizador, semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(admin, "GET", `/api/nc/${nc.id}/feed`, 403);
        await chamar(semPapel, "GET", `/api/nc/${nc.id}/feed`, 403);
        expect((await feed(visualizador, nc.id, "&tipo=COMENTARIOS")).length).toBe(1);
    });
});
