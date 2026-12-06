import { describe, expect, it } from "vitest";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import {
    chamar,
    concluirVerificacao,
    diaDaquiA,
    executarAcao,
    ncAbertaSemAprovador,
    ncProntaParaFechar,
    ncPublicada,
    perfisDeFora,
} from "../../testes/cenarios.js";
import { loginComo } from "../../testes/fabricas.js";
import { levarAcaoCorretivaAte } from "../../testes/levar-ate/acao-corretiva.js";
import { levarVerificacaoAte } from "../../testes/levar-ate/verificacao.js";
import { paraItem } from "./pendencia.repository.js";

type Quem = Awaited<ReturnType<typeof loginComo>>;
type Pendencia = {
    tipo: string;
    registro: { id: string; tipo: string };
    nc: { id: string };
    motivo: string | null;
    prazo: string | null;
    situacaoDoPrazo: string | null;
    texto: string | null;
    atualizadoEm: string;
};

const pendencias = async (quem: Quem): Promise<{ itens: Pendencia[]; cortada: boolean }> =>
    chamar(quem, "GET", "/api/pendencias", 200);
const resumo = (itens: Pendencia[]) => itens.map((p) => `${p.tipo} ${p.registro.tipo}`);

// Uma contenção da NC do cenário, enviada para aprovação: nasce com o aprovador da NC (RN-46)
async function contencaoEmAprovacao({ editor, nc }: Awaited<ReturnType<typeof ncPublicada>>) {
    const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
        descricao: "Retrabalho realizado na peça com defeito, substituindo a vedação danificada.",
    });
    await chamar(editor, "PATCH", `/api/contencoes/${contencao.id}`, 200, {
        executadaEm: "2026-09-15",
        disposicao: "CORRIGIDO",
    });
    await chamar(editor, "POST", `/api/contencoes/${contencao.id}/publicar`, 200);
    await chamar(editor, "POST", `/api/contencoes/${contencao.id}/submeter`, 200);
    return contencao;
}

