import { describe, expect, it } from "vitest";
import {
    type Cenario,
    chamar,
    diaDaquiA,
    ncAbertaSemAprovador,
    ncPublicada,
    pausarNoMeio,
    perfisDeFora,
    statusDe,
} from "../../testes/cenarios.js";
import { loginComo } from "../../testes/fabricas.js";
import { levarContencaoAte } from "../../testes/levar-ate/contencao.js";
import { prisma } from "../prisma/cliente.js";
import { registroRepository } from "../registro/registro.repository.js";
import { atribuicaoRepository } from "./atribuicao.repository.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

// A conferência lê a tabela direto, sem depender da rota de listar (T09) que ela própria testa
async function aprovadoresDe(registroId: string) {
    const atribuicoes = await prisma.atribuicao.findMany({ where: { registroId, funcao: "APROVADOR" } });
    return atribuicoes.map((atribuicao) => atribuicao.usuarioId);
}

describe("PUT /registros/:id/aprovador", () => {
    // As duas leem o aprovador atual e tentam apagá-lo; sem a trava da linha do item, a segunda não achava a linha e
    // respondia 500 (B36). A pausa vem depois de a primeira ler o aprovador e antes de apagá-lo
    it("duas trocas de aprovador ao mesmo tempo: a segunda espera e troca de novo, sem 500 (B36)", async () => {
        // Prepara
        const { gerente, qa, nc } = await ncPublicada();
        const pausa = pausarNoMeio(atribuicaoRepository, "removerAtribuicao", () =>
            statusDe(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, { usuarioId: gerente.usuario.id }),
        );

        // Chama
        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere: a segunda chegou depois e venceu; um aprovador só
        expect(await pausa.outra()).toBe(200);
        expect(await aprovadoresDe(nc.id)).toEqual([gerente.usuario.id]);
    });

    it("o gerente define o aprovador", async () => {
        // Prepara (o ncPublicada já define o aprovador pelo gerente)
        const { aprovador, nc } = await ncPublicada();

        // Confere
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });

    it("devolve a atribuição gravada, e só ela", async () => {
        // Prepara
        const { gerente, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toEqual({
            registroId: nc.id,
            usuarioId: qa.usuario.id,
            funcao: "APROVADOR",
            atribuidoPorId: gerente.usuario.id,
            atribuidoEm: expect.any(String),
        });
    });

    it("um APROVADOR que não é gerente também define (RN-18)", async () => {
        // Prepara
        const { aprovador, qa, nc } = await ncPublicada();

        // Chama
        await chamar(aprovador, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(nc.id)).toEqual([qa.usuario.id]);
    });

    it("trocar o aprovador substitui o anterior: um aprovador por item", async () => {
        // Prepara
        const { gerente, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toMatchObject({ registroId: nc.id, usuarioId: qa.usuario.id, funcao: "APROVADOR" });
        expect(await aprovadoresDe(nc.id)).toEqual([qa.usuario.id]);
    });

    // Q23 (B2): o EDITOR define o aprovador dos itens em que é colaborador; quem cria é colaborador
    it("o EDITOR colaborador define o aprovador, com a auditoria em nome dele (Q23)", async () => {
        // Prepara (o editor criou a NC)
        const { editor, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "PUT", `/api/registros/${nc.id}/aprovador`, 200, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toMatchObject({ usuarioId: qa.usuario.id, atribuidoPorId: editor.usuario.id });
        expect(await aprovadoresDe(nc.id)).toEqual([qa.usuario.id]);
        const auditoria = await prisma.auditoria.findFirst({
            where: { entidadeId: nc.id, acao: "DEFINIR_APROVADOR" },
            orderBy: { id: "desc" },
        });
        expect(auditoria?.usuarioId).toBe(editor.usuario.id);
    });

    it("o EDITOR colaborador define o aprovador de um filho em rascunho (Q23)", async () => {
        // Prepara (o editor criou a contenção)
        const { editor, qa, contencao } = await levarContencaoAte("RASCUNHO");

        // Chama
        await chamar(editor, "PUT", `/api/registros/${contencao.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(contencao.id)).toEqual([qa.usuario.id]);
    });

    it("recusa o EDITOR que não é colaborador do item (403, Q23)", async () => {
        // Prepara (a NC é do qa; o editor não trabalha nela)
        const editor = await loginComo("editor");
        const qa = await loginComo("qa");
        const nc = await ncAbertaSemAprovador(qa, "Rebarba no furo da tampa");

        // Chama
        const resposta = await chamar(editor, "PUT", `/api/registros/${nc.id}/aprovador`, 403, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toEqual({ mensagem: "Você não tem permissões suficientes para gerenciar aprovadores." });
        expect(await aprovadoresDe(nc.id)).toEqual([]);
    });

    it("a regra vale por item: colaborador da NC não define o aprovador do filho criado por outro (403, Q23)", async () => {
        // Prepara (o gerente cria a contenção; o editor é colaborador só da NC)
        const { editor, gerente, aprovador, qa, nc } = await ncPublicada();
        const contencao = await chamar(gerente, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Retrabalho realizado na peça com defeito, substituindo a vedação danificada.",
        });

        // Chama
        await chamar(editor, "PUT", `/api/registros/${contencao.id}/aprovador`, 403, { usuarioId: qa.usuario.id });

        // Confere (o filho herdou o aprovador da NC, e ele continua)
        expect(await aprovadoresDe(contencao.id)).toEqual([aprovador.usuario.id]);
    });

    it("o EDITOR colaborador escolher a si mesmo recebe 400: ele não tem o papel APROVADOR (Q23)", async () => {
        // Prepara
        const { editor, aprovador, nc } = await ncPublicada();

        // Chama
        await chamar(editor, "PUT", `/api/registros/${nc.id}/aprovador`, 400, { usuarioId: editor.usuario.id });

        // Confere
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });

    // Quem não pode definir aprovador não aprende nada com a resposta: nem se o item ou o usuário escolhido existem,
    // nem se ele é aprovador (auditoria L5). A permissão (papel ou colaboração) vem antes dessas buscas
    it.each([
        { caso: "um usuário que não existe", item: (nc: string) => nc, usuarioId: () => ID_INEXISTENTE },
        { caso: "um usuário sem o papel APROVADOR", item: (nc: string) => nc, usuarioId: (editor: string) => editor },
        { caso: "num item que não existe", item: () => ID_INEXISTENTE, usuarioId: (editor: string) => editor },
    ])("o EDITOR de fora, escolhendo $caso, também recebe 403 (L5)", async ({ item, usuarioId }) => {
        // Prepara
        const editor = await loginComo("editor");
        const qa = await loginComo("qa");
        const nc = await ncAbertaSemAprovador(qa, "Rebarba no furo da tampa");

        // Chama
        const resposta = await chamar(editor, "PUT", `/api/registros/${item(nc.id)}/aprovador`, 403, {
            usuarioId: usuarioId(editor.usuario.id),
        });

        // Confere
        expect(resposta).toEqual({ mensagem: "Você não tem permissões suficientes para gerenciar aprovadores." });
    });

    it.each(["admin", "visualizador", "semPapel"] as const)(
        "%s não define o aprovador, nem num item que não existe (403, L5)",
        async (perfil) => {
            // Prepara
            const fora = (await perfisDeFora())[perfil];
            const { qa, nc } = await ncPublicada();

            // Chama
            await chamar(fora, "PUT", `/api/registros/${nc.id}/aprovador`, 403, { usuarioId: qa.usuario.id });
            await chamar(fora, "PUT", `/api/registros/${ID_INEXISTENTE}/aprovador`, 403, { usuarioId: qa.usuario.id });
        },
    );

    // A conferência da colaboração vem depois da trava do item: uma remoção no meio espera, e o PUT vê o editor já
    // fora. Com a conferência antes da trava, o PUT dava 200 com quem já não trabalha no item (A7)
    it("o editor removido dos colaboradores no meio do PUT recebe 403 (A7, Q23)", async () => {
        // Prepara (o qa entra antes: o item não fica sem colaborador, RN-12)
        const { editor, gerente, aprovador, qa, nc } = await ncPublicada();
        await chamar(gerente, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });
        const pausa = pausarNoMeio(registroRepository, "travar", () =>
            statusDe(gerente, "DELETE", `/api/registros/${nc.id}/colaboradores`, {
                colaboradores: [editor.usuario.id],
            }),
        );

        // Chama
        await chamar(editor, "PUT", `/api/registros/${nc.id}/aprovador`, 403, { usuarioId: qa.usuario.id });

        // Confere
        expect(await pausa.outra()).toBe(200);
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });

    it("com o item em aprovação, quem não é gerente recebe 403 antes de saber se o usuário existe (L5, RN-47)", async () => {
        // Prepara (o aprovador é APROVADOR, mas não GERENTE: em aprovação, não pode trocar)
        const { aprovador, contencao } = await levarContencaoAte("EM_APROVACAO");

        // Chama
        const resposta = await chamar(aprovador, "PUT", `/api/registros/${contencao.id}/aprovador`, 403, {
            usuarioId: ID_INEXISTENTE,
        });

        // Confere
        expect(resposta).toEqual({ mensagem: "Com o item em aprovação, só o gerente troca o aprovador." });
    });

    it("recusa escolher quem não tem papel APROVADOR (RN-18)", async () => {
        // Prepara
        const { editor, gerente, aprovador, nc } = await ncPublicada();

        // Chama
        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 400, { usuarioId: editor.usuario.id });

        // Confere
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });

    it("responde 404 quando o item não existe", async () => {
        const { gerente, aprovador } = await ncPublicada();

        await chamar(gerente, "PUT", `/api/registros/${ID_INEXISTENTE}/aprovador`, 404, {
            usuarioId: aprovador.usuario.id,
        });
    });

    it("responde 404 quando o usuário escolhido não existe", async () => {
        const { gerente, nc } = await ncPublicada();

        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 404, { usuarioId: ID_INEXISTENTE });
    });

    // Inativar não tira os papéis: sem esta recusa, a trava da RN-43 se contornava em dois passos (inativar quem não
    // aprova nada, depois designá-lo), e o item ficava com um aprovador que não entra no sistema
    it("recusa escolher uma pessoa inativa, mesmo com o papel APROVADOR (B28, RN-43)", async () => {
        // Prepara (o qa é APROVADOR e não aprova nada: inativar passa pela trava)
        const { gerente, aprovador, qa, nc } = await ncPublicada();
        const { admin } = await perfisDeFora();
        await chamar(admin, "POST", `/api/usuarios/${qa.usuario.id}/inativar`, 200);

        // Chama
        const resposta = await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 409, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta).toEqual({ mensagem: "Esta pessoa está inativa: escolha outra." });
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });
});

// Cada filho com portão criado pelo usuário: devolve o id. A ação corretiva precisa de uma investigação aberta (RN-49).
// A Classificação, sem portão (Q22), nasce sem aprovador: classificacao.routes.test.ts
const FILHOS: { tipo: string; criar: (cenario: Cenario) => Promise<string> }[] = [
    {
        tipo: "Contenção",
        criar: async ({ editor, nc }) =>
            (
                await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
                    descricao: "Retrabalho realizado na peça com defeito, substituindo a vedação danificada.",
                })
            ).id,
    },
    {
        tipo: "Investigação",
        criar: async ({ editor, nc }) =>
            (
                await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
                    realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
                })
            ).id,
    },
    {
        tipo: "Ação corretiva",
        criar: async ({ editor, nc }) => {
            const investigacao = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
                realProblema: "Vedação da bomba hidráulica com desgaste prematuro.",
            });
            await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/publicar`, 200);
            return (
                await chamar(editor, "POST", `/api/nc/${nc.id}/acoes-corretivas`, 201, {
                    investigacaoId: investigacao.id,
                })
            ).id;
        },
    },
];

// O filho nasce com o aprovador da NC, para o colaborador não ficar travado na hora de enviar (B13, RN-46)
describe("Criação de um filho da NC", () => {
    it.each(FILHOS)("$tipo nasce com o aprovador da NC (B13, RN-46)", async ({ criar }) => {
        // Prepara
        const cenario = await ncPublicada();

        // Chama
        const filhoId = await criar(cenario);

        // Confere
        expect(await aprovadoresDe(filhoId)).toEqual([cenario.aprovador.usuario.id]);
    });

    it.each(FILHOS)("$tipo nasce sem aprovador quando a NC não tem um (RN-46)", async ({ criar }) => {
        // Prepara: uma NC aberta, ainda sem aprovador
        const cenario = await ncPublicada();
        const nc = await ncAbertaSemAprovador(cenario.editor, "NC ainda sem aprovador");

        // Chama
        const filhoId = await criar({ ...cenario, nc });

        // Confere
        expect(await aprovadoresDe(filhoId)).toEqual([]);
    });

    // Q22: quem cria é responsável, e o responsável não aprova; o filho fica sem aprovador, e alguém define outro
    it.each(FILHOS)("$tipo criado pelo aprovador da NC nasce sem aprovador (Q22)", async ({ criar }) => {
        // Prepara: o qa (EDITOR e APROVADOR) passa a aprovar a NC
        const cenario = await ncPublicada();
        const { gerente, qa, nc } = cenario;
        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Chama
        const filhoId = await criar({ ...cenario, editor: qa, gerente: qa });

        // Confere
        expect(await aprovadoresDe(filhoId)).toEqual([]);
        expect(
            (await prisma.atribuicao.findMany({ where: { registroId: filhoId, funcao: "COLABORADOR" } })).map(
                (a) => a.usuarioId,
            ),
        ).toEqual([qa.usuario.id]);
    });
});

describe("POST /registros/:id/colaboradores", () => {
    it("recusa mais de 50 colaboradores numa requisição, antes de consultar o banco (L4)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const ids = Array.from({ length: 51 }, (_, i) => `00000000-0000-7000-8000-${String(i).padStart(12, "0")}`);

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 400, {
            colaboradores: ids,
        });

        // Confere: erro de campo; com 50, a validação passaria e o service responderia que os usuários não existem
        expect(resposta).toMatchObject({
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/colaboradores" })]),
        });
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 404, { colaboradores: ids.slice(0, 50) });
    });

    it("um EDITOR que não está no item adiciona colaborador (RN-18, auto-organização)", async () => {
        // Prepara (o qa não é colaborador nem aprovador da NC)
        const { gerente, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(qa, "POST", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [gerente.usuario.id],
        });

        // Confere
        expect(resposta).toMatchObject({
            adicionados: [{ usuarioId: gerente.usuario.id, funcao: "COLABORADOR", atribuidoPorId: qa.usuario.id }],
            jaEramColaboradores: [],
        });
    });

    it("responde 404 quando um dos usuários não existe, e não adiciona nenhum (B16)", async () => {
        // Prepara: um usuário que existe e um que não
        const { editor, gerente, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 404, {
            colaboradores: [gerente.usuario.id, ID_INEXISTENTE],
        });

        // Confere: nem o que existe entrou (tudo ou nada)
        expect(resposta.mensagem).toEqual(expect.any(String));
        const colaboradores = await prisma.atribuicao.findMany({ where: { registroId: nc.id, funcao: "COLABORADOR" } });
        expect(colaboradores.map((atribuicao) => atribuicao.usuarioId)).toEqual([editor.usuario.id]);
    });

    it("recusa quando um dos usuários está inativo, e não adiciona nenhum (B28)", async () => {
        // Prepara: um usuário ativo e um inativo
        const { editor, gerente, qa, nc } = await ncPublicada();
        const { admin } = await perfisDeFora();
        await chamar(admin, "POST", `/api/usuarios/${qa.usuario.id}/inativar`, 200);

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 409, {
            colaboradores: [gerente.usuario.id, qa.usuario.id],
        });

        // Confere: nem o ativo entrou (tudo ou nada, como no B16)
        expect(resposta).toEqual({ mensagem: "Uma das pessoas a ser atribuída está inativa: escolha outra." });
        const colaboradores = await prisma.atribuicao.findMany({ where: { registroId: nc.id, funcao: "COLABORADOR" } });
        expect(colaboradores.map((atribuicao) => atribuicao.usuarioId)).toEqual([editor.usuario.id]);
    });

    it("quem já é colaborador não entra de novo", async () => {
        // Prepara (quem cria a NC já é colaborador)
        const { editor, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [editor.usuario.id],
        });

        // Confere
        expect(resposta).toEqual({ adicionados: [], jaEramColaboradores: [editor.usuario.id] });
    });

    it("o mesmo id repetido na lista entra uma vez só", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id, qa.usuario.id],
        });

        // Confere
        expect(resposta.adicionados).toHaveLength(1);
    });

    it("recusa a lista vazia", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 400, {
            colaboradores: [],
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/colaboradores" })]),
        });
    });

    it("recusa quem não tem papel EDITOR nem GERENTE (403)", async () => {
        // Prepara
        const { qa, nc } = await ncPublicada();
        const { visualizador } = await perfisDeFora();

        // Chama
        await chamar(visualizador, "POST", `/api/registros/${nc.id}/colaboradores`, 403, {
            colaboradores: [qa.usuario.id],
        });
    });
});

