import { describe, expect, it } from "vitest";
import { podeCriar } from "./itens-da-nc";

describe("podeCriar (RN-20, RN-49, RN-51)", () => {
    it.each([
        ["o editor cria contenção", "CONTENCAO", "ABERTO", ["EDITOR"], 0, true],
        ["o editor cria investigação", "INVESTIGACAO", "ABERTO", ["EDITOR"], 0, true],
        ["o editor não classifica", "CLASSIFICACAO", "ABERTO", ["EDITOR"], 0, false],
        ["o aprovador classifica", "CLASSIFICACAO", "ABERTO", ["APROVADOR"], 0, true],
        ["o aprovador não cria contenção", "CONTENCAO", "ABERTO", ["APROVADOR"], 0, false],
        ["a ação, sem investigação aberta", "ACAO_CORRETIVA", "ABERTO", ["EDITOR"], 0, false],
        ["a ação, com uma investigação aberta", "ACAO_CORRETIVA", "ABERTO", ["EDITOR"], 1, true],
        ["a verificação, nunca", "VERIFICACAO", "ABERTO", ["GERENTE"], 1, false],
        ["a NC em rascunho", "CONTENCAO", "RASCUNHO", ["GERENTE"], 0, false],
        ["a NC em aprovação", "CONTENCAO", "EM_APROVACAO", ["GERENTE"], 0, false],
        ["a NC fechada", "INVESTIGACAO", "FECHADO", ["GERENTE"], 0, false],
    ] as const)("%s", (_caso, tipo, estado, papeis, abertas, esperado) => {
        expect(podeCriar(tipo, estado, [...papeis], abertas)).toBe(esperado);
    });
});
