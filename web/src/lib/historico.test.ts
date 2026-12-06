import { describe, expect, it } from "vitest";
import { linhaDoHistorico } from "./historico";

const LINHA = {
    id: "01a2",
    registradoEm: "2026-12-04T13:05:00.000Z",
    acao: "PUBLICAR",
    tipo: "CONTENCAO",
    registroId: "abc",
    codigo: "CT-2026-0011",
    pessoa: { id: "u1", nome: "Ana Lima", apelido: null, foto: null },
} as const;

describe("linhaDoHistorico", () => {
    it("a hora de São Paulo, quem fez o quê e o item com o endereço", () => {
        expect(linhaDoHistorico(LINHA)).toEqual({
            quando: "04/12/2026, 10:05",
            frase: "Ana Lima publicou",
            item: "CT-2026-0011 · Contenção",
            caminho: "/contencoes/abc",
        });
    });

    it("a NC não tem endereço (é a página aberta); o rascunho, sem código; a ação nova, pelo nome técnico", () => {
        expect(linhaDoHistorico({ ...LINHA, tipo: "NAO_CONFORMIDADE", codigo: null, acao: "ALGO_NOVO" })).toMatchObject(
            { frase: "Ana Lima ALGO_NOVO", item: "Rascunho · Não Conformidade", caminho: null },
        );
    });

    it("com apelido, a frase chama a pessoa por ele (RN-52)", () => {
        expect(linhaDoHistorico({ ...LINHA, pessoa: { ...LINHA.pessoa, apelido: "Aninha" } }).frase).toBe(
            "Aninha publicou",
        );
    });
});