describe("DELETE /registros/:id/colaboradores", () => {
    // Cada remoção conta os colaboradores (2) e apaga o seu: sem a trava da linha do item, o item ficava sem nenhum
    // (B34). A pausa vem depois da contagem da primeira e antes de ela apagar
    it("remover dois colaboradores diferentes ao mesmo tempo: a segunda espera e é recusada (RN-12, B34)", async () => {
        // Prepara: o editor (que criou) e o qa
        const { editor, gerente, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });
        const pausa = pausarNoMeio(atribuicaoRepository, "removerAtribuicao", () =>
            statusDe(gerente, "DELETE", `/api/registros/${nc.id}/colaboradores`, { colaboradores: [qa.usuario.id] }),
        );

        // Chama
        await chamar(gerente, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [editor.usuario.id],
        });

        // Confere: sobra um colaborador
        expect(await pausa.outra()).toBe(409);
        expect(await prisma.atribuicao.count({ where: { registroId: nc.id, funcao: "COLABORADOR" } })).toBe(1);
    });

    it("a remoção fica na auditoria como REMOVER_COLABORADORES, o par do ADICIONAR_COLABORADORES", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama
        await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id],
        });

        // Confere
        expect(
            await prisma.auditoria.findMany({ where: { entidadeId: nc.id, acao: "REMOVER_COLABORADORES" } }),
        ).toMatchObject([{ usuarioId: editor.usuario.id }]);
    });

    it("remove um colaborador quando sobra outro", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama
        const resposta = await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id],
        });

        // Confere
        expect(resposta).toMatchObject({ removidos: [{ usuarioId: qa.usuario.id }], naoEramColaboradores: [] });
    });

    it("recusa remover o último colaborador (RN-12)", async () => {
        // Prepara (o editor, que criou a NC, é o único colaborador)
        const { editor, nc } = await ncPublicada();

        // Chama
        await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 409, {
            colaboradores: [editor.usuario.id],
        });
    });

    it("o gerente também remove, sem estar no item (RN-18)", async () => {
        // Prepara
        const { editor, gerente, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama
        const resposta = await chamar(gerente, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id],
        });

        // Confere
        expect(resposta).toMatchObject({ removidos: [{ usuarioId: qa.usuario.id }] });
    });

    it("recusa remover o último colaborador mesmo com o id repetido na lista (RN-12)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama
        await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 409, {
            colaboradores: [editor.usuario.id, editor.usuario.id],
        });
    });

    it("recusa remover todos de uma vez (RN-12)", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama
        await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 409, {
            colaboradores: [editor.usuario.id, qa.usuario.id],
        });

        // Confere (nada foi removido: a transação desfez tudo)
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [editor.usuario.id, qa.usuario.id],
        });
        expect(resposta.jaEramColaboradores).toEqual([editor.usuario.id, qa.usuario.id]);
    });

    it("quem não é colaborador volta em naoEramColaboradores", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id],
        });

        // Confere
        expect(resposta).toEqual({ removidos: [], naoEramColaboradores: [qa.usuario.id] });
    });

    it("recusa quem não tem papel EDITOR nem GERENTE (403)", async () => {
        // Prepara
        const { editor, qa, nc } = await ncPublicada();
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });
        const { visualizador } = await perfisDeFora();

        // Chama
        await chamar(visualizador, "DELETE", `/api/registros/${nc.id}/colaboradores`, 403, {
            colaboradores: [qa.usuario.id],
        });
    });
});

