import { describe, expect, it } from "vitest";
import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { cicloVidaService } from "../../../compartilhado/registro/ciclo-vida.service.js";
import {
    aprovarPlano,
    chamar,
    HIPOTESE_COMPLETA,
    investigacaoAberta,
    ncAbertaSemAprovador,
    ncPublicada,
    pausarNoMeio,
    statusDe,
} from "../../../testes/cenarios.js";
import { loginComo } from "../../../testes/fabricas.js";
import { type DegrauAcaoCorretiva, levarAcaoCorretivaAte } from "../../../testes/levar-ate/acao-corretiva.js";
import { levarInvestigacaoAte } from "../../../testes/levar-ate/investigacao.js";
import { levarNCAte } from "../../../testes/levar-ate/nc.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

// Filho novo só com a NC aberta (RN-51, B29): o rascunho pode nem chegar a existir; em aprovação, retira-se o envio;
// fechada, reabre-se
describe("POST /nc/:naoConformidadeId/investigacoes", () => {
    it.each<EstadoRegistro>(["RASCUNHO", "EM_APROVACAO", "FECHADO", "CANCELADO"])(
        "recusa com a NC em %s, e nada nasce (RN-51, B29)",
        async (estado) => {
            // Prepara
            const { editor, nc } = await levarNCAte(estado);
            const antes = await prisma.investigacao.count({ where: { naoConformidadeId: nc.id } });

            // Chama
            const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 409, {
                realProblema: "Ruído anormal no redutor da esteira, percebido na mesma inspeção da linha 2.",
            });

            // Confere
            expect(resposta).toEqual({
                mensagem: "Só uma NC aberta recebe itens novos: publique, retire o envio ou reabra a NC.",
            });
            expect(await prisma.investigacao.count({ where: { naoConformidadeId: nc.id } })).toBe(antes);
        },
    );
});

describe("PATCH /investigacoes/:id", () => {
    it("recusa método fora da lista (só A3_SPS)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const investigacao = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
        });

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/investigacoes/${investigacao.id}`, 400, {
            metodo: "SEIS_SIGMA",
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/metodo" })]),
        });
    });

    it("devolve a investigação inteira, com estado e código, como as outras rotas (D1)", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/investigacoes/${investigacao.id}`, 200, {
            metodo: "A3_SPS",
        });

        // Confere
        expect(resposta).toMatchObject({ metodo: "A3_SPS", estado: "ABERTO", codigo: expect.any(String) });
    });

    it("devolve o conteúdo do A3 do jeito que foi gravado", async () => {
        // Prepara: o conteúdo é JSON livre, com objetos, listas, números e nulos aninhados
        const { editor, investigacao } = await levarInvestigacaoAte("RASCUNHO");
        const conteudo = { contramedidas: [{ ordem: 1, texto: "Trocar a vedação", prazo: null }], versao: 2 };

        // Chama
        await chamar(editor, "PATCH", `/api/investigacoes/${investigacao.id}`, 200, { conteudo });

        // Confere
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);
        expect(resposta.conteudo).toEqual(conteudo);
    });
});

describe("GET /investigacoes/:id", () => {
    it("traz o motivo da última reprovação, para o colaborador saber o que corrigir (L7)", async () => {
        // Prepara
        const { editor, aprovador, investigacao } = await levarInvestigacaoAte("EM_APROVACAO");
        await chamar(aprovador, "POST", `/api/investigacoes/${investigacao.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "Faltou detalhar o que foi feito.",
        });

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);

        // Confere
        expect(resposta).toMatchObject({ ultimoMotivoReprovacao: "Faltou detalhar o que foi feito." });
    });

    it("não expõe o portaoAtual, detalhe interno do ciclo de vida (D2)", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("RASCUNHO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);

        // Confere
        expect(resposta.id).toBe(investigacao.id);
        expect(resposta).not.toHaveProperty("portaoAtual");
    });

    it("responde 404 só com a mensagem quando a investigação não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${ID_INEXISTENTE}`, 404);

        // Confere
        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });
});

