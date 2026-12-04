import { describe, expect, it } from "vitest";
import {
    andamentoDaAcao,
    causasNumeradas,
    conteudoDaA3,
    estadoDasHipoteses,
    estadoDoCheck,
    etapasDaA3,
    PORQUES,
    telaDaA3,
} from "./a3";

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
            etapasDaA3(a, { contramedidas: 0, hipoteses: "vazia", check: "vazia" }).map((e) => [e.id, e.estado]),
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
            check: "vazia",
        });
        a.porques = ["1", "2", "3", "4", "5"];
        a.ishikawa.medicao = ["Paquímetro descalibrado"];
        a.causaRaiz = "Sem troca";
        const depois = Object.fromEntries(
            etapasDaA3(a, { contramedidas: 1, hipoteses: "parcial", check: "parcial" }).map((e) => [e.id, e.estado]),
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

    // O Check de efetividade (516:71890): cada ação passa por Plano, Execução e Verificação, e o resumo da linha curta é
    // o último passo dado (ou o primeiro, se nenhum foi)
    it("o andamento de uma ação, passo a passo", () => {
        const acao = { estado: "ABERTO", planoAprovado: false, verificacao: null } as const;
        const passos = (a: Parameters<typeof andamentoDaAcao>[0]) =>
            andamentoDaAcao(a).passos.map((p) => `${p.nome}: ${p.situacao} (${p.texto})`);

        expect(passos(acao)).toEqual([
            "Plano: edita (em edição)",
            "Execução: fazer (a fazer)",
            "Verificação: fazer (nasce ao finalizar a execução)",
        ]);
        expect(andamentoDaAcao(acao).resumo).toBe("Plano em edição");
        expect(andamentoDaAcao({ ...acao, estado: "EM_APROVACAO" }).resumo).toBe("Plano em aprovação");
        expect(andamentoDaAcao({ ...acao, planoAprovado: true }).resumo).toBe("Plano aprovado");

        const verificada = {
            estado: "FECHADO",
            planoAprovado: true,
            verificacao: { estado: "FECHADO", resultado: "PARCIALMENTE_EFICAZ" },
        } as const;
        expect(passos(verificada)).toEqual([
            "Plano: feito (aprovado)",
            "Execução: feito (feita)",
            "Verificação: feito (parcialmente eficaz)",
        ]);
        expect(andamentoDaAcao({ ...verificada, verificacao: { estado: "ABERTO", resultado: null } }).resumo).toBe(
            "Execução feita",
        );
        expect(andamentoDaAcao({ ...acao, estado: "CANCELADO" }).resumo).toBe("Cancelada");
    });

    it("a etapa do Check: cheia quando toda ação não cancelada já foi verificada", () => {
        const verificada = { estado: "FECHADO", verificacao: { estado: "FECHADO" } } as const;
        const emCurso = { estado: "ABERTO", verificacao: null } as const;
        const cancelada = { estado: "CANCELADO", verificacao: null } as const;

        expect(estadoDoCheck([])).toBe("vazia");
        expect(estadoDoCheck([cancelada])).toBe("vazia");
        expect(estadoDoCheck([emCurso])).toBe("parcial");
        expect(estadoDoCheck([verificada, emCurso])).toBe("parcial");
        expect(estadoDoCheck([verificada, cancelada])).toBe("cheia");
    });
});