// Atribuições só mudam com o item em rascunho ou aberto. Em aprovação, só o GERENTE troca o aprovador (férias, saída
// da empresa); fechado ou cancelado, nada muda (B17, RN-47). Estado errado → 409; pessoa errada → 403
describe("Atribuições conforme o estado do item (RN-47)", () => {
    const congelados = ["EM_APROVACAO", "FECHADO", "CANCELADO"] as const;
    const definitivos = ["FECHADO", "CANCELADO"] as const;

    it.each(congelados)("%s recusa adicionar e remover colaboradores (B17)", async (estado) => {
        // Prepara
        const { editor, gerente, contencao } = await levarContencaoAte(estado);
        const corpo = { colaboradores: [gerente.usuario.id] };

        // Chama
        const adicionar = await chamar(editor, "POST", `/api/registros/${contencao.id}/colaboradores`, 409, corpo);
        const remover = await chamar(editor, "DELETE", `/api/registros/${contencao.id}/colaboradores`, 409, corpo);

        // Confere
        expect(adicionar.mensagem).toContain("rascunho ou aberto");
        expect(remover.mensagem).toContain("rascunho ou aberto");
    });

    it.each(definitivos)("%s recusa trocar o aprovador, mesmo para o gerente (B17)", async (estado) => {
        // Prepara
        const { gerente, qa, contencao } = await levarContencaoAte(estado);

        // Chama
        await chamar(gerente, "PUT", `/api/registros/${contencao.id}/aprovador`, 409, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(contencao.id)).not.toContain(qa.usuario.id);
    });

    it.each(definitivos)("%s recusa o EDITOR colaborador trocar o aprovador (409, Q23)", async (estado) => {
        // Prepara
        const { editor, qa, contencao } = await levarContencaoAte(estado);

        // Chama
        await chamar(editor, "PUT", `/api/registros/${contencao.id}/aprovador`, 409, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(contencao.id)).not.toContain(qa.usuario.id);
    });

    it("EM_APROVACAO: o EDITOR colaborador recebe 403; depois de retirar, define (Q23, RN-48)", async () => {
        // Prepara
        const { editor, qa, contencao } = await levarContencaoAte("EM_APROVACAO");

        // Chama
        const recusa = await chamar(editor, "PUT", `/api/registros/${contencao.id}/aprovador`, 403, {
            usuarioId: qa.usuario.id,
        });
        await chamar(editor, "POST", `/api/contencoes/${contencao.id}/retirar`, 200);
        await chamar(editor, "PUT", `/api/registros/${contencao.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere
        expect(recusa).toEqual({ mensagem: "Com o item em aprovação, só o gerente troca o aprovador." });
        expect(await aprovadoresDe(contencao.id)).toEqual([qa.usuario.id]);
    });

    it("EM_APROVACAO: só o gerente troca o aprovador (B17, RN-47)", async () => {
        // Prepara
        const { aprovador, gerente, qa, contencao } = await levarContencaoAte("EM_APROVACAO");

        // Chama: um APROVADOR que não é gerente é recusado; o gerente consegue
        await chamar(aprovador, "PUT", `/api/registros/${contencao.id}/aprovador`, 403, { usuarioId: qa.usuario.id });
        await chamar(gerente, "PUT", `/api/registros/${contencao.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(contencao.id)).toEqual([qa.usuario.id]);
    });
});

// T09: quem está no item, com o nome, para a T-06 e a página do item mostrarem
describe("GET /registros/:id/atribuicoes", () => {
    it("lista as pessoas do item, com o nome e as funções; o visualizador também vê", async () => {
        // Prepara: o editor criou (colaborador) e o gerente definiu o aprovador
        const { editor, aprovador, nc } = await ncPublicada();
        const { visualizador } = await perfisDeFora();

        // Chama
        const resposta = await chamar(visualizador, "GET", `/api/registros/${nc.id}/atribuicoes`, 200);

        // Confere
        expect(resposta.proximoCursor).toBeNull();
        expect(resposta.itensDaPagina).toHaveLength(2);
        expect(resposta.itensDaPagina).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: editor.usuario.id,
                    nome: "editor",
                    ativo: true,
                    funcoes: [expect.objectContaining({ funcao: "COLABORADOR" })],
                }),
                expect.objectContaining({
                    id: aprovador.usuario.id,
                    funcoes: [expect.objectContaining({ funcao: "APROVADOR" })],
                }),
            ]),
        );
    });

    it("pagina pelo id da pessoa: a segunda página continua de onde a primeira parou", async () => {
        const { editor, nc } = await ncPublicada();

        const primeira = await chamar(editor, "GET", `/api/registros/${nc.id}/atribuicoes?limit=1`, 200);
        const segunda = await chamar(
            editor,
            "GET",
            `/api/registros/${nc.id}/atribuicoes?limit=1&cursor=${primeira.proximoCursor}`,
            200,
        );

        expect(primeira.itensDaPagina).toHaveLength(1);
        expect(segunda.itensDaPagina).toHaveLength(1);
        expect(segunda.proximoCursor).toBeNull();
        expect(segunda.itensDaPagina[0].id).not.toBe(primeira.itensDaPagina[0].id);
    });

    it("a pessoa inativa continua na lista, marcada como inativa (é histórico)", async () => {
        const { editor, nc } = await ncPublicada();
        await prisma.usuario.update({ where: { id: editor.usuario.id }, data: { desativadoEm: new Date() } });
        const { visualizador } = await perfisDeFora();

        const resposta = await chamar(visualizador, "GET", `/api/registros/${nc.id}/atribuicoes`, 200);

        expect(resposta.itensDaPagina).toContainEqual(expect.objectContaining({ id: editor.usuario.id, ativo: false }));
    });

    it("vale para qualquer tipo de item: a contenção", async () => {
        const { editor, contencao } = await levarContencaoAte("ABERTO");

        const resposta = await chamar(editor, "GET", `/api/registros/${contencao.id}/atribuicoes`, 200);

        expect(resposta.itensDaPagina).toContainEqual(expect.objectContaining({ id: editor.usuario.id }));
    });

    it("responde 404 quando o item não existe", async () => {
        const { visualizador } = await perfisDeFora();

        // A mensagem do service (sem a rota, o Fastify também daria 404, com outra mensagem)
        const resposta = await chamar(visualizador, "GET", `/api/registros/${ID_INEXISTENTE}/atribuicoes`, 404);

        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });

    it("responde 403 a quem não tem papel", async () => {
        const { nc } = await ncPublicada();
        const { semPapel } = await perfisDeFora();

        expect(await statusDe(semPapel, "GET", `/api/registros/${nc.id}/atribuicoes`)).toBe(403);
    });
});

