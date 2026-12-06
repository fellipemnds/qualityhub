import { describe, expect, it } from "vitest";
import {
    comVisao,
    filtrado,
    filtrosDaUrl,
    linkDaLista,
    maisFiltrosLigados,
    parametros,
    SEM_FILTRO,
    semVisao,
} from "./filtros-da-lista";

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

describe("o recorte dos relatórios (C-5 5.4)", () => {
    it("vai para a API como o de, o ate e o publicada, no lugar do período", () => {
        const params = semVisao(
            { ...SEM_FILTRO, periodo: "30", recorte: { de: "2025-12-06", ate: "2026-12-05" } },
            AGORA,
        );

        expect(params).toMatchObject({ de: "2025-12-06", ate: "2026-12-05", publicada: "true" });
        expect(filtrado({ ...SEM_FILTRO, recorte: { de: "2025-12-06", ate: "2026-12-05" } })).toBe(true);
    });

    it("a URL do relatório vira os filtros da lista, e o link volta à mesma URL", () => {
        const url = linkDaLista({ de: "2025-12-06", ate: "2026-12-05" }, { setorId: 3, origem: "OPERACAO" });

        expect(url).toBe("/ncs?de=2025-12-06&ate=2026-12-05&setorId=3&origem=OPERACAO");
        expect(filtrosDaUrl(new URLSearchParams(url.split("?")[1]))).toEqual({
            ...SEM_FILTRO,
            setorId: "3",
            origem: "OPERACAO",
            recorte: { de: "2025-12-06", ate: "2026-12-05" },
        });
    });

    it("o que não é um filtro conhecido fica de fora", () => {
        expect(filtrosDaUrl(new URLSearchParams("origem=INVENTADA&setorId=abc&de=ontem"))).toEqual(SEM_FILTRO);
        expect(filtrosDaUrl(new URLSearchParams("de=2026-01-01"))).toEqual(SEM_FILTRO);
    });
});
