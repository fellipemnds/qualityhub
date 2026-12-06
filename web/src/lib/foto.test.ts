import { describe, expect, it } from "vitest";
import { desenhoDoRecorte } from "./foto";

// W3: o recorte é a área que a biblioteca devolve, reduzida para até 512 px
describe("desenhoDoRecorte", () => {
    it("a foto deitada: a área enquadrada no meio, reduzida para 512", () => {
        expect(desenhoDoRecorte({ x: 640, y: 0, width: 1080, height: 1080 })).toEqual({
            x: 640,
            y: 0,
            ladoDaOrigem: 1080,
            lado: 512,
        });
    });

    it("a foto em pé: a área no alto, com o arredondamento de 1 px a menos no lado", () => {
        expect(desenhoDoRecorte({ x: 0, y: 120.4, width: 3024.6, height: 3024 })).toEqual({
            x: 0,
            y: 120,
            ladoDaOrigem: 3024,
            lado: 512,
        });
    });

    it("a foto quadrada e pequena: não aumenta", () => {
        expect(desenhoDoRecorte({ x: 0, y: 0, width: 300, height: 300 })).toEqual({
            x: 0,
            y: 0,
            ladoDaOrigem: 300,
            lado: 300,
        });
    });

    it("a área que passa um pouco da borda começa no zero", () => {
        expect(desenhoDoRecorte({ x: -0.6, y: -2, width: 800, height: 800 })).toMatchObject({ x: 0, y: 0 });
    });
});