describe("GET /pendencias", () => {
    it("o aprovador designado vê o Aprovar, com a NC do item; quem preenche, não", async () => {
        // Prepara
        const cenario = await ncPublicada();
        const contencao = await contencaoEmAprovacao(cenario);

        // Chama
        const { itens, cortada } = await pendencias(cenario.aprovador);

        // Confere
        expect(itens).toEqual([
            {
                tipo: "APROVAR",
                registro: {
                    id: contencao.id,
                    tipo: "CONTENCAO",
                    codigo: expect.stringMatching(/^CT-\d{4}-0001$/),
                    estado: "EM_APROVACAO",
                },
                nc: {
                    id: cenario.nc.id,
                    codigo: expect.stringMatching(/^NC-\d{4}-0001$/),
                    titulo: "Vazamento de óleo na linha 2",
                },
                motivo: null,
                prazo: null,
                situacaoDoPrazo: null,
                texto: "Retrabalho realizado na peça com defeito, substituindo a vedação danificada.",
                atualizadoEm: expect.any(String),
                responsaveis: [
                    { id: cenario.editor.usuario.id, nome: cenario.editor.usuario.nome, apelido: null, foto: null },
                ],
            },
        ]);
        expect(cortada).toBe(false);
        expect(resumo((await pendencias(cenario.editor)).itens)).not.toContain("APROVAR CONTENCAO");
    });

    it("o item reprovado volta para quem preenche como Corrigir, com o motivo; reenviado, sai da lista", async () => {
        // Prepara
        const cenario = await ncPublicada();
        const contencao = await contencaoEmAprovacao(cenario);
        await chamar(cenario.aprovador, "POST", `/api/contencoes/${contencao.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "Falta a foto da peça retrabalhada.",
        });

        // Chama e confere
        const corrigir = (await pendencias(cenario.editor)).itens.filter((p) => p.tipo === "CORRIGIR");
        expect(corrigir).toMatchObject([
            { registro: { id: contencao.id }, motivo: "Falta a foto da peça retrabalhada." },
        ]);

        // Reenviado, o item está em aprovação: não há mais o que corrigir
        await chamar(cenario.editor, "POST", `/api/contencoes/${contencao.id}/submeter`, 200);
        expect(resumo((await pendencias(cenario.editor)).itens)).not.toContain("CORRIGIR CONTENCAO");
    });

    it("a ação com o plano aprovado depois de uma reprovação está aberta, mas não tem o que corrigir", async () => {
        // Prepara: o plano reprovado, corrigido, reenviado e aprovado; a ação volta a ABERTO (um só portão)
        const { editor, aprovador, acao } = await levarAcaoCorretivaAte("EM_APROVACAO");
        await chamar(aprovador, "POST", `/api/acoes-corretivas/${acao.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "O prazo é curto demais.",
        });
        expect(resumo((await pendencias(editor)).itens)).toContain("CORRIGIR ACAO_CORRETIVA");
        await chamar(editor, "POST", `/api/acoes-corretivas/${acao.id}/submeter`, 200);
        await chamar(aprovador, "POST", `/api/acoes-corretivas/${acao.id}/decidir`, 200, { decisao: "APROVADO" });

        // Chama e confere: vale a última decisão, a aprovação
        expect(resumo((await pendencias(editor)).itens)).not.toContain("CORRIGIR ACAO_CORRETIVA");
    });

    it("o plano reprovado não é Executar, e a NC com a investigação aberta não é Submeter para fechamento", async () => {
        // Prepara
        const { editor, aprovador, acao } = await levarAcaoCorretivaAte("EM_APROVACAO");
        await chamar(aprovador, "POST", `/api/acoes-corretivas/${acao.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "O prazo é curto demais.",
        });

        // Chama e confere
        expect(resumo((await pendencias(editor)).itens)).toEqual(["CORRIGIR ACAO_CORRETIVA"]);
    });

    it("o rascunho de quem colabora aparece como Continuar rascunho; a NC dele é ela mesma", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const nc = await chamar(editor, "POST", "/api/nc", 201, { titulo: "Rascunho de teste" });

        // Chama
        const { itens } = await pendencias(editor);

        // Confere
        expect(itens).toEqual([
            {
                tipo: "CONTINUAR_RASCUNHO",
                registro: { id: nc.id, tipo: "NAO_CONFORMIDADE", codigo: null, estado: "RASCUNHO" },
                nc: { id: nc.id, codigo: null, titulo: "Rascunho de teste" },
                motivo: null,
                prazo: null,
                situacaoDoPrazo: null,
                texto: "Rascunho de teste",
                atualizadoEm: expect.any(String),
                responsaveis: [{ id: editor.usuario.id, nome: editor.usuario.nome, apelido: null, foto: null }],
            },
        ]);
        expect((await pendencias(await loginComo("qa"))).itens).toEqual([]);
    });

    it("o item publicado sem aprovador vai para a triagem de quem pode definir o aprovador (RN-46)", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const aprovador = await loginComo("aprovador");
        const nc = await ncAbertaSemAprovador(editor, "Sem aprovador");

        // Chama e confere: o aprovador vê; o editor, que não define aprovador, não
        expect((await pendencias(aprovador)).itens).toMatchObject([{ tipo: "TRIAGEM", registro: { id: nc.id } }]);
        expect(resumo((await pendencias(editor)).itens)).not.toContain("TRIAGEM NAO_CONFORMIDADE");

        // Com o aprovador definido, sai da triagem
        await chamar(aprovador, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: aprovador.usuario.id });
        expect((await pendencias(aprovador)).itens).toEqual([]);
    });

    it("a Verificação sem aprovador não entra na triagem: ela conclui sem aprovação", async () => {
        // Prepara
        const { gerente, verificacao } = await levarVerificacaoAte("ABERTO");
        await prisma.atribuicao.deleteMany({ where: { registroId: verificacao.id, funcao: "APROVADOR" } });

        // Chama e confere
        const { itens } = await pendencias(gerente);
        expect(itens.filter((p) => p.registro.tipo === "VERIFICACAO")).toEqual([]);
    });

    it("sai na ordem da urgência: Aprovar, Corrigir, Continuar rascunho, Triagem", async () => {
        // Prepara: o gerente aprova uma contenção, corrige outra, tem um rascunho e uma NC na triagem
        const cenario = await ncPublicada();
        const { gerente, nc } = cenario;
        await chamar(gerente, "PUT", `/api/registros/${nc.id}/aprovador`, 200, { usuarioId: gerente.usuario.id });
        await contencaoEmAprovacao(cenario);
        const reprovada = await chamar(gerente, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Peças segregadas e identificadas para retrabalho.",
        });
        await chamar(gerente, "PATCH", `/api/contencoes/${reprovada.id}`, 200, {
            executadaEm: "2026-09-15",
            disposicao: "CORRIGIDO",
        });
        await chamar(gerente, "POST", `/api/contencoes/${reprovada.id}/publicar`, 200);
        // Quem criou é responsável e não herda a aprovação (Q22): outro aprova e reprova
        await chamar(gerente, "PUT", `/api/registros/${reprovada.id}/aprovador`, 200, {
            usuarioId: cenario.qa.usuario.id,
        });
        await chamar(gerente, "POST", `/api/contencoes/${reprovada.id}/submeter`, 200);
        await chamar(cenario.qa, "POST", `/api/contencoes/${reprovada.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "Faltou a quantidade segregada.",
        });
        await chamar(gerente, "POST", "/api/nc", 201, { titulo: "Rascunho do gerente" });
        await ncAbertaSemAprovador(cenario.editor, "Na triagem");

        // Chama e confere
        expect(resumo((await pendencias(gerente)).itens)).toEqual([
            "APROVAR CONTENCAO",
            "CORRIGIR CONTENCAO",
            "CONTINUAR_RASCUNHO NAO_CONFORMIDADE",
            "TRIAGEM NAO_CONFORMIDADE",
        ]);
    });

    it("a ação com o plano aprovado é Executar, com o prazo; a NC pronta é Submeter para fechamento, por último", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { editor, acao, nc } = cenario;

        // Chama
        const { itens } = await pendencias(editor);

        // Confere: a ordem e o prazo (o do plano, daqui a 15 dias)
        expect(resumo(itens)).toEqual(["EXECUTAR ACAO_CORRETIVA", "SUBMETER_FECHAMENTO NAO_CONFORMIDADE"]);
        expect(itens[0]).toMatchObject({ registro: { id: acao.id }, nc: { id: nc.id }, situacaoDoPrazo: "EM_DIA" });
        expect(itens[0]?.prazo).toBe(`${diaDaquiA(15)}T00:00:00.000Z`);
        expect(itens[1]).toMatchObject({ registro: { id: nc.id }, prazo: null, situacaoDoPrazo: null });

        // O prazo de ontem está vencido (direto no banco: o plano aprovado não se edita, B2)
        await prisma.acaoCorretiva.update({
            where: { id: acao.id },
            data: { prazo: new Date(`${diaDaquiA(-1)}T00:00:00.000Z`) },
        });
        expect((await pendencias(editor)).itens[0]?.situacaoDoPrazo).toBe("VENCIDO");

        // Executada, a ação sai; a verificação gerada é de quem aprovou a ação, colaborador dela, e entra como Verificar
        const { verificacao } = await executarAcao(cenario);
        expect(resumo((await pendencias(editor)).itens)).toEqual(["SUBMETER_FECHAMENTO NAO_CONFORMIDADE"]);
        const verificar = (await pendencias(cenario.aprovador)).itens.filter((p) => p.tipo === "VERIFICAR");
        expect(verificar).toMatchObject([
            { registro: { id: verificacao.id, tipo: "VERIFICACAO" }, nc: { id: nc.id }, situacaoDoPrazo: "EM_DIA" },
        ]);
    });

    it("cada pendência traz o texto do item, quando ele mudou e os responsáveis (a T-03, 3.5)", async () => {
        // Prepara: a ação a executar e a NC pronta, as duas com o editor de responsável
        const cenario = await ncProntaParaFechar();
        const { editor, acao, nc } = cenario;
        const responsaveis = [{ id: editor.usuario.id, nome: editor.usuario.nome }];

        // Chama
        const { itens } = await pendencias(editor);

        // Confere: o texto principal de cada tipo (a descrição da ação, o título da NC)
        expect(itens).toMatchObject([
            {
                registro: { id: acao.id },
                texto: "Atualizar o procedimento de manutenção para especificar o material correto de vedação.",
                responsaveis,
            },
            { registro: { id: nc.id }, texto: "Vazamento de óleo na linha 2", responsaveis },
        ]);
        expect(itens.map((p) => Number.isNaN(Date.parse(p.atualizadoEm)))).toEqual([false, false]);

        // A verificação não tem texto próprio: o dela é o código da ação de onde veio
        const { verificacao } = await executarAcao(cenario);
        const [verificar] = (await pendencias(cenario.aprovador)).itens.filter((p) => p.tipo === "VERIFICAR");
        const { codigo } = await chamar(editor, "GET", `/api/acoes-corretivas/${acao.id}`, 200);
        expect(verificar).toMatchObject({ registro: { id: verificacao.id }, texto: codigo });
    });

    it("passa de 200 e corta no teto, dizendo que cortou", async () => {
        // Prepara: 201 rascunhos do editor, direto no banco (pela API levaria minutos)
        const editor = await loginComo("editor");
        for (let i = 0; i < 201; i++) {
            await prisma.registro.create({
                data: {
                    tipo: "NAO_CONFORMIDADE",
                    criadoPorId: editor.usuario.id,
                    naoConformidade: { create: { titulo: `Rascunho ${i}` } },
                    atribuicoes: {
                        create: {
                            usuarioId: editor.usuario.id,
                            funcao: "COLABORADOR",
                            atribuidoPorId: editor.usuario.id,
                        },
                    },
                },
            });
        }

        // Chama
        const { itens, cortada } = await pendencias(editor);

        // Confere
        expect(itens).toHaveLength(200);
        expect(cortada).toBe(true);
    });

    // A ação seguinte (docs/specs/acao-seguinte.md): a verificação parcialmente eficaz espera um responsável criar a
    // ação nova, com 7 dias de prazo a partir da conclusão
    it("a verificação parcialmente eficaz é Parcialmente eficaz para os responsáveis e o gerente; criada a ação, sai", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { editor, gerente, aprovador, nc } = cenario;
        const { verificacao } = await executarAcao(cenario);
        await concluirVerificacao(cenario, verificacao.id, "PARCIALMENTE_EFICAZ");
        const daAcaoSeguinte = async (quem: Quem) =>
            (await pendencias(quem)).itens.filter((p) => p.tipo === "CRIAR_ACAO_SEGUINTE");

        // Chama e confere: o responsável e o gerente veem, com o prazo de 7 dias; quem verificou, não
        const [doEditor] = await daAcaoSeguinte(editor);
        expect(doEditor).toMatchObject({
            registro: { id: verificacao.id, tipo: "VERIFICACAO" },
            nc: { id: nc.id },
            situacaoDoPrazo: "VENCENDO",
        });
        expect(doEditor?.prazo).toBe(`${diaDaquiA(7)}T00:00:00.000Z`);
        expect(await daAcaoSeguinte(gerente)).toHaveLength(1);
        expect(await daAcaoSeguinte(aprovador)).toEqual([]);

        // Criada a ação, sai para todos
        await chamar(editor, "POST", `/api/verificacoes/${verificacao.id}/acao-seguinte`, 201);
        expect(await daAcaoSeguinte(editor)).toEqual([]);
        expect(await daAcaoSeguinte(gerente)).toEqual([]);
    });

    it("a verificação parcialmente eficaz de uma NC cancelada não vira pendência", async () => {
        // Prepara
        const cenario = await ncProntaParaFechar();
        const { editor, gerente, nc } = cenario;
        const { verificacao } = await executarAcao(cenario);
        await concluirVerificacao(cenario, verificacao.id, "PARCIALMENTE_EFICAZ");
        await chamar(gerente, "POST", `/api/nc/${nc.id}/cancelar`, 200, {
            motivo: "A NC foi aberta em duplicidade com outra do mesmo lote.",
        });

        // Chama e confere
        expect((await pendencias(editor)).itens.filter((p) => p.tipo === "CRIAR_ACAO_SEGUINTE")).toEqual([]);
        expect((await pendencias(gerente)).itens.filter((p) => p.tipo === "CRIAR_ACAO_SEGUINTE")).toEqual([]);
    });

    it("a menção não vista é Mencionado, uma por NC e por último; marcar como vista a tira (4.5)", async () => {
        // Prepara: o editor menciona o aprovador duas vezes na mesma NC
        const { editor, aprovador, nc } = await ncPublicada();
        const conteudo = {
            type: "doc",
            content: [
                {
                    type: "paragraph",
                    content: [
                        { type: "text", text: "Veja " },
                        { type: "mencaoPessoa", attrs: { id: aprovador.usuario.id } },
                    ],
                },
            ],
        };
        await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo });
        await chamar(editor, "POST", `/api/nc/${nc.id}/comentarios`, 201, { conteudo });
        const mencionado = async (quem: Quem) => (await pendencias(quem)).itens.filter((p) => p.tipo === "MENCIONADO");

        // Chama e confere: uma só, a da NC, no fim da lista; o autor não ganha nenhuma
        expect((await pendencias(aprovador)).itens.at(-1)).toMatchObject({
            tipo: "MENCIONADO",
            registro: { id: nc.id, tipo: "NAO_CONFORMIDADE" },
            nc: { id: nc.id },
        });
        expect(await mencionado(aprovador)).toHaveLength(1);
        expect(await mencionado(editor)).toEqual([]);

        // Abrir o feed marca como vistas: a pendência sai
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/mencoes/vistas`, 204);
        expect(await mencionado(aprovador)).toEqual([]);
    });

    it("quem não tem a tela de pendências (só leitura, ADMIN, sem papel) recebe 403", async () => {
        // Prepara
        const { admin, visualizador, semPapel } = await perfisDeFora();

        // Chama e confere
        for (const quem of [admin, visualizador, semPapel]) {
            await chamar(quem, "GET", "/api/pendencias", 403);
        }
    });
});

describe("paraItem", () => {
    it("um Registro sem a linha do tipo dele é um erro de dados, não uma pendência sem NC", () => {
        // Chama e confere
        expect(() =>
            paraItem({
                id: "x",
                tipo: "CONTENCAO",
                codigo: null,
                estado: "ABERTO",
                atualizadoEm: new Date(),
                atribuicoes: [],
                naoConformidade: null,
                contencao: null,
                classificacao: null,
                investigacao: null,
                acaoCorretiva: null,
                verificacao: null,
            }),
        ).toThrow(/sem a linha do tipo CONTENCAO/);
    });
});
