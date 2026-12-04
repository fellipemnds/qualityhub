import { describe, expect, it } from "vitest";
import { comVisao, filtrado, maisFiltrosLigados, parametros, SEM_FILTRO, semVisao } from "./filtros-da-lista";

// Meio-dia em São Paulo, para o dia não depender do fuso da máquina
const AGORA = new Date("2026-12-04T15:00:00Z");

describe("semVisao", () => {
    it("sem filtro, nada vai para a API", () => {
        expect(Object.values(semVisao(SEM_FILTRO, AGORA)).every((valor) => valor === undefined)).toBe(true);
    });

    it("cada pílula vira o seu parâmetro; o período vira o 'de', contado de hoje", () => {
        const params = semVisao(
            {
                ...SEM_FILTRO,
                estado: "ABERTO",
                etapa: "EM_INVESTIGACAO",
                origem: "OPERACAO",
                periodo: "30",
                setorId: "3",
            },
            AGORA,
        );

        expect(params).toMatchObject({
            estado: "ABERTO",
            etapa: "EM_INVESTIGACAO",
            origem: "OPERACAO",
            setorId: 3,
            de: "2026-11-04",
        });
    });
});

describe("parametros", () => {
    it("a visão vira o minhas ou o vencido, com o tamanho da página", () => {
        expect(parametros("minhas", SEM_FILTRO, 25, AGORA)).toMatchObject({ minhas: "true", limit: 25 });
        expect(parametros("vencidas", SEM_FILTRO, 25, AGORA)).toMatchObject({ vencido: "true" });
        expect(parametros("todas", SEM_FILTRO, 25, AGORA)).toMatchObject({ minhas: undefined, vencido: undefined });
    });

    it("o comVisao é o mesmo sem a página: o agrupar conta o que os grupos listam", () => {
        const { limit, ...semPagina } = parametros("vencidas", { ...SEM_FILTRO, etapa: "CONCLUIDA" }, 25, AGORA);

        expect(limit).toBe(25);
        expect(comVisao("vencidas", { ...SEM_FILTRO, etapa: "CONCLUIDA" }, AGORA)).toEqual(semPagina);
    });
});

describe("filtrado e maisFiltrosLigados", () => {
    it("qualquer filtro ligado conta; o Mais filtros conta só origem, período e sem aprovador", () => {
        expect(filtrado(SEM_FILTRO)).toBe(false);
        expect(filtrado({ ...SEM_FILTRO, etapa: "CONCLUIDA" })).toBe(true);
        expect(maisFiltrosLigados({ ...SEM_FILTRO, etapa: "CONCLUIDA" })).toBe(0);
        expect(maisFiltrosLigados({ ...SEM_FILTRO, origem: "OPERACAO", semAprovador: true })).toBe(2);
    });
});