describe("POST /investigacoes/:id/submeter", () => {
    it("recusa com uma hipótese sem o como verificar, dizendo qual, e a investigação fica aberta (M6, Q26)", async () => {
        // Prepara: a H1 do cenário está completa; a H2 vem sem o como verificar
        const { editor, investigacao } = await investigacaoAberta();
        const { comoVerificar: _, ...semComoVerificar } = HIPOTESE;
        const h2 = await chamar(
            editor,
            "POST",
            `/api/investigacoes/${investigacao.id}/hipoteses`,
            201,
            semComoVerificar,
        );

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 409);

        // Confere
        expect(resposta.error).toEqual([
            expect.objectContaining({
                requisito: "HIPOTESES_COMPLETAS",
                atendido: false,
                pendentes: [{ id: h2.id, codigo: "H2" }],
            }),
        ]);
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
    });

    it("recusa sem nenhuma hipótese de causa direta (Q26)", async () => {
        // Prepara: a única hipótese passa a fator contribuinte
        const { editor, investigacao } = await investigacaoAberta();
        const [h1] = (await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).hipoteses;
        await chamar(editor, "PATCH", `/api/hipoteses/${h1.id}`, 200, { classificacao: "FATOR_CONTRIBUINTE" });

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 409);

        // Confere
        expect(resposta.error).toEqual([
            expect.objectContaining({ requisito: "CAUSA_DIRETA_DEFINIDA", atendido: false }),
        ]);
    });

    it("recusa sem causa raiz preenchida (RN-24)", async () => {
        // Prepara
        const { editor, gerente, aprovador, nc } = await ncPublicada();
        const investigacao = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
        });
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/publicar`, 200);
        await chamar(gerente, "PUT", `/api/registros/${investigacao.id}/aprovador`, 200, {
            usuarioId: aprovador.usuario.id,
        });
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/hipoteses`, 201, HIPOTESE_COMPLETA);

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 400);

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ path: ["causaRaiz"] })]),
        });
    });
});

// Os planos das ações ligadas à investigação são aprovados antes do envio (RN-24, PRD Q17): é o B5
describe("POST /investigacoes/:id/submeter, com ações ligadas", () => {
    const naoAprovados: { situacao: string; degrau: DegrauAcaoCorretiva; reprovar?: boolean }[] = [
        { situacao: "em rascunho", degrau: "RASCUNHO" },
        { situacao: "aberta, com o plano nunca submetido", degrau: "ABERTO" },
        { situacao: "com o plano em aprovação", degrau: "EM_APROVACAO" },
        { situacao: "com o plano reprovado", degrau: "EM_APROVACAO", reprovar: true },
    ];

    it.each(naoAprovados)("recusa com uma ação $situacao, com a lista do que falta (RN-24)", async (caso) => {
        // Prepara
        const { editor, aprovador, acao, investigacao } = await levarAcaoCorretivaAte(caso.degrau);
        if (caso.reprovar) {
            await chamar(aprovador, "POST", `/api/acoes-corretivas/${acao.id}/decidir`, 200, {
                decisao: "REPROVADO",
                motivo: "O prazo não é compatível com a próxima parada da linha.",
            });
        }
        const { codigo } = await chamar(editor, "GET", `/api/acoes-corretivas/${acao.id}`, 200);

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 409);

        // Confere: a ação aparece com o código, e a investigação continua aberta
        expect(resposta.error).toEqual([
            expect.objectContaining({
                requisito: "PLANOS_APROVADOS",
                atendido: false,
                pendentes: [{ id: acao.id, codigo }],
            }),
        ]);
        expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
            estado: "ABERTO",
        });
    });

    it.each<DegrauAcaoCorretiva>(["PLANO_APROVADO", "CANCELADO"])(
        "aceita com a ação no degrau %s (RN-24)",
        async (degrau) => {
            // Prepara
            const { editor, investigacao } = await levarAcaoCorretivaAte(degrau);

            // Chama
            const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 200);

            // Confere
            expect(resposta).toMatchObject({ estado: "EM_APROVACAO" });
        },
    );

    // O envio lê as ações e, antes de gravar, uma ação nova é criada: sem a trava da linha da investigação, as duas
    // passavam, e a investigação ia para a aprovação com uma ação sem plano aprovado (B30)
    it("criar uma ação no meio do envio: a ação espera o envio e é recusada (RN-24, B30)", async () => {
        // Prepara
        const cenario = await investigacaoAberta();
        const { editor, nc, investigacao } = cenario;
        await aprovarPlano(cenario);
        const pausa = pausarNoMeio(cicloVidaService, "submeter", () =>
            statusDe(editor, "POST", `/api/nc/${nc.id}/acoes-corretivas`, { investigacaoId: investigacao.id }),
        );

        // Chama
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 200);

        // Confere: a ação viu a investigação já em aprovação
        expect(await pausa.outra()).toBe(400);
        expect(await prisma.acaoCorretiva.count({ where: { investigacaoId: investigacao.id } })).toBe(1);
    });

    it("aceita sem nenhuma ação (PRD Q17)", async () => {
        // Prepara
        const { editor, investigacao } = await investigacaoAberta();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 200);

        // Confere
        expect(resposta).toMatchObject({ estado: "EM_APROVACAO" });
    });
});

