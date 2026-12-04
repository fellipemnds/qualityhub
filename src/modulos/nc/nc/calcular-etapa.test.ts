import { describe, expect, it } from "vitest";

import { calcularEtapa, type DadosEtapaNC, EtapaNC } from "./calcular-etapa.js";

const HOJE = new Date("2026-12-10T00:00:00.000Z");
const ONTEM = new Date("2026-12-09T00:00:00.000Z");

const fechado = (codigo: string) => ({ id: codigo, codigo, estado: "FECHADO" as const });
const aberto = (codigo: string) => ({ id: codigo, codigo, estado: "ABERTO" as const });
const cancelado = (codigo: string) => ({ id: codigo, codigo, estado: "CANCELADO" as const });

// Uma NC aberta com todos os filhos atendidos e nada depois do fechamento: cada caso muda só o que testa
function base(): DadosEtapaNC {
    return {
        estado: "ABERTO",
        classificacoes: [fechado("CL-1")],
        investigacoes: [fechado("IV-1")],
        contencoes: [fechado("CT-1")],
        acoes: [],
        verificacoes: [],
        reaberturas: 0,
    };
}

// As 10 regras do fluxo-app.md §4, na ordem: vale a primeira verdadeira
describe("calcularEtapa: a etapa", () => {
    it.each<[string, Partial<DadosEtapaNC>, EtapaNC]>([
        ["1 · rascunho", { estado: "RASCUNHO", classificacoes: [] }, EtapaNC.RASCUNHO],
        ["3 · em aprovação", { estado: "EM_APROVACAO" }, EtapaNC.AGUARDANDO_APROVACAO_FECHAMENTO],
        ["4 · sem classificação fechada", { classificacoes: [aberto("CL-1")] }, EtapaNC.AGUARDANDO_CLASSIFICACAO],
        ["4 · sem classificação nenhuma", { classificacoes: [] }, EtapaNC.AGUARDANDO_CLASSIFICACAO],
        [
            "4 vem antes da 5 e da 6",
            { classificacoes: [], investigacoes: [], contencoes: [aberto("CT-2")] },
            EtapaNC.AGUARDANDO_CLASSIFICACAO,
        ],
        ["5 · sem investigação", { investigacoes: [] }, EtapaNC.EM_INVESTIGACAO],
        ["5 · só investigação cancelada", { investigacoes: [cancelado("IV-1")] }, EtapaNC.EM_INVESTIGACAO],
        [
            "5 · uma fechada e outra aberta",
            { investigacoes: [fechado("IV-1"), aberto("IV-2")] },
            EtapaNC.EM_INVESTIGACAO,
        ],
        [
            "5 vem antes da 6",
            { investigacoes: [aberto("IV-1")], contencoes: [aberto("CT-1")] },
            EtapaNC.EM_INVESTIGACAO,
        ],
        ["6 · contenção pendente", { contencoes: [fechado("CT-1"), aberto("CT-2")] }, EtapaNC.AGUARDANDO_CONTENCAO],
        ["7 · filhos atendidos", {}, EtapaNC.PRONTA_PARA_FECHAMENTO],
        [
            "7 · investigação cancelada não conta, havendo uma fechada",
            { investigacoes: [fechado("IV-1"), cancelado("IV-2")], contencoes: [cancelado("CT-1")] },
            EtapaNC.PRONTA_PARA_FECHAMENTO,
        ],
        [
            "8 · fechada com ação em execução",
            { estado: "FECHADO", acoes: [{ estado: "ABERTO", prazo: null }] },
            EtapaNC.FECHADA_ACAO_EM_EXECUCAO,
        ],
        [
            "8 vem antes da 9",
            {
                estado: "FECHADO",
                acoes: [{ estado: "EM_APROVACAO", prazo: null }],
                verificacoes: [{ estado: "ABERTO", prazo: null }],
            },
            EtapaNC.FECHADA_ACAO_EM_EXECUCAO,
        ],
        [
            "9 · fechada com verificação em aberto",
            {
                estado: "FECHADO",
                acoes: [{ estado: "FECHADO", prazo: null }],
                verificacoes: [{ estado: "ABERTO", prazo: null }],
            },
            EtapaNC.FECHADA_EM_VERIFICACAO,
        ],
        [
            "10 · fechada, nada pendente",
            {
                estado: "FECHADO",
                acoes: [
                    { estado: "FECHADO", prazo: null },
                    { estado: "CANCELADO", prazo: null },
                ],
                verificacoes: [{ estado: "FECHADO", prazo: null }],
            },
            EtapaNC.CONCLUIDA,
        ],
        ["10 · fechada, sem ação nenhuma", { estado: "FECHADO" }, EtapaNC.CONCLUIDA],
        // Regra 2: a cancelada mostra onde parou (a primeira das regras 4 a 7)
        [
            "2 · cancelada sem classificação",
            { estado: "CANCELADO", classificacoes: [] },
            EtapaNC.AGUARDANDO_CLASSIFICACAO,
        ],
        ["2 · cancelada em investigação", { estado: "CANCELADO", investigacoes: [] }, EtapaNC.EM_INVESTIGACAO],
        ["2 · cancelada com os filhos atendidos", { estado: "CANCELADO" }, EtapaNC.PRONTA_PARA_FECHAMENTO],
    ])("%s", (_nome, mudanca, esperada) => {
        expect(calcularEtapa({ ...base(), ...mudanca }, HOJE).etapa).toBe(esperada);
    });
});

