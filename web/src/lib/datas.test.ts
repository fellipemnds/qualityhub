import { describe, expect, it } from "vitest";
import { daquiADiasEmSaoPaulo, diaNaTela, hojeEmSaoPaulo, ontemEmSaoPaulo } from "./datas";

describe("diaNaTela", () => {
    it("mostra o dia como DD/MM/AAAA, sem passar pelo fuso", () => {
        expect(diaNaTela("2026-12-01")).toBe("01/12/2026");
    });

    it.each([null, undefined, ""])("mostra um traço sem o dia (%s)", (dia) => {
        expect(diaNaTela(dia)).toBe("—");
    });
});

describe("hojeEmSaoPaulo", () => {
    it("às 23h de São Paulo ainda é o mesmo dia, embora em UTC já seja o seguinte", () => {
        expect(hojeEmSaoPaulo(new Date("2026-12-04T02:00:00.000Z"))).toBe("2026-12-03");
    });

    it("de manhã, o mesmo dia do UTC", () => {
        expect(hojeEmSaoPaulo(new Date("2026-12-04T12:00:00.000Z"))).toBe("2026-12-04");
    });
});

describe("ontemEmSaoPaulo", () => {
    it("o dia antes de hoje em São Paulo, também na virada do mês e do ano", () => {
        expect(ontemEmSaoPaulo(new Date("2026-12-04T12:00:00.000Z"))).toBe("2026-12-03");
        expect(ontemEmSaoPaulo(new Date("2026-03-01T12:00:00.000Z"))).toBe("2026-02-28");
        expect(ontemEmSaoPaulo(new Date("2027-01-01T12:00:00.000Z"))).toBe("2026-12-31");
    });

    it("às 23h de São Paulo, o ontem é o do dia de São Paulo, não o do UTC", () => {
        expect(ontemEmSaoPaulo(new Date("2026-12-04T02:00:00.000Z"))).toBe("2026-12-02");
    });
});

describe("daquiADiasEmSaoPaulo", () => {
    it("conta a partir do dia de São Paulo, atravessando o mês e o ano", () => {
        expect(daquiADiasEmSaoPaulo(15, new Date("2026-12-20T12:00:00.000Z"))).toBe("2027-01-04");
        expect(daquiADiasEmSaoPaulo(30, new Date("2026-12-04T02:00:00.000Z"))).toBe("2027-01-02");
    });
});
