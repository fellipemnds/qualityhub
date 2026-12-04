import { describe, expect, it } from "vitest";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { chamar, ncAbertaSemAprovador, ncPublicada } from "../../../testes/cenarios.js";
import { loginComo } from "../../../testes/fabricas.js";
import { levarClassificacaoAte } from "../../../testes/levar-ate/classificacao.js";
import { levarNCAte } from "../../../testes/levar-ate/nc.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

describe("POST /nc/:naoConformidadeId/classificacoes", () => {
    it("recusa justificativa com menos de 20 caracteres", async () => {
        // Prepara
        const { aprovador, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 400, {
            valor: "MAIOR",
            justificativa: "Curta demais",
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/justificativa" })]),
        });
    });
});

describe("POST /nc/:naoConformidadeId/classificacoes, com a NC fora de ABERTO", () => {
    it("recusa com a NC em aprovação (RN-51, B29)", async () => {
        // Prepara
        const { aprovador, nc } = await levarNCAte("EM_APROVACAO");
        const antes = await prisma.classificacao.count({ where: { naoConformidadeId: nc.id } });

        // Chama
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 409, {
            valor: "MENOR",
            justificativa: "Reclassificação pedida com a NC já em aprovação pelo aprovador.",
        });

        // Confere
        expect(await prisma.classificacao.count({ where: { naoConformidadeId: nc.id } })).toBe(antes);
    });
});

describe("PATCH /classificacoes/:id", () => {
    it("recusa valor fora de MAIOR/MENOR", async () => {
        // Prepara
        const { aprovador, nc } = await ncPublicada();
        const classificacao = await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 201, {
            valor: "MAIOR",
            justificativa: "Vazamento afeta a segurança operacional da linha 2.",
        });

        // Chama
        const resposta = await chamar(aprovador, "PATCH", `/api/classificacoes/${classificacao.id}`, 400, {
            valor: "GRAVISSIMA",
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/valor" })]),
        });
    });

    it("devolve a classificação inteira, com estado e código, como as outras rotas (D1)", async () => {
        // Prepara
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(aprovador, "PATCH", `/api/classificacoes/${classificacao.id}`, 200, {
            valor: "MENOR",
        });

        // Confere
        expect(resposta).toMatchObject({ valor: "MENOR", estado: "ABERTO", codigo: expect.any(String) });
    });
});

describe("GET /classificacoes", () => {
    it("filtra por NC e por estado", async () => {
        // Prepara: dois itens na NC do cenário (um publicado) e um em outra NC. Classificar é do APROVADOR (RN-20)
        const { editor, aprovador, nc } = await ncPublicada();
        const outraNC = await ncAbertaSemAprovador(editor, "Outra NC, com o seu item");
        const publicado = await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 201, {
            valor: "MAIOR",
            justificativa: "Vazamento afeta a segurança operacional da linha 2.",
        });
        const rascunho = await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 201, {
            valor: "MAIOR",
            justificativa: "Vazamento afeta a segurança operacional da linha 2.",
        });
        await chamar(aprovador, "POST", `/api/nc/${outraNC.id}/classificacoes`, 201, {
            valor: "MAIOR",
            justificativa: "Vazamento afeta a segurança operacional da linha 2.",
        });
        await chamar(aprovador, "POST", `/api/classificacoes/${publicado.id}/publicar`, 200);

        // Chama
        const daNC = await chamar(aprovador, "GET", `/api/classificacoes?naoConformidadeId=${nc.id}`, 200);
        const abertosDaNC = await chamar(
            aprovador,
            "GET",
            `/api/classificacoes?naoConformidadeId=${nc.id}&estado=ABERTO`,
            200,
        );

        // Confere
        const ids = (pagina: { itensDaPagina: { id: string }[] }) => pagina.itensDaPagina.map((item) => item.id).sort();
        expect(ids(daNC)).toEqual([publicado.id, rascunho.id].sort());
        expect(ids(abertosDaNC)).toEqual([publicado.id]);
    });
});

describe("GET /classificacoes/:id", () => {
    it("não expõe o portaoAtual, detalhe interno do ciclo de vida (D2)", async () => {
        // Prepara
        const { aprovador, classificacao } = await levarClassificacaoAte("RASCUNHO");

        // Chama
        const resposta = await chamar(aprovador, "GET", `/api/classificacoes/${classificacao.id}`, 200);

        // Confere
        expect(resposta.id).toBe(classificacao.id);
        expect(resposta).not.toHaveProperty("portaoAtual");
    });

    it("responde 404 só com a mensagem quando a classificação não existe", async () => {
        // Prepara
        const aprovador = await loginComo("aprovador");

        // Chama
        const resposta = await chamar(aprovador, "GET", `/api/classificacoes/${ID_INEXISTENTE}`, 404);

        // Confere
        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });
});

// Sem portão (Q22): quem classificou conclui direto, e a classificação nasce e fica sem aprovador
describe("POST /classificacoes/:id/concluir", () => {
    it("quem classificou conclui, sem aprovação, e o histórico registra quem concluiu", async () => {
        // Prepara
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/concluir`, 200);

        // Confere
        expect(resposta).toMatchObject({ estado: "FECHADO", valor: "MAIOR" });
        expect(
            await prisma.auditoria.findFirst({ where: { entidadeId: classificacao.id, acao: "CONCLUIR" } }),
        ).toMatchObject({ usuarioId: aprovador.usuario.id });
        expect(await prisma.aprovacao.count({ where: { registroId: classificacao.id } })).toBe(0);
    });

    it("recusa concluir sem o valor, que a NC precisa para fechar (400)", async () => {
        // Prepara
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");
        await chamar(aprovador, "PATCH", `/api/classificacoes/${classificacao.id}`, 200, { valor: null });

        // Chama
        const resposta = await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/concluir`, 400);

        // Confere
        expect(resposta).toMatchObject({ mensagem: "Dados inválidos" });
        expect(await chamar(aprovador, "GET", `/api/classificacoes/${classificacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
    });

    it("nasce sem aprovador, mesmo com a NC tendo um, e não aceita um depois", async () => {
        // Prepara: a NC do cenário tem o aprovador; quem classifica é o gerente
        const { gerente, aprovador, nc } = await ncPublicada();

        // Chama
        const classificacao = await chamar(gerente, "POST", `/api/nc/${nc.id}/classificacoes`, 201, {
            valor: "MAIOR",
            justificativa: "Vazamento afeta a segurança operacional da linha 2.",
        });
        const recusa = await chamar(gerente, "PUT", `/api/registros/${classificacao.id}/aprovador`, 409, {
            usuarioId: aprovador.usuario.id,
        });

        // Confere
        expect(await prisma.atribuicao.count({ where: { registroId: classificacao.id, funcao: "APROVADOR" } })).toBe(0);
        expect(recusa).toEqual({ mensagem: "Este item não passa por aprovação: não tem aprovador." });
    });
});
