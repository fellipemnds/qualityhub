import { describe, expect, it } from "vitest";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import {
    aprovarPlano,
    chamar,
    concluirVerificacao,
    diaDaquiA,
    executarAcao,
    investigacaoAberta,
    ncProntaParaFechar,
    pausarNoMeio,
    statusDe,
} from "../../../testes/cenarios.js";
import { loginComo } from "../../../testes/fabricas.js";
import { levarVerificacaoAte } from "../../../testes/levar-ate/verificacao.js";
import { acaoCorretivaRepository } from "../acao-corretiva/acao-corretiva.repository.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

// Não há rota que liste as atribuições: a conferência lê a tabela (o cenário continua montado pela API)
async function colaboradoresDe(registroId: string) {
    const atribuicoes = await prisma.atribuicao.findMany({ where: { registroId, funcao: "COLABORADOR" } });
    return atribuicoes.map((atribuicao) => atribuicao.usuarioId).sort();
}

describe("GET /verificacoes/:id", () => {
    it("responde 404, e não 500, quando a verificação não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/verificacoes/${ID_INEXISTENTE}`, 404);

        // Confere
        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });

    it("devolve o prazo como dia, sem hora (B22)", async () => {
        // Prepara: a verificação nasce com o prazo de hoje + diasParaVerificar (30, no executarAcao)
        const cenario = await ncProntaParaFechar();
        const { verificacao } = await executarAcao(cenario);

        // Chama
        const resposta = await chamar(cenario.editor, "GET", `/api/verificacoes/${verificacao.id}`, 200);

        // Confere
        expect(resposta.prazo).toBe(diaDaquiA(30));
    });

    it("não expõe o portaoAtual, detalhe interno do ciclo de vida (D2)", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { verificacao } = await executarAcao(cenario);

        // Chama
        const resposta = await chamar(cenario.editor, "GET", `/api/verificacoes/${verificacao.id}`, 200);

        // Confere
        expect(resposta.id).toBe(verificacao.id);
        expect(resposta).not.toHaveProperty("portaoAtual");
    });
});

describe("PATCH /verificacoes/:id", () => {
    it("devolve a verificação inteira, com estado, código e o dia sem hora (D1, B22)", async () => {
        // Prepara
        const { aprovador, verificacao } = await levarVerificacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(aprovador, "PATCH", `/api/verificacoes/${verificacao.id}`, 200, {
            verificadoEm: diaDaquiA(0),
        });

        // Confere
        expect(resposta).toMatchObject({ verificadoEm: diaDaquiA(0), estado: "ABERTO", codigo: expect.any(String) });
    });
});

