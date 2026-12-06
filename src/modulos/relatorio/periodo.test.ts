import { describe, expect, it } from "vitest";
import { diasDoPeriodo, periodoAnterior, periodoPadrao, resolverPeriodo } from "./periodo.js";

describe("periodoPadrao", () => {
    it("são os últimos 12 meses: do dia seguinte ao mesmo dia do ano passado até hoje", () => {
        expect(periodoPadrao("2026-12-05")).toEqual({ de: "2025-12-06", ate: "2026-12-05" });
        expect(periodoPadrao("2026-12-31")).toEqual({ de: "2026-01-01", ate: "2026-12-31" });
    });

    it("no 29 de fevereiro, o ano passado não tem o dia: conta do 28", () => {
        expect(periodoPadrao("2028-02-29")).toEqual({ de: "2027-03-01", ate: "2028-02-29" });
    });
});

describe("periodoAnterior", () => {
    it("tem o mesmo número de dias e termina na véspera do começo", () => {
        expect(periodoAnterior({ de: "2026-03-01", ate: "2026-03-31" })).toEqual({
            de: "2026-01-29",
            ate: "2026-02-28",
        });
    });

    it("atravessa a virada do ano", () => {
        expect(periodoAnterior({ de: "2026-01-01", ate: "2026-01-10" })).toEqual({
            de: "2025-12-22",
            ate: "2025-12-31",
        });
    });

    it("conta o 29 de fevereiro do ano bissexto", () => {
        expect(periodoAnterior({ de: "2028-03-01", ate: "2028-03-01" })).toEqual({
            de: "2028-02-29",
            ate: "2028-02-29",
        });
    });
});

describe("diasDoPeriodo", () => {
    it("conta as duas pontas", () => {
        expect(diasDoPeriodo({ de: "2026-12-05", ate: "2026-12-05" })).toBe(1);
        expect(diasDoPeriodo({ de: "2028-02-01", ate: "2028-02-29" })).toBe(29);
    });
});

describe("resolverPeriodo", () => {
    const hoje = "2026-12-05";

    it("sem as pontas, os últimos 12 meses; só com o de, até hoje; só com o ate, os 12 meses até ele", () => {
        expect(resolverPeriodo({}, hoje)).toEqual({ de: "2025-12-06", ate: hoje });
        expect(resolverPeriodo({ de: "2026-11-01" }, hoje)).toEqual({ de: "2026-11-01", ate: hoje });
        expect(resolverPeriodo({ ate: "2026-06-30" }, hoje)).toEqual({ de: "2025-07-01", ate: "2026-06-30" });
    });

    it("recusa o de depois do ate", () => {
        expect(() => resolverPeriodo({ de: "2026-12-06", ate: "2026-12-05" }, hoje)).toThrow(/depois/);
    });

    it("aceita até 10 anos e recusa um dia a mais", () => {
        expect(resolverPeriodo({ de: "2016-12-06", ate: hoje }, hoje)).toEqual({ de: "2016-12-06", ate: hoje });
        expect(() => resolverPeriodo({ de: "2016-12-05", ate: hoje }, hoje)).toThrow(/10 anos/);
    });
});
