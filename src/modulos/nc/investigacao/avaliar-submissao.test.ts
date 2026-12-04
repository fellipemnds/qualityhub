import { describe, expect, it } from "vitest";

import {
    type AcaoNaGuarda,
    avaliarSubmissaoInvestigacao,
    type HipoteseNaGuarda,
    type ItemSubmissaoInvestigacao,
} from "./avaliar-submissao.js";

function acao(dados: Partial<AcaoNaGuarda>): AcaoNaGuarda {
    return { id: "1", codigo: "AC-2026-0001", estado: "ABERTO", planoAprovado: true, ...dados };
}

function hipotese(dados: Partial<HipoteseNaGuarda> = {}): HipoteseNaGuarda {
    return {
        id: "h1",
        descricao: "O calor do almoxarifado resseca a junta",
        numeroIshikawa: 1,
        comoVerificar: "Medir a dureza de 10 juntas do estoque",
        classificacao: "CAUSA_DIRETA",
        ...dados,
    };
}

// Só o item de um requisito, para cada teste olhar o seu
const so = (resultado: ItemSubmissaoInvestigacao[], requisito: ItemSubmissaoInvestigacao["requisito"]) =>
    resultado.filter((item) => item.requisito === requisito);
const planos = (resultado: ItemSubmissaoInvestigacao[]) => so(resultado, "PLANOS_APROVADOS");

// Teste de função pura, como o da guarda da NC: monta as ações, chama a função, confere a lista
describe("avaliarSubmissaoInvestigacao", () => {
    it("sem nenhuma ação: PLANOS_APROVADOS atendido (PRD Q17)", () => {
        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes: [], hipoteses: [hipotese()] });

        // Confere
        expect(planos(resultado)).toMatchObject([{ requisito: "PLANOS_APROVADOS", atendido: true, pendentes: [] }]);
    });

    it("todas as ações com plano aprovado, mesmo já executadas: atendido", () => {
        // Prepara
        const acoes = [acao({ id: "1" }), acao({ id: "2", codigo: "AC-2026-0002", estado: "FECHADO" })];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes, hipoteses: [hipotese()] });

        // Confere
        expect(planos(resultado)).toMatchObject([{ requisito: "PLANOS_APROVADOS", atendido: true, pendentes: [] }]);
    });

    it("ação sem plano aprovado: não atendido, com ela em pendentes (RN-24)", () => {
        // Prepara: uma aprovada e uma ainda em aprovação
        const acoes = [
            acao({ id: "1" }),
            acao({ id: "2", codigo: "AC-2026-0002", estado: "EM_APROVACAO", planoAprovado: false }),
        ];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes, hipoteses: [hipotese()] });

        // Confere
        expect(planos(resultado)).toMatchObject([
            { requisito: "PLANOS_APROVADOS", atendido: false, pendentes: [{ id: "2", codigo: "AC-2026-0002" }] },
        ]);
    });

    it("ação em rascunho conta como pendente, mesmo sem código", () => {
        // Prepara
        const acoes = [acao({ id: "1", codigo: null, estado: "RASCUNHO", planoAprovado: false })];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes, hipoteses: [hipotese()] });

        // Confere
        expect(planos(resultado)).toMatchObject([{ atendido: false, pendentes: [{ id: "1", codigo: null }] }]);
    });

    it("ação cancelada não conta", () => {
        // Prepara
        const acoes = [acao({ id: "1", estado: "CANCELADO", planoAprovado: false })];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes, hipoteses: [hipotese()] });

        // Confere
        expect(planos(resultado)).toMatchObject([{ atendido: true, pendentes: [] }]);
    });

    it("hipóteses completas e uma de causa direta: os dois requisitos atendidos (RN-24, Q26)", () => {
        // Prepara: uma de causa direta e uma sem relação, as duas completas
        const hipoteses = [hipotese(), hipotese({ id: "h2", classificacao: "SEM_RELACAO" })];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes: [], hipoteses });

        // Confere: os três requisitos, na ordem, todos atendidos
        expect(resultado.map((item) => [item.requisito, item.atendido])).toEqual([
            ["PLANOS_APROVADOS", true],
            ["HIPOTESES_COMPLETAS", true],
            ["CAUSA_DIRETA_DEFINIDA", true],
        ]);
    });

    it("hipótese incompleta: cada campo que falta a torna pendente, pelo número da tela (H2, H3...)", () => {
        // Prepara: a 1ª completa; as outras, cada uma sem um campo
        const hipoteses = [
            hipotese(),
            hipotese({ id: "h2", comoVerificar: null }),
            hipotese({ id: "h3", numeroIshikawa: null }),
            hipotese({ id: "h4", classificacao: null }),
            hipotese({ id: "h5", descricao: "  " }),
        ];

        // Chama
        const resultado = avaliarSubmissaoInvestigacao({ acoes: [], hipoteses });

        // Confere
        expect(so(resultado, "HIPOTESES_COMPLETAS")).toMatchObject([
            {
                atendido: false,
                pendentes: [
                    { id: "h2", codigo: "H2" },
                    { id: "h3", codigo: "H3" },
                    { id: "h4", codigo: "H4" },
                    { id: "h5", codigo: "H5" },
                ],
            },
        ]);
    });

    it("sem hipótese de causa direta, ou sem nenhuma hipótese: não atendido (Q26)", () => {
        // Prepara
        const semCausaDireta = [hipotese({ classificacao: "FATOR_CONTRIBUINTE" })];

        // Chama e confere
        expect(
            so(avaliarSubmissaoInvestigacao({ acoes: [], hipoteses: semCausaDireta }), "CAUSA_DIRETA_DEFINIDA"),
        ).toMatchObject([{ atendido: false, pendentes: [] }]);
        expect(so(avaliarSubmissaoInvestigacao({ acoes: [], hipoteses: [] }), "CAUSA_DIRETA_DEFINIDA")).toMatchObject([
            { atendido: false },
        ]);
    });
});
