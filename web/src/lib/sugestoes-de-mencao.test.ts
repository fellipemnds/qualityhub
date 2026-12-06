import { describe, expect, it } from "vitest";
import type { ListarAnexosDaNC200ItensDaPaginaItem } from "@/api/gerado";
import { proximoIndice, sugestoesDeItensEAnexos, sugestoesDePessoas } from "@/lib/sugestoes-de-mencao";

const ID = "00000000-0000-4000-8000-000000000001";

describe("sugestoesDePessoas", () => {
    it("o @ mostra o nome e o setor", () => {
        const setor = { id: 1, nome: "Qualidade" };
        expect(sugestoesDePessoas([{ id: ID, nome: "Ana", apelido: null, foto: null, setor }])).toEqual([
            { no: "mencaoPessoa", id: ID, rotulo: "Ana", detalhe: "Qualidade" },
        ]);
    });

    it("com apelido, o @ mostra o apelido e, embaixo, o nome completo e o setor", () => {
        const setor = { id: 1, nome: "Qualidade" };
        expect(sugestoesDePessoas([{ id: ID, nome: "Isabela Martins", apelido: "Bel", foto: null, setor }])).toEqual([
            { no: "mencaoPessoa", id: ID, rotulo: "Bel", detalhe: "Isabela Martins · Qualidade" },
        ]);
    });
});

describe("sugestoesDeItensEAnexos", () => {
    const anexo: ListarAnexosDaNC200ItensDaPaginaItem = {
        id: ID,
        registroId: ID,
        nomeOriginal: "foto.png",
        tipoMime: "image/png",
        tamanhoBytes: 10,
        enviadoEm: "2026-12-05T10:00:00.000Z",
        enviadoPor: { id: ID, nome: "Ana", apelido: null, foto: null },
    };

    it("os itens com código primeiro, com o tipo (o ícone do menu), depois os anexos; sem texto, o tipo do item", () => {
        const lista = sugestoesDeItensEAnexos(
            [
                { id: "a", tipo: "ACAO_CORRETIVA", codigo: "AC-2026-0001", texto: " Trocar a peça " },
                { id: "b", tipo: "CONTENCAO", codigo: "CT-2026-0002", texto: null },
            ],
            [anexo],
        );
        expect(lista).toEqual([
            { no: "mencaoItem", id: "a", rotulo: "AC-2026-0001", detalhe: "Trocar a peça", tipo: "ACAO_CORRETIVA" },
            { no: "mencaoItem", id: "b", rotulo: "CT-2026-0002", detalhe: expect.any(String), tipo: "CONTENCAO" },
            { no: "mencaoAnexo", id: ID, rotulo: "foto.png", detalhe: "Anexo" },
        ]);
        expect(lista[1]?.detalhe).not.toBe("");
    });

    it("a classificação mostra o valor como a tela escreve", () => {
        expect(
            sugestoesDeItensEAnexos([{ id: "a", tipo: "CLASSIFICACAO", codigo: "CL-2026-0001", texto: "MAIOR" }], [])[0]
                ?.detalhe,
        ).toBe("Maior");
    });

    it("um item sem código não entra (rascunho não se menciona, D-6)", () => {
        expect(sugestoesDeItensEAnexos([{ id: "a", tipo: "CONTENCAO", codigo: null, texto: "x" }], [])).toEqual([]);
    });
});

describe("proximoIndice", () => {
    it("as setas dão a volta na lista", () => {
        expect(proximoIndice(2, 3, 1)).toBe(0);
        expect(proximoIndice(0, 3, -1)).toBe(2);
        expect(proximoIndice(0, 0, 1)).toBe(0);
    });
});
