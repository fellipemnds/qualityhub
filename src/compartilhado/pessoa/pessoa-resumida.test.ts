import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { app } from "../../app.js";
import { chamar } from "../../testes/cenarios.js";
import { levarAcaoCorretivaAte } from "../../testes/levar-ate/acao-corretiva.js";
import { prisma } from "../prisma/cliente.js";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

// S1–S8 (C-6, 6.7): onde a pessoa aparece, vem o apelido e a foto, para a tela chamar pelo apelido e mostrar o rosto.
// Os relatórios (S9) continuam só com o id e o nome: o teste de formato exato deles fica no relatorio.routes.test.ts
describe("a pessoa resumida (id, nome, apelido e foto)", () => {
    it("aparece com o apelido e a foto nos 7 lugares da API; a busca de pessoas acha pelo apelido", async () => {
        // Prepara: a editora com apelido e foto (direto no banco: o caminho do pedido tem os próprios testes)
        const { editor, aprovador, nc, investigacao } = await levarAcaoCorretivaAte("PLANO_APROVADO");
        const foto = randomUUID();
        await prisma.usuario.update({ where: { id: editor.usuario.id }, data: { apelido: "Bel", foto } });
        await prisma.usuario.update({ where: { id: aprovador.usuario.id }, data: { apelido: "Rafa" } });
        const bel = { id: editor.usuario.id, nome: editor.usuario.nome, apelido: "Bel", foto };
        const rafa = { id: aprovador.usuario.id, nome: aprovador.usuario.nome, apelido: "Rafa", foto: null };
        await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, {
            conteudo: {
                type: "doc",
                content: [
                    { type: "paragraph", content: [{ type: "mencaoPessoa", attrs: { id: aprovador.usuario.id } }] },
                ],
            },
        });
        const envio = await app.inject({
            method: "POST",
            url: `/api/registros/${nc.id}/anexos?nome=foto.jpg`,
            headers: { ...editor.autenticacao, "content-type": "application/octet-stream" },
            payload: JPEG,
        });
        expect(envio.statusCode, envio.body).toBe(201);

        // Chama
        const atribuicoes = await chamar(editor, "GET", `/api/registros/${nc.id}/atribuicoes`, 200);
        const historico = await chamar(editor, "GET", `/api/nc/${nc.id}/historico`, 200);
        const feed = await chamar(editor, "GET", `/api/nc/${nc.id}/feed?tipo=COMENTARIOS`, 200);
        const lista = await chamar(editor, "GET", "/api/nc", 200);
        const pendencias = await chamar(editor, "GET", "/api/pendencias", 200);
        const daInvestigacao = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);
        const anexos = await chamar(editor, "GET", `/api/registros/${nc.id}/anexos`, 200);
        const busca = await chamar(aprovador, "GET", "/api/pessoas?busca=bel", 200);

        // Confere
        expect(atribuicoes.itensDaPagina).toContainEqual(expect.objectContaining(bel));
        expect(historico.itensDaPagina).toContainEqual(expect.objectContaining({ pessoa: bel }));
        expect(feed.itensDaPagina[0]).toMatchObject({ autor: bel, mencoes: { pessoas: [rafa] } });
        expect(lista.itensDaPagina[0].responsaveis).toContainEqual(bel);
        expect(pendencias.itens.flatMap((p: { responsaveis: object[] }) => p.responsaveis)).toContainEqual(bel);
        expect(daInvestigacao.acoesCorretivas[0].aprovador).toEqual(rafa);
        expect(anexos.itensDaPagina[0].enviadoPor).toEqual(bel);
        expect(busca.itensDaPagina).toEqual([expect.objectContaining(bel)]);
    });
});