// Cancelar a investigação com ação pendente deixaria a ação solta: a NC ignora investigação cancelada (RN-50, Q18)
describe("POST /investigacoes/:id/cancelar", () => {
    const motivo = { motivo: "A causa já é tratada por outra investigação desta NC." };

    it.each<DegrauAcaoCorretiva>(["RASCUNHO", "ABERTO", "EM_APROVACAO", "PLANO_APROVADO"])(
        "recusa com uma ação ligada no degrau %s, com a lista do que falta (RN-50)",
        async (degrau) => {
            // Prepara
            const { editor, aprovador, acao, investigacao } = await levarAcaoCorretivaAte(degrau);
            const { codigo } = await chamar(editor, "GET", `/api/acoes-corretivas/${acao.id}`, 200);

            // Chama
            const resposta = await chamar(
                aprovador,
                "POST",
                `/api/investigacoes/${investigacao.id}/cancelar`,
                409,
                motivo,
            );

            // Confere: a ação aparece com o código, e a investigação continua como estava
            expect(resposta.error).toEqual([
                expect.objectContaining({
                    requisito: "ACOES_RESOLVIDAS",
                    atendido: false,
                    pendentes: [{ id: acao.id, codigo }],
                }),
            ]);
            expect(await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200)).toMatchObject({
                estado: "ABERTO",
            });
        },
    );

    it.each<DegrauAcaoCorretiva>(["CANCELADO", "FECHADO"])("aceita com a ação no degrau %s (RN-50)", async (degrau) => {
        // Prepara
        const { aprovador, investigacao } = await levarAcaoCorretivaAte(degrau);

        // Chama
        const resposta = await chamar(aprovador, "POST", `/api/investigacoes/${investigacao.id}/cancelar`, 200, motivo);

        // Confere
        expect(resposta).toMatchObject({ estado: "CANCELADO" });
    });

    it("criar uma ação no meio do cancelamento: a ação espera e é recusada (RN-50, B31)", async () => {
        // Prepara
        const { editor, aprovador, nc, investigacao } = await investigacaoAberta();
        const pausa = pausarNoMeio(cicloVidaService, "cancelar", () =>
            statusDe(editor, "POST", `/api/nc/${nc.id}/acoes-corretivas`, { investigacaoId: investigacao.id }),
        );

        // Chama
        await chamar(aprovador, "POST", `/api/investigacoes/${investigacao.id}/cancelar`, 200, motivo);

        // Confere: nunca uma investigação cancelada com uma ação viva
        expect(await pausa.outra()).toBe(400);
        expect(await prisma.acaoCorretiva.count({ where: { investigacaoId: investigacao.id } })).toBe(0);
    });

    it("quem não pode cancelar recebe 403, e não a lista", async () => {
        // Prepara: com ação pendente, mas pedido pelo editor, que não é o aprovador nem GERENTE
        const { editor, investigacao } = await levarAcaoCorretivaAte("ABERTO");

        // Chama e confere
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/cancelar`, 403, motivo);
    });
});

describe("GET /investigacoes", () => {
    it("filtra por NC e por estado", async () => {
        // Prepara: dois itens na NC do cenário (um publicado) e um em outra NC
        const { editor, nc } = await ncPublicada();
        const outraNC = await ncAbertaSemAprovador(editor, "Outra NC, com o seu item");
        const publicado = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
        });
        const rascunho = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
        });
        await chamar(editor, "POST", `/api/nc/${outraNC.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
        });
        await chamar(editor, "POST", `/api/investigacoes/${publicado.id}/publicar`, 200);

        // Chama
        const daNC = await chamar(editor, "GET", `/api/investigacoes?naoConformidadeId=${nc.id}`, 200);
        const abertosDaNC = await chamar(
            editor,
            "GET",
            `/api/investigacoes?naoConformidadeId=${nc.id}&estado=ABERTO`,
            200,
        );

        // Confere
        const ids = (pagina: { itensDaPagina: { id: string }[] }) => pagina.itensDaPagina.map((item) => item.id).sort();
        expect(ids(daNC)).toEqual([publicado.id, rascunho.id].sort());
        expect(ids(abertosDaNC)).toEqual([publicado.id]);
    });
});

