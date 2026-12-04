import { describe, it } from "vitest";
import { chamar } from "../../testes/cenarios.js";
import { type EstadoAlcancavel, levarClassificacaoAte } from "../../testes/levar-ate/classificacao.js";

type Contexto = Awaited<ReturnType<typeof levarClassificacaoAte>>;

const acoes = {
    editar: ({ aprovador, classificacao }: Contexto) =>
        chamar(aprovador, "PATCH", `/api/classificacoes/${classificacao.id}`, 409, {
            justificativa: "Tentativa de editar a classificação fora do estado permitido.",
        }),
    publicar: ({ aprovador, classificacao }: Contexto) =>
        chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/publicar`, 409),
    excluir: ({ aprovador, classificacao }: Contexto) =>
        chamar(aprovador, "DELETE", `/api/classificacoes/${classificacao.id}`, 409),
    // Sem portão (Q22): concluir é o passo de ABERTO para FECHADO
    concluir: ({ aprovador, classificacao }: Contexto) =>
        chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/concluir`, 409),
};

type NomeAcao = keyof typeof acoes;

const tabela: { estado: EstadoAlcancavel; proibidas: NomeAcao[] }[] = [
    { estado: "RASCUNHO", proibidas: ["concluir"] },
    { estado: "ABERTO", proibidas: ["excluir", "publicar"] },
    { estado: "FECHADO", proibidas: ["editar", "excluir", "publicar", "concluir"] },
];

describe("Máquina de estados: Classificação", () => {
    it.each(tabela)("$estado recusa as ações proibidas", async ({ estado, proibidas }) => {
        const contexto = await levarClassificacaoAte(estado);
        for (const acao of proibidas) {
            await acoes[acao](contexto);
        }
    });

    // As rotas do portão saíram com ele (Q22): nenhuma responde
    it.each(["submeter", "retirar", "decidir"])("não tem mais a rota %s", async (rota) => {
        const { aprovador, classificacao } = await levarClassificacaoAte("ABERTO");
        await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/${rota}`, 404, {
            decisao: "APROVADO",
        });
    });
});
