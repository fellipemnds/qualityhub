import { describe, expect, it } from "vitest";
import {
    agruparPendencias,
    caminhoDaPendencia,
    fraseDoDia,
    haQuanto,
    nomesDasPessoas,
    O_ITEM,
    type Pendencia,
    quandoMudou,
    rotuloDaPendencia,
    saudacao,
    textoDoPrazo,
    textoEmDia,
    tiposEmDia,
} from "./pendencias";

const ID = "0192f0c4-0000-7000-8000-000000000001";
const pendencia = (tipo: Pendencia["tipo"], extra: Partial<Pendencia> = {}): Pendencia => ({
    tipo,
    registro: { id: ID, tipo: "ACAO_CORRETIVA", codigo: "AC-2026-0003", estado: "ABERTO" },
    nc: { id: ID, codigo: "NC-2026-0042", titulo: "Vazamento" },
    motivo: null,
    prazo: null,
    situacaoDoPrazo: null,
    texto: "Trocar o fornecedor da junta de vedação da linha 3",
    atualizadoEm: "2026-12-05T13:00:00.000Z",
    responsaveis: [],
    ...extra,
});

describe("textoDoPrazo (pelo dia de São Paulo)", () => {
    const hoje = "2026-12-06";
    it("vencido, ontem, hoje, amanhã, em até 7 dias e depois a data", () => {
        expect(textoDoPrazo("2026-12-04", hoje)).toBe("Vencido há 2 dias");
        expect(textoDoPrazo("2026-12-05", hoje)).toBe("Venceu ontem");
        expect(textoDoPrazo("2026-12-06", hoje)).toBe("Vence hoje");
        expect(textoDoPrazo("2026-12-07", hoje)).toBe("Vence amanhã");
        expect(textoDoPrazo("2026-12-13", hoje)).toBe("Vence em 7 dias");
        expect(textoDoPrazo("2026-12-14", hoje)).toBe("Prazo 14/12/2026");
    });

    it("o prazo da API com a hora zerada em UTC conta pelo dia, sem cair na véspera", () => {
        expect(textoDoPrazo("2026-12-06T00:00:00.000Z", hoje)).toBe("Vence hoje");
    });

    it("conta os dias através da virada do mês e do ano", () => {
        expect(textoDoPrazo("2027-01-02", "2026-12-30")).toBe("Vence em 3 dias");
    });
});

describe("agruparPendencias", () => {
    it("as vencidas vão só para Vencidas, e os grupos vazios somem, na ordem da T-03", () => {
        const itens = [
            pendencia("EXECUTAR", { situacaoDoPrazo: "VENCIDO" }),
            pendencia("APROVAR"),
            pendencia("EXECUTAR", { situacaoDoPrazo: "VENCENDO" }),
            pendencia("CONTINUAR_RASCUNHO"),
        ];
        const grupos = agruparPendencias(itens);
        expect(grupos.map((g) => [g.id, g.itens.length])).toEqual([
            ["VENCIDAS", 1],
            ["APROVAR", 1],
            ["EXECUTAR", 1],
            ["CONTINUAR_RASCUNHO", 1],
        ]);
        expect(grupos.reduce((soma, g) => soma + g.itens.length, 0)).toBe(itens.length);
    });
});

describe("tiposEmDia", () => {
    it("o EDITOR não vê a Triagem nem o Aprovar; os tipos com itens saem", () => {
        expect(tiposEmDia([pendencia("EXECUTAR")], ["EDITOR"])).toEqual([
            "Corrigir",
            "Enviar para fechamento",
            "Rascunhos",
        ]);
    });

    it("a Triagem só para quem define aprovador", () => {
        expect(tiposEmDia([], ["APROVADOR"])).toEqual(["Aprovar", "Verificar", "Triagem"]);
        expect(tiposEmDia([], ["VISUALIZADOR"])).toEqual([]);
    });
});

describe("fraseDoDia", () => {
    it("sem nada, uma, várias, com vencidas e com a lista cortada", () => {
        expect(fraseDoDia([], false)).toBe("Nada espera por você agora.");
        expect(fraseDoDia([pendencia("APROVAR")], false)).toBe("1 coisa espera por você.");
        const duas = [pendencia("APROVAR"), pendencia("EXECUTAR", { situacaoDoPrazo: "VENCIDO" })];
        expect(fraseDoDia(duas, false)).toBe("2 coisas esperam por você. 1 está vencida.");
        expect(fraseDoDia([pendencia("APROVAR")], true)).toBe("1+ coisas esperam por você.");
    });
});

describe("saudacao (pela hora de São Paulo)", () => {
    it("bom dia, boa tarde e boa noite", () => {
        expect(saudacao(new Date("2026-12-06T12:00:00Z"))).toBe("Bom dia"); // 9h
        expect(saudacao(new Date("2026-12-06T18:00:00Z"))).toBe("Boa tarde"); // 15h
        expect(saudacao(new Date("2026-12-07T01:00:00Z"))).toBe("Boa noite"); // 22h
        expect(saudacao(new Date("2026-12-06T06:00:00Z"))).toBe("Boa noite"); // 3h
    });
});