describe("POST /investigacoes/:id/retirar", () => {
    it("o colaborador retira da aprovação (RN-48)", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("EM_APROVACAO");

        // Chama e confere
        expect(await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/retirar`, 200)).toMatchObject({
            estado: "ABERTO",
        });
    });
});

// As hipóteses (L1): parte da investigação, sem ciclo de vida próprio. Criar, editar e apagar seguem a edição da
// investigação: só o colaborador, só com ela editável; e cada mudança toca o registro dela (B19, B24) e entra na
// auditoria dela
const HIPOTESE = {
    descricao: "Vedação de material incompatível com o fluido hidráulico.",
    numeroIshikawa: 2,
    comoVerificar: "Deixar uma vedação de cada material no fluido por 48 h e medir o inchaço.",
    classificacao: "CAUSA_DIRETA" as const,
};

async function hipoteseNaInvestigacao(estado: EstadoRegistro) {
    const cenario = await levarInvestigacaoAte(estado);
    // Direto no banco: a rota só cria com a investigação editável, e o teste precisa dela também nos outros estados
    const hipotese = await prisma.hipotese.create({ data: { ...HIPOTESE, investigacaoId: cenario.investigacao.id } });
    return { ...cenario, hipotese };
}

const edicoesDaInvestigacao = (investigacaoId: string) =>
    prisma.auditoria.findMany({ where: { entidadeId: investigacaoId, acao: "EDITAR" } });

describe("POST /investigacoes/:id/hipoteses", () => {
    it.each<EstadoRegistro>(["RASCUNHO", "ABERTO"])(
        "o colaborador cria com a investigação em %s, e a investigação registra a edição",
        async (estado) => {
            // Prepara
            const { editor, investigacao } = await levarInvestigacaoAte(estado);
            const antes = await prisma.registro.findUniqueOrThrow({ where: { id: investigacao.id } });

            // Chama
            const resposta = await chamar(
                editor,
                "POST",
                `/api/investigacoes/${investigacao.id}/hipoteses`,
                201,
                HIPOTESE,
            );

            // Confere
            expect(resposta).toEqual({ id: expect.any(String), investigacaoId: investigacao.id, ...HIPOTESE });
            const depois = await prisma.registro.findUniqueOrThrow({ where: { id: investigacao.id } });
            expect(depois.atualizadoEm.getTime()).toBeGreaterThan(antes.atualizadoEm.getTime());
            expect(await edicoesDaInvestigacao(investigacao.id)).toEqual([
                expect.objectContaining({ entidade: "INVESTIGACAO", antes: null, depois: resposta }),
            ]);
        },
    );

    it("aceita a hipótese em branco: o rascunho se completa depois", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("ABERTO");

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/hipoteses`, 201, {});

        // Confere
        expect(resposta).toMatchObject({ descricao: null, numeroIshikawa: null, classificacao: null });
    });

    it.each<EstadoRegistro>(["EM_APROVACAO", "FECHADO", "CANCELADO"])(
        "recusa com a investigação em %s, e nada nasce",
        async (estado) => {
            // Prepara
            const { editor, investigacao } = await levarInvestigacaoAte(estado);
            const antes = await prisma.hipotese.count({ where: { investigacaoId: investigacao.id } });

            // Chama
            const resposta = await chamar(
                editor,
                "POST",
                `/api/investigacoes/${investigacao.id}/hipoteses`,
                409,
                HIPOTESE,
            );

            // Confere
            expect(resposta).toEqual({ mensagem: 'O item precisa estar no status "Rascunho" ou "Aberto".' });
            expect(await prisma.hipotese.count({ where: { investigacaoId: investigacao.id } })).toBe(antes);
        },
    );

    it("recusa quem não é colaborador da investigação", async () => {
        // Prepara: o gerente pode editar, mas não está na investigação
        const { gerente, investigacao } = await levarInvestigacaoAte("ABERTO");

        // Chama
        await chamar(gerente, "POST", `/api/investigacoes/${investigacao.id}/hipoteses`, 403, HIPOTESE);

        // Confere
        expect(await prisma.hipotese.count({ where: { investigacaoId: investigacao.id } })).toBe(0);
    });

    it("responde 404 quando a investigação não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", `/api/investigacoes/${ID_INEXISTENTE}/hipoteses`, 404, HIPOTESE);

        // Confere
        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });

    it("recusa classificação fora da lista e campo desconhecido", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("ABERTO");
        const url = `/api/investigacoes/${investigacao.id}/hipoteses`;

        // Chama e confere
        await chamar(editor, "POST", url, 400, { classificacao: "TALVEZ" });
        await chamar(editor, "POST", url, 400, { ...HIPOTESE, causa: "digitada errado" });
        expect(await prisma.hipotese.count({ where: { investigacaoId: investigacao.id } })).toBe(0);
    });

    // A hipótese é lida pelo envio (RN-24): criada no meio dele, ela entraria numa investigação já em aprovação
    it("criar uma hipótese no meio do envio: ela espera o envio e é recusada (B19)", async () => {
        // Prepara
        const { editor, investigacao } = await investigacaoAberta();
        const pausa = pausarNoMeio(cicloVidaService, "submeter", () =>
            statusDe(editor, "POST", `/api/investigacoes/${investigacao.id}/hipoteses`, HIPOTESE),
        );

        // Chama
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/submeter`, 200);

        // Confere: só a hipótese de causa direta do cenário, a que o envio pediu
        expect(await pausa.outra()).toBe(409);
        expect(await prisma.hipotese.count({ where: { investigacaoId: investigacao.id } })).toBe(1);
    });
});

describe("PATCH /hipoteses/:id", () => {
    it("o colaborador edita, e a auditoria da investigação guarda o antes e o depois", async () => {
        // Prepara
        const { editor, investigacao, hipotese } = await hipoteseNaInvestigacao("ABERTO");

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/hipoteses/${hipotese.id}`, 200, {
            classificacao: "SEM_RELACAO",
            numeroIshikawa: null,
        });

        // Confere: só o que veio no corpo muda
        expect(resposta).toEqual({ ...hipotese, classificacao: "SEM_RELACAO", numeroIshikawa: null });
        expect(await edicoesDaInvestigacao(investigacao.id)).toEqual([
            expect.objectContaining({ entidade: "INVESTIGACAO", antes: hipotese, depois: resposta }),
        ]);
    });

    it.each<EstadoRegistro>(["EM_APROVACAO", "FECHADO", "CANCELADO"])(
        "recusa com a investigação em %s, e nada muda",
        async (estado) => {
            // Prepara
            const { editor, hipotese } = await hipoteseNaInvestigacao(estado);

            // Chama
            await chamar(editor, "PATCH", `/api/hipoteses/${hipotese.id}`, 409, { descricao: "Outra coisa." });

            // Confere
            expect(await prisma.hipotese.findUnique({ where: { id: hipotese.id } })).toEqual(hipotese);
        },
    );

    it("recusa quem não é colaborador da investigação", async () => {
        // Prepara
        const { gerente, hipotese } = await hipoteseNaInvestigacao("ABERTO");

        // Chama
        await chamar(gerente, "PATCH", `/api/hipoteses/${hipotese.id}`, 403, { descricao: "Outra coisa." });

        // Confere
        expect(await prisma.hipotese.findUnique({ where: { id: hipotese.id } })).toEqual(hipotese);
    });

    it("responde 404 quando a hipótese não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/hipoteses/${ID_INEXISTENTE}`, 404, {});

        // Confere
        expect(resposta).toEqual({ mensagem: "Hipótese não encontrada." });
    });
});

