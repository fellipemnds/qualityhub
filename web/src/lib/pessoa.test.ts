import { describe, expect, it } from "vitest";
import { iniciais, rotuloDosPapeis } from "./pessoa";

describe("iniciais", () => {
    it("o primeiro e o último nome", () => {
        expect(iniciais("Ana Paula de Souza")).toBe("AS");
    });

    it("um nome só: a primeira letra", () => {
        expect(iniciais("Matthew")).toBe("M");
    });

    it("espaços sobrando e minúsculas", () => {
        expect(iniciais("  joão   silva ")).toBe("JS");
    });

    it("acento fica", () => {
        expect(iniciais("Érica Ávila")).toBe("ÉÁ");
    });
});

describe("rotuloDosPapeis", () => {
    it("na ordem da hierarquia, com os nomes da tela", () => {
        expect(rotuloDosPapeis(["ADMIN", "EDITOR", "GERENTE"])).toBe("Editor · Gerente · Administrador");
    });

    it("sem papel", () => {
        expect(rotuloDosPapeis([])).toBe("Sem papel");
    });
});