describe("calcularEtapa: os indicadores", () => {
    it.each<[string, Partial<DadosEtapaNC>, boolean]>([
        ["contenção aberta", { contencoes: [aberto("CT-1")] }, true],
        ["contenção em aprovação", { contencoes: [{ id: "c", codigo: "CT-1", estado: "EM_APROVACAO" }] }, true],
        [
            "contenção em aprovação com a NC fechada",
            { estado: "FECHADO", contencoes: [{ id: "c", codigo: "CT-1", estado: "EM_APROVACAO" }] },
            true,
        ],
        ["contenção em rascunho não conta", { contencoes: [{ id: "c", codigo: null, estado: "RASCUNHO" }] }, false],
        ["contenções fechadas e canceladas", { contencoes: [fechado("CT-1"), cancelado("CT-2")] }, false],
    ])("contenção em andamento · %s", (_nome, mudanca, esperado) => {
        expect(calcularEtapa({ ...base(), ...mudanca }, HOJE).contencaoEmAndamento).toBe(esperado);
    });

    it.each<[string, Partial<DadosEtapaNC>, boolean]>([
        ["ação aberta com prazo ontem", { acoes: [{ estado: "ABERTO", prazo: ONTEM }] }, true],
        ["ação aberta com prazo hoje", { acoes: [{ estado: "ABERTO", prazo: HOJE }] }, false],
        ["ação fechada com prazo ontem", { acoes: [{ estado: "FECHADO", prazo: ONTEM }] }, false],
        ["ação cancelada com prazo ontem", { acoes: [{ estado: "CANCELADO", prazo: ONTEM }] }, false],
        ["ação sem prazo", { acoes: [{ estado: "ABERTO", prazo: null }] }, false],
        ["verificação aberta com prazo ontem", { verificacoes: [{ estado: "ABERTO", prazo: ONTEM }] }, true],
        ["verificação fechada com prazo ontem", { verificacoes: [{ estado: "FECHADO", prazo: ONTEM }] }, false],
    ])("prazo vencido · %s", (_nome, mudanca, esperado) => {
        expect(calcularEtapa({ ...base(), ...mudanca }, HOJE).prazoVencido).toBe(esperado);
    });

    it("prazo vencido: compara o dia, não a hora (prazo de hoje, às 23h, não venceu)", () => {
        const fimDoDia = new Date("2026-12-10T23:00:00.000Z");
        const dados = { ...base(), acoes: [{ estado: "ABERTO" as const, prazo: HOJE }] };
        expect(calcularEtapa(dados, fimDoDia).prazoVencido).toBe(false);
    });

    it.each([
        [0, false],
        [1, true],
        [3, true],
    ])("reaberta · %i reaberturas", (reaberturas, esperado) => {
        expect(calcularEtapa({ ...base(), reaberturas }, HOJE).reaberta).toBe(esperado);
    });
});
