import { describe, expect, it } from "vitest";
import type { OQueFalta200 } from "@/api/gerado";
import { itensDoQueFalta } from "./o-que-falta";

const NADA: OQueFalta200 = { acao: "SUBMETER", semAprovador: false, guarda: [], campos: [] };

describe("itensDoQueFalta", () => {
    it("nada falta: lista vazia", () => {
        expect(itensDoQueFalta(NADA)).toEqual([]);
    });

    it("o aprovador, a guarda e os campos, nessa ordem, com o nome da tela", () => {
        const itens = itensDoQueFalta(
            {
                ...NADA,
                semAprovador: true,
                guarda: [
                    {
                        requisito: "CAUSA_DIRETA_DEFINIDA",
                        atendido: false,
                        mensagem: "Ao menos uma hipótese de causa direta",
                        pendentes: [],
                    },
                ],
                campos: [
                    {
                        code: "invalid_type",
                        path: ["descricao"],
                        message: "Invalid input: expected string, received null",
                    },
                    { code: "invalid_type", path: ["prazo"], message: "Invalid input: expected date, received null" },
                ],
            },
            { descricao: "O que será feito" },
        );

        expect(itens).toEqual([
            "Aprovador: ainda não definido.",
            "Ao menos uma hipótese de causa direta",
            "O que será feito: é obrigatório.",
            "Prazo: é obrigatório.",
        ]);
    });

    it("o mesmo item duas vezes aparece uma", () => {
        const nulo = { code: "invalid_type", path: ["executadoEm"], message: "received null" };
        expect(itensDoQueFalta({ ...NADA, campos: [nulo, nulo] })).toEqual(["Executada em: é obrigatório."]);
    });
});
