import { describe, expect, it } from "vitest";
import {
    agruparPendencias,
    caminhoDaPendencia,
    fraseDoDia,
    type Pendencia,
    saudacao,
    textoDoPrazo,
    tiposEmDia,
} from "./pendencias";

const ID = "0192f0c4-0000-7000-8000-000000000001";
const pendencia = (tipo: Pendencia["tipo"], extra: Partial<Pendencia> = {}): Pendencia => ({
    tipo,
    registro: { id: ID, tipo: "ACAO_CORRETIVA", codigo: "AC-2026-0003", estado: "ABERTO" },
    nc: { id: ID, codigo: "NC-2026-0042", titulo: "Vazamento" },
    motivo: null,
    prazo: null,
    situacaoDoPrazo: null,
    ...extra,
});

describe("textoDoPrazo (pelo dia de São Paulo)", () => {
    const hoje = "2026-12-06";
    it("vencido, ontem, hoje, amanhã, em até 7 dias e depois a data", () => {
        expect(textoDoPrazo("2026-12-04", hoje)).toBe("Vencido há 2 dias");
        expect(textoDoPrazo("2026-12-05", hoje)).toBe("Venceu ontem");
        expect(textoDoPrazo("2026-12-06", hoje)).toBe("Vence hoje");
        expect(textoDoPrazo("2026-12-07", hoje)).toBe("Vence amanhã");
        expect(textoDoPrazo("2026-12-13", hoje)).toBe("Vence em 7 dias");
        expect(textoDoPrazo("2026-12-14", hoje)).toBe("Prazo 14/12/2026");
    });

    it("o prazo da API com a hora zerada em UTC conta pelo dia, sem cair na véspera", () => {
        expect(textoDoPrazo("2026-12-06T00:00:00.000Z", hoje)).toBe("Vence hoje");
    });

    it("conta os dias através da virada do mês e do ano", () => {
        expect(textoDoPrazo("2027-01-02", "2026-12-30")).toBe("Vence em 3 dias");
    });
});

describe("agruparPendencias", () => {
    it("as vencidas vão só para Vencidas, e os grupos vazios somem, na ordem da T-03", () => {
        const itens = [
            pendencia("EXECUTAR", { situacaoDoPrazo: "VENCIDO" }),
            pendencia("APROVAR"),
            pendencia("EXECUTAR", { situacaoDoPrazo: "VENCENDO" }),
            pendencia("CONTINUAR_RASCUNHO"),
        ];
        const grupos = agruparPendencias(itens);
        expect(grupos.map((g) => [g.id, g.itens.length])).toEqual([
            ["VENCIDAS", 1],
            ["APROVAR", 1],
            ["EXECUTAR", 1],
            ["CONTINUAR_RASCUNHO", 1],
        ]);
        expect(grupos.reduce((soma, g) => soma + g.itens.length, 0)).toBe(itens.length);
    });
});

describe("tiposEmDia", () => {
    it("o EDITOR não vê a Triagem nem o Aprovar; os tipos com itens saem", () => {
        expect(tiposEmDia([pendencia("EXECUTAR")], ["EDITOR"])).toEqual([
            "Corrigir",
            "Enviar para fechamento",
            "Rascunhos",
        ]);
    });

    it("a Triagem só para quem define aprovador", () => {
        expect(tiposEmDia([], ["APROVADOR"])).toEqual(["Aprovar", "Verificar", "Triagem"]);
        expect(tiposEmDia([], ["VISUALIZADOR"])).toEqual([]);
    });
});

describe("fraseDoDia", () => {
    it("sem nada, uma, várias, com vencidas e com a lista cortada", () => {
        expect(fraseDoDia([], false)).toBe("Nada espera por você agora.");
        expect(fraseDoDia([pendencia("APROVAR")], false)).toBe("1 coisa espera por você.");
        const duas = [pendencia("APROVAR"), pendencia("EXECUTAR", { situacaoDoPrazo: "VENCIDO" })];
        expect(fraseDoDia(duas, false)).toBe("2 coisas esperam por você. 1 está vencida.");
        expect(fraseDoDia([pendencia("APROVAR")], true)).toBe("1+ coisas esperam por você.");
    });
});

describe("saudacao (pela hora de São Paulo)", () => {
    it("bom dia, boa tarde e boa noite", () => {
        expect(saudacao(new Date("2026-12-06T12:00:00Z"))).toBe("Bom dia"); // 9h
        expect(saudacao(new Date("2026-12-06T18:00:00Z"))).toBe("Boa tarde"); // 15h
        expect(saudacao(new Date("2026-12-07T01:00:00Z"))).toBe("Boa noite"); // 22h
        expect(saudacao(new Date("2026-12-06T06:00:00Z"))).toBe("Boa noite"); // 3h
    });
});

describe("caminhoDaPendencia", () => {
    it("a NC vai para a página dela; o filho, para a do tipo", () => {
        expect(caminhoDaPendencia(pendencia("EXECUTAR"))).toBe(`/acoes-corretivas/${ID}`);
        const nc = pendencia("SUBMETER_FECHAMENTO", {
            registro: { id: ID, tipo: "NAO_CONFORMIDADE", codigo: "NC-1", estado: "ABERTO" },
        });
        expect(caminhoDaPendencia(nc)).toBe(`/ncs/${ID}`);
    });
});
