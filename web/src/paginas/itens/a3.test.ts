import { describe, expect, it } from "vitest";
import { causasNumeradas, conteudoDaA3, estadoDasHipoteses, etapasDaA3, PORQUES, telaDaA3 } from "./a3";

const vazia = { realProblema: null, conteudo: null, causaDireta: null, causaRaiz: null };

describe("a A3 no conteudo da investigação", () => {
    it("lê a investigação vazia com as seis categorias e os cinco porquês em branco", () => {
        const a = telaDaA3(vazia);
        expect(Object.values(a.ishikawa)).toEqual([[], [], [], [], [], []]);
        expect(a.porques).toEqual(["", "", "", "", ""]);
        expect(a.textoLivre).toBe("");
    });

    it("guarda o texto livre da investigação básica (T18), e o devolve só enquanto tiver algo", () => {
        const a = telaDaA3({ ...vazia, conteudo: { textoLivre: "Notas da sexta" } });
        expect(a.textoLivre).toBe("Notas da sexta");
        expect(conteudoDaA3(a).textoLivre).toBe("Notas da sexta");
        expect(conteudoDaA3({ ...a, textoLivre: "  " })).not.toHaveProperty("textoLivre");
    });

    it("ida e volta: tira as causas vazias e mantém os porquês na posição", () => {
        const a = telaDaA3(vazia);
        a.ishikawa.maquina = [" Broca gasta ", ""];
        a.porques = ["", "Sem troca programada", "", "", ""];
        const conteudo = conteudoDaA3(a);
        expect(conteudo.ishikawa.maquina).toEqual(["Broca gasta"]);
        expect(conteudo.porques).toEqual(["", "Sem troca programada", "", "", ""]);
        expect(telaDaA3({ ...vazia, conteudo }).ishikawa.maquina).toEqual(["Broca gasta"]);
    });

    it("ignora o que não tem a forma esperada (o conteudo é livre no backend)", () => {
        const a = telaDaA3({ ...vazia, conteudo: { ishikawa: { metodo: ["ok", 3] }, porques: "x" } });
        expect(a.ishikawa.metodo).toEqual(["ok"]);
        expect(a.porques).toHaveLength(PORQUES);
    });

    it("numera as causas na ordem das categorias, sem contar as vazias", () => {
        const a = telaDaA3(vazia);
        a.ishikawa.material = ["Aço fora da dureza"];
        a.ishikawa.metodo = ["Sem instrução", " "];
        a.ishikawa.maquina = ["Broca gasta"];
        expect(causasNumeradas(a)).toEqual([
            { numero: 1, categoria: "Método", causa: "Sem instrução" },
            { numero: 2, categoria: "Máquina", causa: "Broca gasta" },
            { numero: 3, categoria: "Material", causa: "Aço fora da dureza" },
        ]);
    });

    it("o índice: vazia, parcial abaixo do mínimo e cheia", () => {
        const a = telaDaA3(vazia);
        a.percepcaoInicial = "Tampas com rebarba";
        a.realProblema = "Rebarba";
        a.causaDireta = "Broca gasta";
        a.causaRaiz = "Não havia troca programada de ferramenta.";
        a.porques = ["1", "2", "", "", ""];
        const estado = Object.fromEntries(
            etapasDaA3(a, { contramedidas: 0, hipoteses: "vazia" }).map((e) => [e.id, e.estado]),
        );
        expect(estado).toEqual({
            percepcaoInicial: "cheia",
            descricao: "vazia",
            realProblema: "parcial",
            ishikawa: "vazia",
            hipoteses: "vazia",
            causaDireta: "parcial",
            porques: "parcial",
            causaRaiz: "cheia",
            contramedidas: "vazia",
        });
        a.porques = ["1", "2", "3", "4", "5"];
        a.ishikawa.medicao = ["Paquímetro descalibrado"];
        a.causaRaiz = "Sem troca";
        const depois = Object.fromEntries(
            etapasDaA3(a, { contramedidas: 1, hipoteses: "parcial" }).map((e) => [e.id, e.estado]),
        );
        expect([depois.porques, depois.ishikawa, depois.contramedidas]).toEqual(["cheia", "cheia", "cheia"]);
        expect(depois.causaRaiz).toBe("parcial");
    });

    it("as hipóteses: completas como o envio pede (todas com os quatro campos e ao menos uma causa direta, M6)", () => {
        expect(estadoDasHipoteses([])).toBe("vazia");
        const completa = {
            descricao: "Broca gasta",
            numeroIshikawa: 1,
            comoVerificar: "Trocar a broca e medir",
            classificacao: "CAUSA_DIRETA",
        };
        expect(estadoDasHipoteses([completa])).toBe("cheia");
        expect(estadoDasHipoteses([completa, { ...completa, classificacao: "SEM_RELACAO" }])).toBe("cheia");
        expect(estadoDasHipoteses([completa, { ...completa, classificacao: null }])).toBe("parcial");
        expect(estadoDasHipoteses([{ ...completa, descricao: "  " }])).toBe("parcial");
        expect(estadoDasHipoteses([{ ...completa, numeroIshikawa: null }])).toBe("parcial");
        expect(estadoDasHipoteses([{ ...completa, comoVerificar: " " }])).toBe("parcial");
        expect(estadoDasHipoteses([{ ...completa, classificacao: "FATOR_CONTRIBUINTE" }])).toBe("parcial");
    });
});
