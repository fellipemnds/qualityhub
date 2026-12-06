import { describe, expect, it } from "vitest";
import { lerTecla, proximaLinha, type Tecla } from "./atalhos";

const tecla = (key: string, extra: Partial<Tecla> = {}): Tecla => ({
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    noCampo: false,
    ...extra,
});
const LIGADOS = { ligados: true, gAntes: false };

describe("lerTecla", () => {
    it("o Ctrl K e o Cmd K abrem a busca, até dentro de um campo e com os atalhos desligados", () => {
        expect(lerTecla(tecla("k", { ctrlKey: true }), LIGADOS).acao).toBe("BUSCA");
        expect(lerTecla(tecla("K", { metaKey: true, noCampo: true }), { ligados: false, gAntes: false }).acao).toBe(
            "BUSCA",
        );
    });

    it("cada atalho de uma tecla", () => {
        expect(lerTecla(tecla("?"), LIGADOS).acao).toBe("AJUDA");
        expect(lerTecla(tecla("j"), LIGADOS).acao).toBe("DESCER");
        expect(lerTecla(tecla("k"), LIGADOS).acao).toBe("SUBIR");
    });

    it("o G e depois o P ou o N", () => {
        const g = lerTecla(tecla("g"), LIGADOS);
        expect(g).toEqual({ acao: null, gAntes: true });
        expect(lerTecla(tecla("p"), { ligados: true, gAntes: true }).acao).toBe("IR_PENDENCIAS");
        expect(lerTecla(tecla("n"), { ligados: true, gAntes: true }).acao).toBe("IR_NCS");
        expect(lerTecla(tecla("p"), LIGADOS).acao).toBeNull();
    });

    it("nenhum atalho de uma tecla dentro de um campo de texto", () => {
        for (const key of ["?", "j", "k", "g"]) {
            expect(lerTecla(tecla(key, { noCampo: true }), LIGADOS)).toEqual({ acao: null, gAntes: false });
        }
        expect(lerTecla(tecla("p", { noCampo: true }), { ligados: true, gAntes: true }).acao).toBeNull();
    });

    it("desligados, só o Ctrl K continua", () => {
        const desligados = { ligados: false, gAntes: false };
        for (const key of ["?", "j", "k", "g"]) expect(lerTecla(tecla(key), desligados).acao).toBeNull();
        expect(lerTecla(tecla("n"), { ligados: false, gAntes: true }).acao).toBeNull();
    });

    it("com Ctrl, Alt ou Cmd, a tecla é do navegador (Ctrl J, Alt K)", () => {
        expect(lerTecla(tecla("j", { ctrlKey: true }), LIGADOS).acao).toBeNull();
        expect(lerTecla(tecla("k", { altKey: true, ctrlKey: true }), LIGADOS).acao).toBeNull();
        expect(lerTecla(tecla("?", { altKey: true }), LIGADOS).acao).toBeNull();
    });
});

describe("proximaLinha", () => {
    it("o J desce e o K sobe, sem passar das pontas; sem linha em foco, o J vai para a primeira e o K para a última", () => {
        expect(proximaLinha(3, 0, "DESCER")).toBe(1);
        expect(proximaLinha(3, 2, "DESCER")).toBe(2);
        expect(proximaLinha(3, 0, "SUBIR")).toBe(0);
        expect(proximaLinha(3, -1, "DESCER")).toBe(0);
        expect(proximaLinha(3, -1, "SUBIR")).toBe(2);
        expect(proximaLinha(0, -1, "DESCER")).toBe(-1);
    });
});
