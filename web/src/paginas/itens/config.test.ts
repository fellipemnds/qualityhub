import { describe, expect, it } from "vitest";
import { CLASSIFICACAO, CONTENCAO, INVESTIGACAO } from "./config";

describe("a tabela dos itens (T-07)", () => {
    it("a classificação: o vazio vai como null, e o texto sem os espaços das pontas", () => {
        expect(CLASSIFICACAO.corpo({ valor: "", justificativa: "  " })).toEqual({ valor: null, justificativa: null });
        expect(CLASSIFICACAO.corpo({ valor: "MAIOR", justificativa: " Afeta o cliente final " })).toEqual({
            valor: "MAIOR",
            justificativa: "Afeta o cliente final",
        });
    });

    it("a contenção: a descrição vazia fica de fora (obrigatória); a data e a disposição vão como null", () => {
        expect(CONTENCAO.corpo({ descricao: "", executadaEm: "", disposicao: "" })).toEqual({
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
        const corpo = INVESTIGACAO.corpo({ realProblema: "", analise: " 5 porquês ", causaDireta: "", causaRaiz: "" });
        expect(corpo).toEqual({
            realProblema: undefined,
            metodo: "A3_SPS",
            conteudo: { textoLivre: "5 porquês" },
            causaDireta: null,
            causaRaiz: null,
        });
        expect(INVESTIGACAO.corpo({ analise: "" }).conteudo).toBeNull();
        const lido = { realProblema: null, conteudo: { textoLivre: "5 porquês" }, causaDireta: null, causaRaiz: null };
        expect(INVESTIGACAO.valores(lido).analise).toBe("5 porquês");
        expect(INVESTIGACAO.valores({ ...lido, conteudo: { outro: 1 } }).analise).toBe("");
    });

    it("só a classificação não se cancela", () => {
        expect(CLASSIFICACAO.cancelar).toBeUndefined();
        expect(CONTENCAO.cancelar).toBeDefined();
        expect(INVESTIGACAO.cancelar).toBeDefined();
    });
});