describe("DELETE /hipoteses/:id", () => {
    it("o colaborador apaga, e a auditoria da investigação guarda o que saiu", async () => {
        // Prepara
        const { editor, investigacao, hipotese } = await hipoteseNaInvestigacao("ABERTO");

        // Chama
        await chamar(editor, "DELETE", `/api/hipoteses/${hipotese.id}`, 204);

        // Confere
        expect(await prisma.hipotese.findUnique({ where: { id: hipotese.id } })).toBeNull();
        expect(await edicoesDaInvestigacao(investigacao.id)).toEqual([
            expect.objectContaining({ entidade: "INVESTIGACAO", antes: hipotese, depois: null }),
        ]);
    });

    it("recusa com a investigação em aprovação, e a hipótese fica", async () => {
        // Prepara
        const { editor, hipotese } = await hipoteseNaInvestigacao("EM_APROVACAO");

        // Chama
        await chamar(editor, "DELETE", `/api/hipoteses/${hipotese.id}`, 409);

        // Confere
        expect(await prisma.hipotese.findUnique({ where: { id: hipotese.id } })).toEqual(hipotese);
    });

    it("recusa quem não é colaborador da investigação", async () => {
        // Prepara
        const { gerente, hipotese } = await hipoteseNaInvestigacao("ABERTO");

        // Chama e confere
        await chamar(gerente, "DELETE", `/api/hipoteses/${hipotese.id}`, 403);
        expect(await prisma.hipotese.findUnique({ where: { id: hipotese.id } })).toEqual(hipotese);
    });

    it("responde 404 quando a hipótese não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama e confere
        await chamar(editor, "DELETE", `/api/hipoteses/${ID_INEXISTENTE}`, 404);
    });
});

