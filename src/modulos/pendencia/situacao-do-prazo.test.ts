import { describe, expect, it } from "vitest";
import { situacaoDoPrazo } from "./situacao-do-prazo.js";

// Teste de função pura: o prazo é um dia (como o banco devolve um @db.Date), e o hoje, o dia em São Paulo
describe("situacaoDoPrazo", () => {
    it.each([
        ["ontem", "2026-12-04", "VENCIDO"],
        ["hoje (o prazo de hoje ainda vale hoje)", "2026-12-05", "VENCENDO"],
        ["daqui a 7 dias", "2026-12-12", "VENCENDO"],
        ["daqui a 8 dias", "2026-12-13", "EM_DIA"],
        ["virando o ano", "2027-01-30", "EM_DIA"],
    ])("prazo %s", (_quando, prazo, esperado) => {
        // Chama e confere
        expect(situacaoDoPrazo(new Date(`${prazo}T00:00:00.000Z`), "2026-12-05")).toBe(esperado);
    });

    it("sem prazo, sem situação", () => {
        // Chama e confere
        expect(situacaoDoPrazo(null, "2026-12-05")).toBeNull();
    });
});