// Verificação nunca é rascunho (nasce ABERTA), então não há rascunho a excluir: a rota não existe (B8)
describe("DELETE /verificacoes/:id", () => {
    it("a rota não existe (B8)", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { verificacao } = await executarAcao(cenario);

        // Chama
        const resposta = await chamar(cenario.editor, "DELETE", `/api/verificacoes/${verificacao.id}`, 404);

        // Confere: o 404 é do roteador (rota inexistente), não do service (item inexistente)
        expect(resposta.message).toContain("not found");
        expect(await chamar(cenario.editor, "GET", `/api/verificacoes/${verificacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
    });
});

describe("GET /verificacoes", () => {
    it("filtra pela ação corretiva e por estado", async () => {
        // Prepara (a verificação nasce ABERTA ao finalizar a execução)
        const cenario = await ncProntaParaFechar();
        const { acao, verificacao } = await executarAcao(cenario);
        const { editor } = cenario;

        // Chama
        const daAcao = await chamar(editor, "GET", `/api/verificacoes?acaoCorretivaId=${acao.id}`, 200);
        const deOutraAcao = await chamar(editor, "GET", `/api/verificacoes?acaoCorretivaId=${ID_INEXISTENTE}`, 200);
        const fechadas = await chamar(
            editor,
            "GET",
            `/api/verificacoes?acaoCorretivaId=${acao.id}&estado=FECHADO`,
            200,
        );

        // Confere
        expect(daAcao.itensDaPagina.map((item: { id: string }) => item.id)).toEqual([verificacao.id]);
        expect(deOutraAcao.itensDaPagina).toEqual([]);
        expect(fechadas.itensDaPagina).toEqual([]);
    });

    it("os itens da lista trazem o prazo como dia, sem hora (B22)", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { acao } = await executarAcao(cenario);

        // Chama
        const resposta = await chamar(cenario.editor, "GET", `/api/verificacoes?acaoCorretivaId=${acao.id}`, 200);

        // Confere
        expect(resposta.itensDaPagina[0].prazo).toBe(diaDaquiA(30));
    });
});

describe("POST /verificacoes/:id/concluir", () => {
    it("recusa sem a data da verificação (B14)", async () => {
        // Prepara: resultado e conclusão preenchidos, a data não. Concluir exige ser colaborador
        const cenario = await ncProntaParaFechar();
        const { gerente, aprovador } = cenario;
        const { verificacao } = await executarAcao(cenario);
        await chamar(gerente, "POST", `/api/registros/${verificacao.id}/colaboradores`, 200, {
            colaboradores: [aprovador.usuario.id],
        });
        await chamar(aprovador, "PATCH", `/api/verificacoes/${verificacao.id}`, 200, {
            resultado: "EFICAZ",
            conclusao: "Verificação feita na linha 2 depois do prazo, conforme as instruções do plano.",
        });

        // Chama
        const resposta = await chamar(aprovador, "POST", `/api/verificacoes/${verificacao.id}/concluir`, 400);

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: [expect.objectContaining({ path: ["verificadoEm"] })],
        });
    });
});

// NAO_EFICAZ reabre só o que estiver fechado; o que estiver aberto, em aprovação ou cancelado fica como está (B4, PRD Q2).
// O caso com as duas fechadas está no fluxo-completo.test.ts
describe("POST /verificacoes/:id/concluir com NAO_EFICAZ", () => {
    it("com a NC ainda aberta: reabre só a investigação (B4)", async () => {
        // Prepara: investigação fechada, NC aberta (nunca submetida)
        const cenario = await ncProntaParaFechar();
        const { editor, nc, investigacao } = cenario;
        const { verificacao } = await executarAcao(cenario);

        // Chama
        await concluirVerificacao(cenario, verificacao.id, "NAO_EFICAZ");

        // Confere
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "ABERTO" });
    });

    it("com a NC em aprovação: reabre a investigação e deixa a NC como está (B4)", async () => {
        // Prepara: a NC submetida para fechamento, com a investigação já fechada
        const cenario = await ncProntaParaFechar();
        const { editor, nc, investigacao } = cenario;
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, {
            riscosRevisados: "Risco de contaminação reavaliado, mitigado pela troca do material de vedação.",
            mudancasSGQ: "Procedimento PO-07 será atualizado para especificar o material de vedação compatível.",
        });
        await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 200);
        const { verificacao } = await executarAcao(cenario);

        // Chama
        await concluirVerificacao(cenario, verificacao.id, "NAO_EFICAZ");

        // Confere
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "EM_APROVACAO" });
    });

    it("com a investigação ainda aberta: não reabre nada (B4)", async () => {
        // Prepara: a ação executada antes de a investigação ser enviada
        const cenario = await investigacaoAberta();
        const { editor, nc, investigacao } = cenario;
        const acao = await aprovarPlano(cenario);
        const { verificacao } = await executarAcao({ ...cenario, acao });

        // Chama
        await concluirVerificacao(cenario, verificacao.id, "NAO_EFICAZ");

        // Confere
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "ABERTO" });
    });

    it("com a investigação cancelada: ela continua cancelada (B4)", async () => {
        // Prepara: a ação já executada, e a investigação cancelada depois (RN-50 permite: ação fechada)
        const cenario = await investigacaoAberta();
        const { editor, aprovador, nc, investigacao } = cenario;
        const acao = await aprovarPlano(cenario);
        const { verificacao } = await executarAcao({ ...cenario, acao });
        await chamar(aprovador, "POST", `/api/investigacoes/${investigacao.id}/cancelar`, 200, {
            motivo: "A causa foi tratada por outra investigação desta NC.",
        });

        // Chama
        await concluirVerificacao(cenario, verificacao.id, "NAO_EFICAZ");

        // Confere
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "CANCELADO",
        });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "ABERTO" });
    });
});

// A ação seguinte do PARCIALMENTE_EFICAZ (docs/specs/acao-seguinte.md, Matthew, 2026-12-05): concluir não cria mais a
// ação nova. Um responsável da anterior (ou o gerente) olha o que aconteceu e cria, e o aprovador vem da anterior. Antes,
// a ação nascia sozinha, criada por quem concluiu a verificação (o aprovador da anterior), e a RN-27 a deixava sem
// aprovador: os testes de antes (B6, B28, Q22, B3) passaram para a rota nova
describe("POST /verificacoes/:id/concluir com PARCIALMENTE_EFICAZ", () => {
    it("não cria a ação nova: ela espera um responsável", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { verificacao } = await executarAcao(cenario);

        // Chama
        await concluirVerificacao(cenario, verificacao.id, "PARCIALMENTE_EFICAZ");

        // Confere
        expect(await prisma.acaoCorretiva.count({ where: { naoConformidadeId: cenario.nc.id } })).toBe(1);
        expect(await chamar(cenario.editor, "GET", `/api/verificacoes/${verificacao.id}`, 200)).toMatchObject({
            acaoSeguinteId: null,
        });
    });
});

// A verificação concluída como parcialmente eficaz, pronta para a ação seguinte
async function parcialmenteEficaz() {
    const cenario = await ncProntaParaFechar();
    const { verificacao } = await executarAcao(cenario);
    await concluirVerificacao(cenario, verificacao.id, "PARCIALMENTE_EFICAZ");
    const url = `/api/verificacoes/${verificacao.id}/acao-seguinte`;
    return { ...cenario, verificacao, url };
}

const aprovadorDe = async (registroId: string) =>
    (await prisma.atribuicao.findFirst({ where: { registroId, funcao: "APROVADOR" } }))?.usuarioId ?? null;

describe("POST /verificacoes/:id/acao-seguinte", () => {
    it("o responsável cria: rascunho, ligado à verificação, com todos os responsáveis e o aprovador da anterior (B6)", async () => {
        // Prepara: a ação anterior com dois responsáveis (o editor, que a criou, e o gerente, posto depois)
        const cenario = await ncProntaParaFechar();
        const { editor, gerente, aprovador, acao, investigacao } = cenario;
        await chamar(gerente, "POST", `/api/registros/${acao.id}/colaboradores`, 200, {
            colaboradores: [gerente.usuario.id],
        });
        const { verificacao } = await executarAcao(cenario);
        await concluirVerificacao(cenario, verificacao.id, "PARCIALMENTE_EFICAZ");

        // Chama
        const nova = await chamar(editor, "POST", `/api/verificacoes/${verificacao.id}/acao-seguinte`, 201);

        // Confere: quem clicou é o autor, também na auditoria; o aprovador é o da anterior (o que verificou)
        expect(nova).toMatchObject({
            estado: "RASCUNHO",
            criadoPorId: editor.usuario.id,
            investigacaoId: investigacao.id,
        });
        expect(await prisma.acaoCorretiva.findUniqueOrThrow({ where: { id: nova.id } })).toMatchObject({
            verificacaoOrigemId: verificacao.id,
        });
        expect(await colaboradoresDe(nova.id)).toEqual([editor.usuario.id, gerente.usuario.id].sort());
        expect(await aprovadorDe(nova.id)).toBe(aprovador.usuario.id);
        expect(
            await prisma.auditoria.findMany({ where: { entidadeId: nova.id, acao: "CRIAR_RASCUNHO" } }),
        ).toMatchObject([{ usuarioId: editor.usuario.id }]);
        expect(await chamar(editor, "GET", `/api/verificacoes/${verificacao.id}`, 200)).toMatchObject({
            acaoSeguinteId: nova.id,
        });
    });

    it("o gerente cria em nome do time: não entra nos responsáveis", async () => {
        // Prepara
        const { editor, gerente, aprovador, url } = await parcialmenteEficaz();

        // Chama
        const nova = await chamar(gerente, "POST", url, 201);

        // Confere
        expect(nova.criadoPorId).toBe(gerente.usuario.id);
        expect(await colaboradoresDe(nova.id)).toEqual([editor.usuario.id]);
        expect(await aprovadorDe(nova.id)).toBe(aprovador.usuario.id);
    });

    // Entre a execução e a verificação passam semanas: quem saiu da empresa nesse meio não volta
    it("o responsável inativado não entra, e o aprovador inativado dá lugar ao da NC (B28)", async () => {
        // Prepara: o qa aprova a ação (e verifica), e é inativado depois de concluir a verificação
        const cenario = await ncProntaParaFechar();
        const { editor, gerente, aprovador, qa, acao } = cenario;
        await chamar(gerente, "PUT", `/api/registros/${acao.id}/aprovador`, 200, { usuarioId: qa.usuario.id });
        const { verificacao } = await executarAcao(cenario);
        await concluirVerificacao({ ...cenario, aprovador: qa }, verificacao.id, "PARCIALMENTE_EFICAZ");
        await chamar(await loginComo("admin"), "POST", `/api/usuarios/${qa.usuario.id}/inativar`, 200);

        // Chama
        const nova = await chamar(editor, "POST", `/api/verificacoes/${verificacao.id}/acao-seguinte`, 201);

        // Confere
        expect(await colaboradoresDe(nova.id)).toEqual([editor.usuario.id]);
        expect(await aprovadorDe(nova.id)).toBe(aprovador.usuario.id);
    });

    it("quem não é responsável da anterior nem gerente não cria: 403", async () => {
        // Prepara: o aprovador verificou, mas não é responsável pela ação
        const { aprovador, qa, url } = await parcialmenteEficaz();

        // Chama e confere
        await chamar(aprovador, "POST", url, 403);
        await chamar(qa, "POST", url, 403);
        await chamar(await loginComo("visualizador"), "POST", url, 403);
        expect(await prisma.acaoCorretiva.count({ where: { verificacaoOrigemId: { not: null } } })).toBe(0);
    });

    it("a segunda vez responde 409: uma ação seguinte por verificação", async () => {
        // Prepara
        const { editor, gerente, url } = await parcialmenteEficaz();
        await chamar(editor, "POST", url, 201);

        // Chama
        const resposta = await chamar(gerente, "POST", url, 409);

        // Confere
        expect(resposta.mensagem).toContain("já tem");
        expect(await prisma.acaoCorretiva.count({ where: { verificacaoOrigemId: { not: null } } })).toBe(1);
    });

    it("a verificação eficaz ou ainda aberta não tem ação seguinte: 409", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { verificacao } = await executarAcao(cenario);
        const url = `/api/verificacoes/${verificacao.id}/acao-seguinte`;

        // Chama e confere: aberta, e depois eficaz
        await chamar(cenario.editor, "POST", url, 409);
        await concluirVerificacao(cenario, verificacao.id, "EFICAZ");
        const resposta = await chamar(cenario.editor, "POST", url, 409);
        expect(resposta.mensagem).toContain("parcialmente eficaz");
    });

    it("a NC cancelada não recebe a ação seguinte: 409", async () => {
        // Prepara
        const { editor, gerente, nc, url } = await parcialmenteEficaz();
        await chamar(gerente, "POST", `/api/nc/${nc.id}/cancelar`, 200, {
            motivo: "A NC foi aberta em duplicidade com outra do mesmo lote.",
        });

        // Chama e confere
        await chamar(editor, "POST", url, 409);
    });

    // Dois cliques ao mesmo tempo (o editor e o gerente): a trava da verificação faz a segunda esperar e ver a primeira
    it("dois pedidos ao mesmo tempo criam uma ação só: o segundo recebe 409", async () => {
        // Prepara
        const { editor, gerente, url } = await parcialmenteEficaz();
        const pausa = pausarNoMeio(acaoCorretivaRepository, "criar", () => statusDe(gerente, "POST", url));

        // Chama
        await chamar(editor, "POST", url, 201);

        // Confere
        expect(await pausa.outra()).toBe(409);
        expect(await prisma.acaoCorretiva.count({ where: { verificacaoOrigemId: { not: null } } })).toBe(1);
    });
});

// Q22: a Verificação não passa por aprovação, então nasce só com o colaborador (o aprovador da ação) e não ganha
// aprovador por fora; sem aprovador, cancelar fica com o GERENTE (Matthew, 2026-12-04)
describe("A Verificação sem aprovador (Q22)", () => {
    it("nasce só com o aprovador da ação, como colaborador", async () => {
        // Prepara
        const { aprovador, verificacao } = await levarVerificacaoAte("ABERTO");

        // Confere
        expect(
            await prisma.atribuicao.findMany({
                where: { registroId: verificacao.id },
                select: { usuarioId: true, funcao: true },
            }),
        ).toEqual([{ usuarioId: aprovador.usuario.id, funcao: "COLABORADOR" }]);
    });

    it("definir um aprovador para ela dá 409, mesmo para o gerente", async () => {
        // Prepara
        const { gerente, qa, verificacao } = await levarVerificacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(gerente, "PUT", `/api/registros/${verificacao.id}/aprovador`, 409, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toEqual({ mensagem: "Este item não passa por aprovação: não tem aprovador." });
    });

    it("o colaborador APROVADOR não cancela; o gerente cancela", async () => {
        // Prepara
        const { aprovador, gerente, verificacao } = await levarVerificacaoAte("ABERTO");
        const corpo = { motivo: "A ação foi substituída por outra." };

        // Chama e confere
        await chamar(aprovador, "POST", `/api/verificacoes/${verificacao.id}/cancelar`, 403, corpo);
        expect(await chamar(gerente, "POST", `/api/verificacoes/${verificacao.id}/cancelar`, 200, corpo)).toMatchObject(
            {
                estado: "CANCELADO",
            },
        );
    });
});
