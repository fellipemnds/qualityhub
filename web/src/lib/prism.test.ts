import { describe, expect, it } from "vitest";
import { multiplicar, rotacao } from "./prism";

const IDENTIDADE: Parameters<typeof multiplicar>[0] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

describe("as matrizes do Prism", () => {
    it("rotação zero é a identidade, e a identidade não muda a outra matriz", () => {
        expect(rotacao(0, 0, 0).map((v) => v + 0)).toEqual(IDENTIDADE);
        const giro = rotacao(0.3, -0.2, 0.1);
        expect(multiplicar(IDENTIDADE, giro)).toEqual(giro);
    });

    it("um quarto de volta na guinada, duas vezes, é meia volta", () => {
        const meia = multiplicar(rotacao(Math.PI / 2, 0, 0), rotacao(Math.PI / 2, 0, 0));
        rotacao(Math.PI, 0, 0).forEach((v, i) => {
            expect(meia[i]).toBeCloseTo(v);
        });
    });
});
