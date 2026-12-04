import { describe, expect, it } from "vitest";
import { type AcaoDoItem, acoesDisponiveis, type ContextoDaAcao } from "./acoes-disponiveis";

const editor = { papeis: ["EDITOR"], colaborador: true, aprovador: false } as const;
const aprovador = { papeis: ["APROVADOR"], colaborador: false, aprovador: true } as const;
const gerenteDeFora = { papeis: ["GERENTE"], colaborador: false, aprovador: false } as const;
const editorDeFora = { papeis: ["EDITOR"], colaborador: false, aprovador: false } as const;
const visualizador = { papeis: ["VISUALIZADOR"], colaborador: false, aprovador: false } as const;

const nc = (estado: ContextoDaAcao["estado"], quem: Omit<ContextoDaAcao, "tipo" | "estado">): ContextoDaAcao => ({
    tipo: "NAO_CONFORMIDADE",
    estado,
    ...quem,
    papeis: [...quem.papeis],
});

// A tabela do fluxo-app.md §7, caso a caso
describe("acoesDisponiveis: a NC", () => {
    it.each<[string, ContextoDaAcao, AcaoDoItem[]]>([
        ["rascunho, o colaborador", nc("RASCUNHO", editor), ["PUBLICAR", "SALVAR", "EXCLUIR_RASCUNHO"]],
        ["rascunho, o editor de fora", nc("RASCUNHO", editorDeFora), []],
        ["rascunho, o gerente de fora: não cancela rascunho (RN-06)", nc("RASCUNHO", gerenteDeFora), []],
        ["aberta, o colaborador", nc("ABERTO", editor), ["SUBMETER", "SALVAR"]],
        ["aberta, o aprovador", nc("ABERTO", aprovador), ["CANCELAR"]],
        ["aberta, o gerente de fora cancela", nc("ABERTO", gerenteDeFora), ["CANCELAR"]],
        ["aberta, o visualizador", nc("ABERTO", visualizador), []],
        ["em aprovação, o aprovador", nc("EM_APROVACAO", aprovador), ["APROVAR", "REPROVAR", "CANCELAR"]],
        ["em aprovação, o colaborador retira (RN-48)", nc("EM_APROVACAO", editor), ["RETIRAR"]],
        ["em aprovação, o gerente de fora: cancela, mas não decide", nc("EM_APROVACAO", gerenteDeFora), ["CANCELAR"]],
        ["fechada, qualquer aprovador reabre", nc("FECHADO", { ...aprovador, aprovador: false }), ["REABRIR"]],
        ["fechada, o colaborador editor", nc("FECHADO", editor), []],
        ["cancelada, ninguém faz nada", nc("CANCELADO", { ...gerenteDeFora, colaborador: true }), []],
    ])("%s", (_nome, contexto, esperado) => {
        expect(acoesDisponiveis(contexto)).toEqual(esperado);
    });

    it("quem é colaborador e aprovador da NC submete, decide e cancela no estado de cada um", () => {
        const os2 = { papeis: ["EDITOR", "APROVADOR"] as ContextoDaAcao["papeis"], colaborador: true, aprovador: true };
        expect(acoesDisponiveis(nc("ABERTO", os2))).toEqual(["SUBMETER", "SALVAR", "CANCELAR"]);
        expect(acoesDisponiveis(nc("EM_APROVACAO", os2))).toEqual(["APROVAR", "REPROVAR", "RETIRAR", "CANCELAR"]);
    });
});

describe("acoesDisponiveis: os filhos", () => {
    // Sem portão (Q22): quem classificou conclui, como na Verificação; não há o que aprovar nem retirar
    it("a Classificação é de quem classifica (RN-20), conclui sem portão e não se cancela", () => {
        const contexto: ContextoDaAcao = {
            tipo: "CLASSIFICACAO",
            estado: "ABERTO",
            papeis: ["APROVADOR"],
            colaborador: true,
            aprovador: false,
        };
        expect(acoesDisponiveis(contexto)).toEqual(["CONCLUIR", "SALVAR"]);
        expect(acoesDisponiveis({ ...contexto, papeis: ["EDITOR"] })).toEqual([]);
        expect(acoesDisponiveis({ ...contexto, colaborador: false })).toEqual([]);
        expect(acoesDisponiveis({ ...contexto, estado: "EM_APROVACAO", papeis: ["GERENTE"] })).toEqual([]);
    });

    it("a Ação Corretiva troca o Submeter pelo Finalizar quando o plano está aprovado", () => {
        const contexto: ContextoDaAcao = { tipo: "ACAO_CORRETIVA", estado: "ABERTO", ...editor, papeis: ["EDITOR"] };
        expect(acoesDisponiveis(contexto)).toEqual(["SUBMETER", "SALVAR"]);
        expect(acoesDisponiveis({ ...contexto, planoAprovado: true })).toEqual(["FINALIZAR_EXECUCAO", "SALVAR"]);
    });

    // Editar a verificação também é do colaborador com CONCLUIR_VERIFICACAO (verificacao.service.ts:27), não do EDITOR
    it("a Verificação conclui e se edita pelo colaborador com papel de aprovador, sem portão", () => {
        const contexto: ContextoDaAcao = {
            tipo: "VERIFICACAO",
            estado: "ABERTO",
            papeis: ["APROVADOR"],
            colaborador: true,
            aprovador: false,
        };
        expect(acoesDisponiveis(contexto)).toEqual(["CONCLUIR", "SALVAR"]);
        expect(acoesDisponiveis({ ...contexto, papeis: ["EDITOR"] })).toEqual([]);
    });

    it("só a NC reabre", () => {
        const contexto: ContextoDaAcao = { tipo: "CONTENCAO", estado: "FECHADO", ...aprovador, papeis: ["APROVADOR"] };
        expect(acoesDisponiveis(contexto)).toEqual([]);
    });
});
