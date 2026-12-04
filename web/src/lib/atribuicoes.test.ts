import { describe, expect, it } from "vitest";
import { podeNoPainel } from "./atribuicoes";

describe("podeNoPainel (RN-18, RN-47, Q23)", () => {
    it.each([
        ["o editor, no rascunho", "RASCUNHO", ["EDITOR"], { responsaveis: true, aprovador: false }],
        ["o aprovador, aberto", "ABERTO", ["APROVADOR"], { responsaveis: false, aprovador: true }],
        ["o gerente, aberto", "ABERTO", ["GERENTE"], { responsaveis: true, aprovador: true }],
        [
            "o gerente, em aprovação: só troca o aprovador",
            "EM_APROVACAO",
            ["GERENTE"],
            { responsaveis: false, aprovador: true },
        ],
        [
            "o aprovador, em aprovação",
            "EM_APROVACAO",
            ["APROVADOR", "EDITOR"],
            { responsaveis: false, aprovador: false },
        ],
        ["o gerente, fechado", "FECHADO", ["GERENTE"], { responsaveis: false, aprovador: false }],
        ["o gerente, cancelado", "CANCELADO", ["GERENTE"], { responsaveis: false, aprovador: false }],
        ["quem só vê", "ABERTO", ["VISUALIZADOR"], { responsaveis: false, aprovador: false }],
    ] as const)("%s", (_quem, estado, papeis, esperado) => {
        expect(podeNoPainel(estado, [...papeis])).toEqual(esperado);
    });

    // Q23: o EDITOR define o aprovador só nos itens em que é responsável, e só com o item editável
    it.each([
        ["responsável, aberto", "ABERTO", true, true],
        ["de fora, aberto", "ABERTO", false, false],
        ["responsável, em aprovação", "EM_APROVACAO", true, false],
        ["responsável, fechado", "FECHADO", true, false],
    ] as const)("o editor %s", (_caso, estado, souResponsavel, aprovador) => {
        expect(podeNoPainel(estado, ["EDITOR"], souResponsavel).aprovador).toBe(aprovador);
    });

    it("o item sem aprovação (a Verificação, Q22) não oferece o aprovador, nem ao gerente", () => {
        expect(podeNoPainel("ABERTO", ["GERENTE"], true, false)).toEqual({ responsaveis: true, aprovador: false });
    });
});
