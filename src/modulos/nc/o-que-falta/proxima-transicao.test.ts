import { describe, expect, it } from "vitest";
import { proximaTransicao } from "./proxima-transicao.js";

describe("proximaTransicao", () => {
    it("o rascunho de um filho vai para o publicar", () => {
        expect(proximaTransicao("CONTENCAO", "RASCUNHO", false)).toBe("PUBLICAR");
        expect(proximaTransicao("ACAO_CORRETIVA", "RASCUNHO", false)).toBe("PUBLICAR");
    });

    it("o filho aberto com portão vai para o submeter", () => {
        expect(proximaTransicao("CONTENCAO", "ABERTO", false)).toBe("SUBMETER");
        expect(proximaTransicao("INVESTIGACAO", "ABERTO", false)).toBe("SUBMETER");
        expect(proximaTransicao("ACAO_CORRETIVA", "ABERTO", false)).toBe("SUBMETER");
    });

    it("a ação de plano aprovado vai para o finalizar, e o filho aberto sem portão para o concluir (Q22)", () => {
        expect(proximaTransicao("ACAO_CORRETIVA", "ABERTO", true)).toBe("FINALIZAR_EXECUCAO");
        expect(proximaTransicao("VERIFICACAO", "ABERTO", false)).toBe("CONCLUIR");
        expect(proximaTransicao("CLASSIFICACAO", "ABERTO", false)).toBe("CONCLUIR");
    });

    it("sem próximo passo de quem preenche: em aprovação, fechado, cancelado e a NC, que tem o checklist dela", () => {
        expect(proximaTransicao("CONTENCAO", "EM_APROVACAO", false)).toBeNull();
        expect(proximaTransicao("INVESTIGACAO", "FECHADO", false)).toBeNull();
        expect(proximaTransicao("VERIFICACAO", "CANCELADO", false)).toBeNull();
        expect(proximaTransicao("NAO_CONFORMIDADE", "RASCUNHO", false)).toBeNull();
    });
});
