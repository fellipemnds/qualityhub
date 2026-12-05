import { describe, expect, it } from "vitest";
import { ATALHOS, mesesDaRegua, periodoDoAtalho } from "./periodo";

describe("periodoDoAtalho", () => {
    const hoje = "2026-12-05";

    it("cada atalho termina hoje", () => {
        expect(periodoDoAtalho("MES", hoje, null)).toEqual({ de: "2026-12-01", ate: hoje });
        expect(periodoDoAtalho("3M", hoje, null)).toEqual({ de: "2026-09-06", ate: hoje });
        expect(periodoDoAtalho("6M", hoje, null)).toEqual({ de: "2026-06-06", ate: hoje });
        expect(periodoDoAtalho("12M", hoje, null)).toEqual({ de: "2025-12-06", ate: hoje });
        expect(periodoDoAtalho("ANO", hoje, null)).toEqual({ de: "2026-01-01", ate: hoje });
    });

    it("o mês mais curto encosta no último dia dele", () => {
        expect(periodoDoAtalho("3M", "2026-05-31", null)).toEqual({ de: "2026-03-01", ate: "2026-05-31" });
        expect(periodoDoAtalho("12M", "2028-02-29", null)).toEqual({ de: "2027-03-01", ate: "2028-02-29" });
    });

    it("tudo vai do começo do histórico; sem histórico, só hoje", () => {
        expect(periodoDoAtalho("TUDO", hoje, "2024-03-10")).toEqual({ de: "2024-03-10", ate: hoje });
        expect(periodoDoAtalho("TUDO", hoje, null)).toEqual({ de: hoje, ate: hoje });
    });

    it("os atalhos, na ordem da régua", () => {
        expect(ATALHOS.map((a) => a.atalho)).toEqual(["MES", "3M", "6M", "12M", "ANO", "TUDO"]);
    });
});

describe("mesesDaRegua", () => {
    it("os 24 meses até o de hoje, marcando os que o período toca", () => {
        const meses = mesesDaRegua("2026-12-05", { de: "2026-10-15", ate: "2026-12-05" });

        expect(meses).toHaveLength(24);
        expect(meses[0]).toEqual({ mes: "2025-01", rotulo: "jan", noPeriodo: false });
        expect(meses.filter((m) => m.noPeriodo).map((m) => m.mes)).toEqual(["2026-10", "2026-11", "2026-12"]);
    });
});
