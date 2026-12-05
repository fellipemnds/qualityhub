import { describe, expect, it } from "vitest";
import type { RelatorioNcsAbertas200 } from "@/api/gerado";
import { oQueMudou } from "./o-que-mudou";

const PERIODO = { de: "2026-07-01", ate: "2026-12-31" };
const PRODUCAO = { setorId: 1, setor: "Produção" };
const EXPEDICAO = { setorId: 2, setor: "Expedição" };

function abertas(
    total: number,
    anterior: number,
    extras: Partial<Pick<RelatorioNcsAbertas200, "porSetor" | "porOrigem">> = {},
    extrasDoAnterior: Partial<Pick<RelatorioNcsAbertas200, "porSetor" | "porOrigem">> = {},
): RelatorioNcsAbertas200 {
    return {
        periodo: PERIODO,
        inicioDoHistorico: "2024-01-01",
        total,
        porSetor: [],
        porOrigem: [],
        ...extras,
        anterior: { periodo: PERIODO, total: anterior, porSetor: [], porOrigem: [], ...extrasDoAnterior },
    };
}

describe("oQueMudou", () => {
    it("nada mudou o bastante e nada atrasado: nenhuma frase", () => {
        expect(oQueMudou(abertas(10, 9), 0)).toEqual([]);
    });

    it("as atrasadas vêm primeiro, sempre, com o alerta; no singular e no plural", () => {
        expect(oQueMudou(abertas(10, 10), 1)).toEqual([
            { texto: "1 ação ou verificação atrasada hoje.", alerta: true },
        ]);
        expect(oQueMudou(abertas(10, 10), 4)[0]).toEqual({
            texto: "4 ações ou verificações atrasadas hoje.",
            alerta: true,
        });
    });

    it("o total entra se mudou mais de 20% e pelo menos 3", () => {
        expect(oQueMudou(abertas(13, 10), 0)).toEqual([
            { texto: "Foram abertas 13 NCs no período, 3 a mais que no período anterior.", alerta: false },
        ]);
        expect(oQueMudou(abertas(12, 10), 0)).toEqual([]); // 20%, não mais
        expect(oQueMudou(abertas(50, 47), 0)).toEqual([]); // 3, mas 6%
        expect(oQueMudou(abertas(2, 0), 0)).toEqual([]); // do zero, mas só 2
        expect(oQueMudou(abertas(6, 10), 0)).toEqual([
            { texto: "Foram abertas 6 NCs no período, 4 a menos que no período anterior.", alerta: false },
        ]);
        expect(oQueMudou(abertas(1, 0), 0)).toEqual([]);
    });

    it("o setor ou a origem que mais cresceu, se cresceu pelo menos 3; o setor novo conta do zero", () => {
        const frases = oQueMudou(
            abertas(
                12,
                11,
                {
                    porSetor: [
                        { ...PRODUCAO, quantidade: 7 },
                        { ...EXPEDICAO, quantidade: 5 },
                    ],
                    porOrigem: [{ origem: "AUDITORIA_INTERNA", quantidade: 12 }],
                },
                {
                    porSetor: [
                        { ...PRODUCAO, quantidade: 3 },
                        { ...EXPEDICAO, quantidade: 8 },
                    ],
                    porOrigem: [{ origem: "AUDITORIA_INTERNA", quantidade: 11 }],
                },
            ),
            0,
        );

        expect(frases).toEqual([{ texto: "Produção abriu 4 a mais que no período anterior.", alerta: false }]);
    });

    it("a origem que mais cresceu, e o que não tem setor", () => {
        expect(
            oQueMudou(abertas(5, 4, { porOrigem: [{ origem: "AUDITORIA_INTERNA", quantidade: 3 }] }), 0)[0]?.texto,
        ).toBe("Auditoria interna abriu 3 a mais que no período anterior.");
        expect(
            oQueMudou(abertas(5, 4, { porSetor: [{ setorId: null, setor: null, quantidade: 3 }] }), 0)[0]?.texto,
        ).toBe("NCs sem setor: 3 a mais que no período anterior.");
        expect(oQueMudou(abertas(5, 4, { porOrigem: [{ origem: null, quantidade: 4 }] }), 0)[0]?.texto).toBe(
            "NCs sem origem: 4 a mais que no período anterior.",
        );
    });

    it("as três juntas, nesta ordem", () => {
        const frases = oQueMudou(abertas(13, 10, { porSetor: [{ ...PRODUCAO, quantidade: 13 }] }), 2);

        expect(frases.map((f) => f.texto)).toEqual([
            "2 ações ou verificações atrasadas hoje.",
            "Foram abertas 13 NCs no período, 3 a mais que no período anterior.",
            "Produção abriu 13 a mais que no período anterior.",
        ]);
    });
});
