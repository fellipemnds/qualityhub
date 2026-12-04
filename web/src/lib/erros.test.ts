import { describe, expect, it } from "vitest";
import { explicarErro } from "./erros";

// Corpos copiados de respostas reais da API (ensaio de 2026-12-03)
const VALIDACAO_DA_ROTA = {
    mensagem: "Dados inválidos",
    error: [
        {
            keyword: "too_small",
            instancePath: "/titulo",
            message: "Too small: expected string to have >=5 characters",
            params: { origin: "string", minimum: 5, inclusive: true },
        },
        {
            keyword: "too_small",
            instancePath: "/nome",
            message: "Too small: expected string to have >=1 characters",
            params: { origin: "string", minimum: 1, inclusive: true },
        },
        {
            keyword: "invalid_type",
            instancePath: "/setorId",
            message: "Invalid input: expected number, received string",
            params: { expected: "number" },
        },
        {
            keyword: "custom",
            instancePath: "/detectadoEm",
            message: "Data de detecção não pode ser no futuro",
            params: {},
        },
        {
            keyword: "invalid_value",
            instancePath: "/origem",
            message: 'Invalid option: expected one of "AUDITORIA_INTERNA"|"OPERACAO"',
            params: { values: ["AUDITORIA_INTERNA", "OPERACAO"] },
        },
        {
            keyword: "too_big",
            instancePath: "/cliente",
            message: "Too big: expected string to have <=200 characters",
            params: { origin: "string", maximum: 200, inclusive: true },
        },
        {
            keyword: "invalid_format",
            instancePath: "/email",
            message: "Invalid email address",
            params: { origin: "string", format: "email" },
        },
        {
            keyword: "too_small",
            instancePath: "/papeis",
            message: "Too small: expected array to have >=1 items",
            params: { origin: "array", minimum: 1, inclusive: true },
        },
    ],
};

describe("explicarErro", () => {
    it("número positivo: um id não escolhido é obrigatório; outro número, maior que o mínimo", () => {
        const corpo = {
            mensagem: "Dados inválidos",
            error: [
                {
                    keyword: "too_small",
                    instancePath: "/setorId",
                    message: "Too small: expected number to be >0",
                    params: { origin: "number", minimum: 0, inclusive: false },
                },
                {
                    keyword: "too_small",
                    instancePath: "/diasParaVerificar",
                    message: "Too small: expected number to be >0",
                    params: { origin: "number", minimum: 0, inclusive: false },
                },
            ],
        };
        const { itens } = explicarErro(400, corpo);
        expect(itens[0]).toBe("Setor: é obrigatório.");
        expect(itens[1]).toMatch(/precisa ser maior que 0\.$/);
    });

    it("o 400 da rota: cada campo com o nome da tela e a regra em português", () => {
        expect(explicarErro(400, VALIDACAO_DA_ROTA)).toEqual({
            titulo: "Confira os campos:",
            itens: [
                "Título: precisa ter pelo menos 5 caracteres.",
                "Nome: é obrigatório.",
                "Setor: valor inválido.",
                "Data de detecção não pode ser no futuro.",
                "Origem: escolha uma das opções.",
                "Cliente: pode ter no máximo 200 caracteres.",
                "E-mail: e-mail inválido.",
                "Papéis: escolha pelo menos um.",
            ],
        });
    });

    it("o 400 de um .parse() do service (o formato do ZodError, com path e code)", () => {
        const corpo = {
            mensagem: "Dados inválidos",
            error: [
                {
                    code: "invalid_type",
                    path: ["riscosRevisados"],
                    message: "Invalid input: expected string, received null",
                },
                { code: "too_small", path: ["mudancasSGQ"], origin: "string", minimum: 1, message: "Too small" },
            ],
        };
        expect(explicarErro(400, corpo).itens).toEqual([
            "Riscos revisados: é obrigatório.",
            "Mudanças no SGQ: é obrigatório.",
        ]);
    });

    it("o 409 de uma guarda: a mensagem e o que falta, como o backend escreveu", () => {
        const corpo = {
            mensagem: "Ainda falta o que está na lista para submeter esta Não Conformidade para fechamento.",
            error: [
                {
                    requisito: "CLASSIFICACAO_FECHADA",
                    atendido: false,
                    mensagem: "Fechar a classificação",
                    pendentes: [],
                },
                { requisito: "APROVADOR_DEFINIDO", atendido: false, mensagem: "Definir o aprovador", pendentes: [] },
            ],
        };
        expect(explicarErro(409, corpo)).toEqual({
            titulo: "Ainda falta o que está na lista para submeter esta Não Conformidade para fechamento.",
            itens: ["Fechar a classificação", "Definir o aprovador"],
        });
    });

    it("o 409 de uma guarda com os itens pendentes: a mensagem leva os códigos (J4, a ação do plano)", () => {
        const corpo = {
            mensagem: "Ainda falta o que está na lista para submeter esta investigação.",
            error: [
                {
                    requisito: "PLANOS_APROVADOS",
                    atendido: false,
                    mensagem: "Falta aprovar o plano das ações corretivas",
                    pendentes: [
                        { id: "a", codigo: "AC-2026-0003" },
                        { id: "b", codigo: null },
                    ],
                },
            ],
        };
        expect(explicarErro(409, corpo).itens).toEqual([
            "Falta aprovar o plano das ações corretivas: AC-2026-0003, Rascunho",
        ]);
    });

    it("o 409 da RN-43 (os itens da pessoa) e da RN-44 (as pessoas do setor)", () => {
        expect(
            explicarErro(409, {
                mensagem: "Esta pessoa ainda é aprovadora dos itens da lista: reatribua o aprovador deles antes.",
                error: [
                    { id: "a", codigo: "NC-2026-0042", tipo: "NAO_CONFORMIDADE", estado: "ABERTO" },
                    { id: "b", codigo: null, tipo: "CONTENCAO", estado: "RASCUNHO" },
                ],
            }).itens,
        ).toEqual(["NC-2026-0042 · Não Conformidade", "Rascunho · Contenção"]);
        expect(
            explicarErro(409, {
                mensagem: "Ainda há pessoas ativas neste setor: mude o setor delas antes de desativar.",
                error: [
                    { id: "c", nome: "Ana Souza" },
                    { id: "d", nome: "Beto Lima" },
                ],
            }).itens,
        ).toEqual(["Ana Souza", "Beto Lima"]);
    });

    it("o 409 sem lista (o item mudou no meio, B19): só a mensagem", () => {
        expect(explicarErro(409, { mensagem: "O item mudou enquanto você editava." })).toEqual({
            titulo: "O item mudou enquanto você editava.",
            itens: [],
        });
    });

    it("os outros códigos: uma frase da tela, sem o texto técnico", () => {
        expect(explicarErro(403, { mensagem: "403 Forbidden" }).titulo).toBe("Você não tem permissão para isso.");
        expect(explicarErro(404, { mensagem: "Recurso não encontrado" }).titulo).toBe(
            "Não encontramos este item. Ele pode ter sido excluído.",
        );
        expect(explicarErro(500, { mensagem: "Erro interno do servidor." }).titulo).toBe(
            "Algo deu errado no servidor. Tente de novo.",
        );
    });

    it("corpo inesperado (sem mensagem): a frase genérica do código", () => {
        expect(explicarErro(500, "<html>")).toEqual({
            titulo: "Algo deu errado no servidor. Tente de novo.",
            itens: [],
        });
        expect(explicarErro(418, null)).toEqual({ titulo: "Não deu certo. Tente de novo.", itens: [] });
    });
});
