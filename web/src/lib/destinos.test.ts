import { describe, expect, it } from "vitest";
import { caminhoInicial, destinosDoPapel, podeAbrir } from "./destinos";

const telas = (papeis: Parameters<typeof destinosDoPapel>[0]) => destinosDoPapel(papeis).map((d) => d.tela);

describe("destinosDoPapel", () => {
    it("o EDITOR vê as NCs, e não a administração", () => {
        expect(telas(["EDITOR"])).toEqual(["NCS"]);
    });

    it("o ADMIN sem papel de negócio vê só Usuários e Setores", () => {
        expect(telas(["ADMIN"])).toEqual(["USUARIOS", "SETORES"]);
    });

    it("os papéis se somam, na ordem da doca, sem repetir", () => {
        expect(telas(["ADMIN", "VISUALIZADOR", "GERENTE"])).toEqual(["NCS", "USUARIOS", "SETORES"]);
    });

    it("a tela que ainda não existe não aparece (Pendências e Relatórios)", () => {
        expect(telas(["EDITOR", "APROVADOR", "GERENTE"])).not.toContain("PENDENCIAS");
        expect(telas(["GERENTE"])).not.toContain("RELATORIOS");
    });

    it("sem papel nenhum, nenhum destino", () => {
        expect(telas([])).toEqual([]);
    });

    it("os da administração vêm marcados, para a divisória da doca", () => {
        expect(destinosDoPapel(["ADMIN", "EDITOR"]).map((d) => d.admin)).toEqual([false, true, true]);
    });
});

describe("podeAbrir (a guarda de rota)", () => {
    it("o ADMIN abre Usuários; o EDITOR, não", () => {
        expect(podeAbrir("USUARIOS", ["ADMIN"])).toBe(true);
        expect(podeAbrir("USUARIOS", ["EDITOR"])).toBe(false);
    });

    it("o VISUALIZADOR abre as NCs; o ADMIN sem papel de negócio, não", () => {
        expect(podeAbrir("NCS", ["VISUALIZADOR"])).toBe(true);
        expect(podeAbrir("NCS", ["ADMIN"])).toBe(false);
    });
});

describe("caminhoInicial", () => {
    it("vai para a tela inicial da pessoa, se ela já existe", () => {
        expect(caminhoInicial("USUARIOS", ["ADMIN"])).toBe("/usuarios");
        expect(caminhoInicial("NCS", ["VISUALIZADOR"])).toBe("/ncs");
    });

    it("tela inicial que ainda não existe: o primeiro destino que a pessoa pode abrir", () => {
        expect(caminhoInicial("PENDENCIAS", ["EDITOR"])).toBe("/ncs");
        expect(caminhoInicial("RELATORIOS", ["GERENTE", "ADMIN"])).toBe("/ncs");
    });

    it("sem tela inicial e sem destino: a tela Eu", () => {
        expect(caminhoInicial(null, [])).toBe("/eu");
    });
});
