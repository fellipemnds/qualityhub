import { describe, expect, it } from "vitest";
import { type CamposDaNovaNC, faltaParaPublicar } from "./nova-nc";

const COMPLETA: CamposDaNovaNC = {
    titulo: "Rebarba no conector",
    descricao: "Rebarba encontrada no conector do lote 42.",
    detectadoEm: "2026-12-03",
    processoAfetado: "Montagem",
    requisitoViolado: "PO-07 item 4.3",
    origem: "OPERACAO",
    setorId: 1,
};

describe("faltaParaPublicar", () => {
    it("nada falta com tudo preenchido", () => {
        expect(faltaParaPublicar(COMPLETA)).toEqual([]);
    });

    it("vazia, falta tudo, na ordem da tela", () => {
        const vazia = {
            titulo: "",
            descricao: "",
            detectadoEm: "",
            processoAfetado: "",
            requisitoViolado: "",
            origem: null,
            setorId: null,
        };
        expect(faltaParaPublicar(vazia)).toHaveLength(7);
        expect(faltaParaPublicar(vazia)[0]).toBe("Título: pelo menos 5 caracteres.");
    });

    it.each<[string, Partial<CamposDaNovaNC>, string]>([
        ["título com 4 letras", { titulo: "Abcd" }, "Título: pelo menos 5 caracteres."],
        ["título só com espaços", { titulo: "      " }, "Título: pelo menos 5 caracteres."],
        ["descrição curta", { descricao: "Curta demais." }, "Descrição: pelo menos 20 caracteres."],
        ["sem setor", { setorId: null }, "Setor: escolha um."],
        ["requisito em branco", { requisitoViolado: "  " }, "Requisito violado: é obrigatório."],
    ])("%s", (_nome, mudanca, esperado) => {
        expect(faltaParaPublicar({ ...COMPLETA, ...mudanca })).toEqual([esperado]);
    });
});
