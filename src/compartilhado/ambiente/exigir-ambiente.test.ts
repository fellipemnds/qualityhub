import { describe, expect, it } from "vitest";
import { exigirAmbienteDeProducao } from "./exigir-ambiente.js";

describe("exigirAmbienteDeProducao", () => {
    it("em produção, sem a PROXY_CONFIAVEL, o servidor não sobe (sem ela, o limite do login vira só por e-mail, S2)", () => {
        // Chama e confere: a mensagem diz o que falta
        expect(() => exigirAmbienteDeProducao({ NODE_ENV: "production" })).toThrow(/PROXY_CONFIAVEL/);
    });

    it("em produção, sem a ANEXO_PASTA, o servidor não sobe (os anexos iriam para fora do volume, TRD §8.1)", () => {
        expect(() => exigirAmbienteDeProducao({ NODE_ENV: "production", PROXY_CONFIAVEL: "172.30.0.10" })).toThrow(
            /ANEXO_PASTA/,
        );
    });

    it("em produção, com a PROXY_CONFIAVEL e a ANEXO_PASTA, sobe", () => {
        expect(() =>
            exigirAmbienteDeProducao({
                NODE_ENV: "production",
                PROXY_CONFIAVEL: "172.30.0.10",
                ANEXO_PASTA: "/anexos",
            }),
        ).not.toThrow();
    });

    it("fora da produção (desenvolvimento, testes), não exige nada", () => {
        expect(() => exigirAmbienteDeProducao({ NODE_ENV: "development" })).not.toThrow();
        expect(() => exigirAmbienteDeProducao({})).not.toThrow();
    });
});
