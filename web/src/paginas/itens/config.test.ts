import { describe, expect, it } from "vitest";
import { ACAO_CORRETIVA, CLASSIFICACAO, CONTENCAO, efeitoDaConclusao, INVESTIGACAO, VERIFICACAO } from "./config";

// O item que só o corpo da ação lê; nos outros tipos, o corpo depende só da tela
const cl = { valor: null, justificativa: null };
const ct = { descricao: null, executadaEm: null, disposicao: null };
const iv = { realProblema: null, conteudo: null, causaDireta: null, causaRaiz: null };

describe("a tabela dos itens (T-07)", () => {
    it("a classificação: o vazio vai como null, e o texto sem os espaços das pontas", () => {
        expect(CLASSIFICACAO.corpo({ valor: "", justificativa: "  " }, cl)).toEqual({
            valor: null,
            justificativa: null,
        });
        expect(CLASSIFICACAO.corpo({ valor: "MAIOR", justificativa: " Afeta o cliente final " }, cl)).toEqual({
            valor: "MAIOR",
            justificativa: "Afeta o cliente final",
        });
    });

    it("a contenção: a descrição vazia fica de fora (obrigatória); a data e a disposição vão como null", () => {
        expect(CONTENCAO.corpo({ descricao: "", executadaEm: "", disposicao: "" }, ct)).toEqual({
            descricao: undefined,
            executadaEm: null,
            disposicao: null,
        });
        expect(CONTENCAO.valores({ descricao: null, executadaEm: "2026-12-04", disposicao: "CORRIGIDO" })).toEqual({
            descricao: "",
            executadaEm: "2026-12-04",
            disposicao: "CORRIGIDO",
        });
    });

    it("a investigação: o corpo sai da A3, com o método sempre (o formulário da A3 tem os testes dele)", () => {
        expect(INVESTIGACAO.corpo({}, { ...iv, conteudo: { textoLivre: "Notas" } })).toMatchObject({
            realProblema: undefined,
            metodo: "A3_SPS",
            conteudo: { textoLivre: "Notas" },
            causaDireta: null,
        });
    });

    it("só a classificação não se cancela; a verificação não tem portão nem rascunho", () => {
        expect(CLASSIFICACAO.cancelar).toBeUndefined();
        expect(CONTENCAO.cancelar).toBeDefined();
        expect(INVESTIGACAO.cancelar).toBeDefined();
        expect(VERIFICACAO.cancelar).toBeDefined();
        expect([VERIFICACAO.publicar, VERIFICACAO.submeter, VERIFICACAO.decidir, VERIFICACAO.excluirRascunho]).toEqual([
            undefined,
            undefined,
            undefined,
            undefined,
        ]);
    });

    it("a ação: antes da aprovação, edita e manda só o plano; depois, só a execução (B2)", () => {
        const tela = {
            descricao: "Trocar a broca a cada 500 furos",
            prazo: "2026-12-20",
            instrucoesVerificacao: "Medir 30 tampas",
            executadoEm: "2026-12-10",
            evidencia: "",
        };
        const antes = {
            planoAprovado: false,
            descricao: null,
            prazo: null,
            instrucoesVerificacao: null,
            executadoEm: null,
            evidencia: null,
        };
        const depois = { ...antes, planoAprovado: true };
        expect(ACAO_CORRETIVA.editaveis?.(antes)).toEqual(["descricao", "prazo", "instrucoesVerificacao"]);
        expect(ACAO_CORRETIVA.corpo(tela, antes)).toEqual({
            descricao: "Trocar a broca a cada 500 furos",
            prazo: "2026-12-20",
            instrucoesVerificacao: "Medir 30 tampas",
        });
        expect(ACAO_CORRETIVA.editaveis?.(depois)).toEqual(["executadoEm", "evidencia"]);
        expect(ACAO_CORRETIVA.corpo(tela, depois)).toEqual({ executadoEm: "2026-12-10", evidencia: null });
    });

    it("o efeito de cada resultado da verificação (J7); só o Não eficaz é vermelho", () => {
        expect(efeitoDaConclusao("EFICAZ", "NC-2026-0001")).toMatchObject({
            texto: "Nada mais acontece.",
            destrutivo: false,
        });
        // A ação seguinte não nasce sozinha (spec acao-seguinte): o diálogo não pode prometer que nasce
        expect(efeitoDaConclusao("PARCIALMENTE_EFICAZ", "NC-2026-0001").texto).toBe(
            'A ação não é criada sozinha: os responsáveis recebem a pendência para criar outra ação em até 7 dias, pelo botão "Criar outra ação".',
        );
        expect(efeitoDaConclusao("NAO_EFICAZ", "NC-2026-0001")).toMatchObject({
            texto: expect.stringContaining("NC-2026-0001 serão reabertas"),
            destrutivo: true,
        });
        expect(efeitoDaConclusao("", "NC-2026-0001").texto).toMatch(/Escolha o resultado/);
    });
});