describe("caminhoDaPendencia", () => {
    it("a NC vai para a página dela; o filho, para a do tipo", () => {
        expect(caminhoDaPendencia(pendencia("EXECUTAR"))).toBe(`/acoes-corretivas/${ID}`);
        const nc = pendencia("SUBMETER_FECHAMENTO", {
            registro: { id: ID, tipo: "NAO_CONFORMIDADE", codigo: "NC-1", estado: "ABERTO" },
        });
        expect(caminhoDaPendencia(nc)).toBe(`/ncs/${ID}`);
    });

    it("a menção abre a NC com a Atividade aberta (4.5)", () => {
        const mencionado = pendencia("MENCIONADO", {
            registro: { id: ID, tipo: "NAO_CONFORMIDADE", codigo: "NC-1", estado: "ABERTO" },
        });
        expect(caminhoDaPendencia(mencionado)).toBe(`/ncs/${ID}?atividade=1`);
    });
});

describe("rotuloDaPendencia", () => {
    it("o código e o começo do texto do item; a classificação pelo rótulo do valor; o rascunho sem código", () => {
        expect(rotuloDaPendencia(pendencia("EXECUTAR"))).toBe(
            "AC-2026-0003 · Trocar o fornecedor da junta de vedação…",
        );
        expect(
            rotuloDaPendencia(
                pendencia("APROVAR", {
                    registro: { id: ID, tipo: "CLASSIFICACAO", codigo: "CL-2026-0001", estado: "EM_APROVACAO" },
                    texto: "MAIOR",
                }),
            ),
        ).toBe("CL-2026-0001 · Maior");
        expect(
            rotuloDaPendencia(
                pendencia("CONTINUAR_RASCUNHO", {
                    registro: { id: ID, tipo: "NAO_CONFORMIDADE", codigo: null, estado: "RASCUNHO" },
                    texto: "Rótulo ilegível",
                }),
            ),
        ).toBe("Rascunho · Rótulo ilegível");
        expect(
            rotuloDaPendencia(
                pendencia("VERIFICAR", {
                    registro: { id: ID, tipo: "VERIFICACAO", codigo: "VE-2026-0001", estado: "ABERTO" },
                    texto: "AC-2026-0003",
                }),
            ),
        ).toBe("VE-2026-0001 · da AC-2026-0003");
        expect(
            rotuloDaPendencia(
                pendencia("APROVAR", {
                    registro: { id: ID, tipo: "INVESTIGACAO", codigo: "IV-2026-0007", estado: "EM_APROVACAO" },
                    texto: "A junta resseca",
                }),
            ),
        ).toBe("IV-2026-0007 · A junta resseca");
        expect(O_ITEM.ACAO_CORRETIVA).toBe("a ação");
    });
});

describe("haQuanto e quandoMudou (pelo dia de São Paulo)", () => {
    it("hoje, há 1 dia, há n dias; o Aprovar diz Enviada, os outros, Atualizada", () => {
        // 01h UTC do dia 6 ainda é o dia 5 em São Paulo
        expect(haQuanto("2026-12-06T01:00:00.000Z", "2026-12-05")).toBe("hoje");
        expect(haQuanto("2026-12-05T13:00:00.000Z", "2026-12-06")).toBe("há 1 dia");
        expect(haQuanto("2026-12-01T13:00:00.000Z", "2026-12-06")).toBe("há 5 dias");
        expect(quandoMudou(pendencia("APROVAR"), "2026-12-06")).toBe("Enviada há 1 dia");
        expect(quandoMudou(pendencia("TRIAGEM"), "2026-12-05")).toBe("Atualizada hoje");
    });
});

describe("nomesDasPessoas e textoEmDia", () => {
    const pessoa = (id: string, nome: string) => ({ id, nome });

    it("a pessoa vira Você e vem primeiro; até três nomes inteiros, depois 'e mais'", () => {
        expect(nomesDasPessoas([], "eu")).toBe("");
        expect(nomesDasPessoas([pessoa("eu", "Fulana")], "eu")).toBe("Você");
        expect(nomesDasPessoas([pessoa("c", "Ciclano Reis"), pessoa("eu", "Fulana")], "eu")).toBe(
            "Você e Ciclano Reis",
        );
        expect(nomesDasPessoas([pessoa("a", "Ana"), pessoa("b", "Bia"), pessoa("c", "Caio")], "eu")).toBe(
            "Ana, Bia e Caio",
        );
        expect(
            nomesDasPessoas([pessoa("a", "Ana"), pessoa("b", "Bia"), pessoa("c", "Caio"), pessoa("d", "Davi")], "eu"),
        ).toBe("Ana, Bia e mais 2");
    });

    it("o rodapé lista até três tipos; com mais, os dois primeiros e quantos faltam", () => {
        expect(textoEmDia(["Corrigir"])).toBe("Corrigir: em dia");
        expect(textoEmDia(["Corrigir", "Verificar"])).toBe("Corrigir e Verificar: em dia");
        expect(textoEmDia(["Corrigir", "Verificar", "Executar", "Rascunhos", "Triagem"])).toBe(
            "Corrigir, Verificar e mais 3 tipos: em dia",
        );
    });
});