// Q22: quem é responsável pelo item não o aprova, e quem o aprova não é responsável por ele. Sem exceção. E quem criou
// nunca aprova, nem saindo dos responsáveis (RN-27, Matthew, 2026-12-05)
describe("Responsável e aprovador excludentes (Q22)", () => {
    // A segunda trava, no banco: um caminho de código novo que esqueça a regra recebe o erro do índice, não grava
    it("o banco recusa a mesma pessoa nas duas funções do mesmo item (índice único)", async () => {
        // Prepara: o aprovador da NC
        const { aprovador, nc } = await ncPublicada();

        // Chama e confere: direto no banco, por fora dos services
        await expect(
            prisma.atribuicao.create({
                data: {
                    registroId: nc.id,
                    usuarioId: aprovador.usuario.id,
                    atribuidoPorId: aprovador.usuario.id,
                    funcao: "COLABORADOR",
                },
            }),
        ).rejects.toMatchObject({ code: "P2002" });
    });

    const colaboradoresDe = async (registroId: string) =>
        (await prisma.atribuicao.findMany({ where: { registroId, funcao: "COLABORADOR" } })).map((a) => a.usuarioId);

    it("definir como aprovador um responsável dá 409, e o aprovador continua o mesmo", async () => {
        // Prepara
        const { gerente, aprovador, qa, nc } = await ncPublicada();
        await chamar(gerente, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama
        const resposta = await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 409, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta.mensagem).toContain("precisa sair dos responsáveis");
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
    });

    it("o EDITOR responsável também não escolhe outro responsável (409, Q23)", async () => {
        // Prepara
        const { editor, gerente, qa, nc } = await ncPublicada();
        await chamar(gerente, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Chama e confere
        await chamar(editor, "PUT", `/api/registros/${nc.id}/aprovador`, 409, { usuarioId: qa.usuario.id });
    });

    it("quem criou não se define aprovador nem depois de sair dos responsáveis (RN-27)", async () => {
        // Prepara (o qa cria: é o único responsável)
        const editor = await loginComo("editor");
        const qa = await loginComo("qa");
        const nc = await ncAbertaSemAprovador(qa, "Rebarba no furo da tampa");

        // Chama: recusado; inclui outra pessoa, sai dos responsáveis e assume
        await chamar(qa, "PUT", `/api/registros/${nc.id}/aprovador`, 409, { usuarioId: qa.usuario.id });
        await chamar(qa, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [editor.usuario.id] });
        await chamar(qa, "DELETE", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });
        const resposta = await chamar(qa, "PUT", `/api/registros/${nc.id}/aprovador`, 409, {
            usuarioId: qa.usuario.id,
        });

        // Confere
        expect(resposta.mensagem).toContain("criou este item");
        expect(await aprovadoresDe(nc.id)).toEqual([]);
        expect(await colaboradoresDe(nc.id)).toEqual([editor.usuario.id]);
    });

    it("em aprovação, nem o gerente troca o aprovador para um responsável (409)", async () => {
        // Prepara (o qa entra nos responsáveis com a contenção aberta; depois ela é enviada)
        const { editor, gerente, aprovador, qa, contencao } = await levarContencaoAte("ABERTO");
        await chamar(gerente, "POST", `/api/registros/${contencao.id}/colaboradores`, 200, {
            colaboradores: [qa.usuario.id],
        });
        await chamar(editor, "PATCH", `/api/contencoes/${contencao.id}`, 200, {
            executadaEm: diaDaquiA(-1),
            disposicao: "CORRIGIDO",
        });
        await chamar(editor, "POST", `/api/contencoes/${contencao.id}/submeter`, 200);

        // Chama
        await chamar(gerente, "PUT", `/api/registros/${contencao.id}/aprovador`, 409, { usuarioId: qa.usuario.id });

        // Confere
        expect(await aprovadoresDe(contencao.id)).toEqual([aprovador.usuario.id]);
    });

    it("incluir o aprovador como responsável dá 409, e ninguém da lista entra", async () => {
        // Prepara
        const { editor, aprovador, qa, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 409, {
            colaboradores: [qa.usuario.id, aprovador.usuario.id],
        });

        // Confere
        expect(resposta.mensagem).toContain("aprova este item");
        expect(await colaboradoresDe(nc.id)).toEqual([editor.usuario.id]);
    });

    // As duas conferências vêm depois da trava do item: a outra requisição espera e vê o que a primeira gravou (A7)
    it("corrida: definir o aprovador enquanto o incluem nos responsáveis; a segunda dá 409", async () => {
        // Prepara
        const { editor, gerente, qa, nc } = await ncPublicada();
        const pausa = pausarNoMeio(atribuicaoRepository, "inserirAtribuicao", () =>
            statusDe(editor, "POST", `/api/registros/${nc.id}/colaboradores`, { colaboradores: [qa.usuario.id] }),
        );

        // Chama
        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: qa.usuario.id });

        // Confere
        expect(await pausa.outra()).toBe(409);
        expect(await aprovadoresDe(nc.id)).toEqual([qa.usuario.id]);
        expect(await colaboradoresDe(nc.id)).not.toContain(qa.usuario.id);
    });

    it("corrida: incluir nos responsáveis enquanto o definem aprovador; a segunda dá 409", async () => {
        // Prepara
        const { editor, gerente, aprovador, qa, nc } = await ncPublicada();
        const pausa = pausarNoMeio(atribuicaoRepository, "inserirAtribuicao", () =>
            statusDe(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, { usuarioId: qa.usuario.id }),
        );

        // Chama
        await chamar(editor, "POST", `/api/registros/${nc.id}/colaboradores`, 200, { colaboradores: [qa.usuario.id] });

        // Confere
        expect(await pausa.outra()).toBe(409);
        expect(await aprovadoresDe(nc.id)).toEqual([aprovador.usuario.id]);
        expect(await colaboradoresDe(nc.id)).toContain(qa.usuario.id);
    });
});
