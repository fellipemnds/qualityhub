import { describe, expect, it } from "vitest";
import { linkDoConvite } from "./convite";

describe("linkDoConvite", () => {
    it("o endereço do sistema, a T-02 e o token depois do # (não vai para o servidor nem para os logs)", () => {
        expect(linkDoConvite("https://qualidade.nortetel.com", "abc_DEF-123")).toBe(
            "https://qualidade.nortetel.com/definir-senha#token=abc_DEF-123",
        );
    });

    it("o mesmo formato do criar-admin, que a T-02 lê", () => {
        const link = new URL(linkDoConvite("http://localhost:5173", "x-y_z"));
        expect(link.pathname).toBe("/definir-senha");
        expect(new URLSearchParams(link.hash.slice(1)).get("token")).toBe("x-y_z");
    });

    it("caractere especial no token fica escapado", () => {
        expect(linkDoConvite("https://a.b", "a+b/c=")).toBe("https://a.b/definir-senha#token=a%2Bb%2Fc%3D");
    });

    it("a barra no fim da origem não dobra", () => {
        expect(linkDoConvite("https://a.b/", "t")).toBe("https://a.b/definir-senha#token=t");
    });
});
