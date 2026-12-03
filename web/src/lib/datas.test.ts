import { describe, expect, it } from "vitest";
import { diaNaTela } from "./datas";

describe("diaNaTela", () => {
    it("mostra o dia como DD/MM/AAAA, sem passar pelo fuso", () => {
        expect(diaNaTela("2026-12-01")).toBe("01/12/2026");
    });

    it.each([null, undefined, ""])("mostra um traço sem o dia (%s)", (dia) => {
        expect(diaNaTela(dia)).toBe("—");
    });
});
