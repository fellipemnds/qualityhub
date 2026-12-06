import { describe, expect, it } from "vitest";
import { iniciais, nomeDeChamada, rotuloDosPapeis, urlDaFoto } from "./pessoa";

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

// W1
describe("nomeDeChamada", () => {
    it("o apelido, quando existe", () => {
        expect(nomeDeChamada({ nome: "Isabela Martins", apelido: "Bel" })).toBe("Bel");
    });

    it("sem apelido, o nome completo", () => {
        expect(nomeDeChamada({ nome: "Isabela Martins", apelido: null })).toBe("Isabela Martins");
        expect(nomeDeChamada({ nome: "Isabela Martins" })).toBe("Isabela Martins");
    });
});

// W2
describe("urlDaFoto", () => {
    it("o endereço da foto com a chave como versão", () => {
        expect(urlDaFoto({ id: "u1", foto: "f1" })).toBe("/api/usuarios/u1/foto?v=f1");
    });

    it("sem foto, nenhum endereço", () => {
        expect(urlDaFoto({ id: "u1", foto: null })).toBeUndefined();
        expect(urlDaFoto({ id: "u1" })).toBeUndefined();
    });
});