describe("GET /investigacoes/:id, com hipóteses e ações", () => {
    it("traz as hipóteses, na ordem em que foram criadas", async () => {
        // Prepara
        const { editor, investigacao } = await levarInvestigacaoAte("ABERTO");
        const url = `/api/investigacoes/${investigacao.id}/hipoteses`;
        const primeira = await chamar(editor, "POST", url, 201, HIPOTESE);
        const segunda = await chamar(editor, "POST", url, 201, { descricao: "Pressão acima da especificada." });

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);

        // Confere
        expect(resposta.hipoteses).toEqual([primeira, segunda]);
        expect(resposta.acoesCorretivas).toEqual([]);
    });

    // O Check de efetividade (516:71890) lê daqui como cada ação vai ser conferida: as instruções, quem confere (o
    // aprovador da ação, que vira o colaborador da verificação ao finalizar) e, depois, a verificação
    it("traz as ações ligadas, com o plano, o aprovador e ainda sem verificação", async () => {
        // Prepara
        const { editor, aprovador, acao, investigacao } = await levarAcaoCorretivaAte("PLANO_APROVADO");
        const daAcao = await chamar(editor, "GET", `/api/acoes-corretivas/${acao.id}`, 200);

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);

        // Confere
        expect(resposta.hipoteses).toEqual([expect.objectContaining(HIPOTESE_COMPLETA)]);
        expect(resposta.acoesCorretivas).toEqual([
            {
                id: acao.id,
                codigo: daAcao.codigo,
                estado: "ABERTO",
                descricao: daAcao.descricao,
                prazo: daAcao.prazo,
                planoAprovado: true,
                instrucoesVerificacao: daAcao.instrucoesVerificacao,
                aprovador: { id: aprovador.usuario.id, nome: aprovador.usuario.nome, apelido: null, foto: null },
                verificacao: null,
            },
        ]);
    });

    it("traz a verificação que nasceu ao finalizar a ação, ainda sem resultado", async () => {
        // Prepara
        const { editor, acao, investigacao } = await levarAcaoCorretivaAte("FECHADO");
        const nc = await chamar(editor, "GET", `/api/nc/${investigacao.naoConformidadeId}`, 200);
        const [daNC] = nc.filhos.verificacoes;

        // Chama
        const resposta = await chamar(editor, "GET", `/api/investigacoes/${investigacao.id}`, 200);

        // Confere
        expect(resposta.acoesCorretivas).toEqual([
            expect.objectContaining({
                id: acao.id,
                estado: "FECHADO",
                verificacao: { id: daNC.id, codigo: daNC.codigo, estado: "ABERTO", resultado: null },
            }),
        ]);
    });
});
