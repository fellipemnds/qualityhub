import { describe, expect, it } from "vitest";
import { ROTULO, rotuloDoItem } from "./rotulos";

describe("ROTULO (os enums na tela, ui-ux.md §4)", () => {
    it("o estado no feminino", () => {
        expect(ROTULO.estado.ABERTO).toBe("Aberta");
        expect(ROTULO.estado.EM_APROVACAO).toBe("Em aprovação");
        expect(ROTULO.estado.CANCELADO).toBe("Cancelada");
    });

    it("os outros valores", () => {
        expect(ROTULO.origem.RECLAMACAO_CLIENTE).toBe("Reclamação de cliente");
        expect(ROTULO.resultado.PARCIALMENTE_EFICAZ).toBe("Parcialmente eficaz");
        expect(ROTULO.disposicao.EM_ANALISE).toBe("Em análise");
        expect(ROTULO.papel.ADMIN).toBe("Administrador");
        expect(ROTULO.tipo.ACAO_CORRETIVA).toBe("Ação Corretiva");
        expect(ROTULO.funcao.COLABORADOR).toBe("Responsável");
    });
});

describe("rotuloDoItem (ui-ux.md §10.3)", () => {
    it("a NC: o código e o título", () => {
        expect(rotuloDoItem({ tipo: "NAO_CONFORMIDADE", codigo: "NC-2026-0042", titulo: "Vazamento na linha 3" })).toBe(
            "NC-2026-0042 · Vazamento na linha 3",
        );
    });

    it("a Classificação: o valor", () => {
        expect(rotuloDoItem({ tipo: "CLASSIFICACAO", codigo: "CL-2026-0011", valor: "MAIOR" })).toBe(
            "CL-2026-0011 · Maior",
        );
    });

    it("texto longo: cortado numa palavra, com reticências", () => {
        expect(
            rotuloDoItem({
                tipo: "CONTENCAO",
                codigo: "CT-2026-0019",
                descricao: "Isolar o lote 42 inteiro e conferir as peças que já saíram para o cliente",
            }),
        ).toBe("CT-2026-0019 · Isolar o lote 42 inteiro e conferir as…");
    });

    it("a Investigação: o real problema; a Ação Corretiva: a descrição", () => {
        expect(rotuloDoItem({ tipo: "INVESTIGACAO", codigo: "IV-2026-0007", realProblema: "A junta resseca" })).toBe(
            "IV-2026-0007 · A junta resseca",
        );
        expect(rotuloDoItem({ tipo: "ACAO_CORRETIVA", codigo: "AC-2026-0003", descricao: "Trocar o fornecedor" })).toBe(
            "AC-2026-0003 · Trocar o fornecedor",
        );
    });

    it("a Verificação: a ação de origem", () => {
        expect(rotuloDoItem({ tipo: "VERIFICACAO", codigo: "VE-2026-0002", codigoDaAcao: "AC-2026-0003" })).toBe(
            "VE-2026-0002 · da AC-2026-0003",
        );
    });

    it("sem código (rascunho): 'Rascunho' no lugar dele", () => {
        expect(rotuloDoItem({ tipo: "NAO_CONFORMIDADE", codigo: null, titulo: "Vazamento" })).toBe(
            "Rascunho · Vazamento",
        );
    });

    it("sem texto: só o código, ou o tipo no rascunho vazio", () => {
        expect(rotuloDoItem({ tipo: "CONTENCAO", codigo: "CT-2026-0001", descricao: null })).toBe("CT-2026-0001");
        expect(rotuloDoItem({ tipo: "CONTENCAO", codigo: null, descricao: "  " })).toBe("Rascunho · Contenção");
    });
});
