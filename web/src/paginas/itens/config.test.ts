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

    it("a investigação: o método vai sempre, e a análise vai e volta pelo conteudo.textoLivre", () => {
        const corpo = INVESTIGACAO.corpo(
            { realProblema: "", analise: " 5 porquês ", causaDireta: "", causaRaiz: "" },
            iv,
        );
        expect(corpo).toEqual({
            realProblema: undefined,
            metodo: "A3_SPS",
            conteudo: { textoLivre: "5 porquês" },
            causaDireta: null,
            causaRaiz: null,
        });
        expect(INVESTIGACAO.corpo({ analise: "" }, iv).conteudo).toBeNull();
        const lido = { realProblema: null, conteudo: { textoLivre: "5 porquês" }, causaDireta: null, causaRaiz: null };
        expect(INVESTIGACAO.valores(lido).analise).toBe("5 porquês");
        expect(INVESTIGACAO.valores({ ...lido, conteudo: { outro: 1 } }).analise).toBe("");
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
        expect(efeitoDaConclusao("PARCIALMENTE_EFICAZ", "NC-2026-0001").texto).toMatch(/nova ação corretiva/);
        expect(efeitoDaConclusao("NAO_EFICAZ", "NC-2026-0001")).toMatchObject({
            texto: expect.stringContaining("NC-2026-0001 serão reabertas"),
            destrutivo: true,
        });
        expect(efeitoDaConclusao("", "NC-2026-0001").texto).toMatch(/Escolha o resultado/);
    });
});
