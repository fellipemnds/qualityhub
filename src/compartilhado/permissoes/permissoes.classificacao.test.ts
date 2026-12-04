import { describe, it } from "vitest";
import { chamar, perfisDeFora } from "../../testes/cenarios.js";
import { type EstadoAlcancavel, levarClassificacaoAte } from "../../testes/levar-ate/classificacao.js";

// Atribuições do levarClassificacaoAte: o aprovador criou (colaborador); sem portão, ninguém aprova (Q22). O qa, o
// editor e o gerente não estão no item.
async function preparar(estado: EstadoAlcancavel) {
    return { ...(await levarClassificacaoAte(estado)), ...(await perfisDeFora()) };
}

type Contexto = Awaited<ReturnType<typeof preparar>>;
type Quem = "editor" | "aprovador" | "qa" | "gerente" | "admin" | "visualizador" | "semPapel";

const acoes = {
    ver: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "GET", `/api/classificacoes/${contexto.classificacao.id}`, 403),
    criar: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "POST", `/api/nc/${contexto.nc.id}/classificacoes`, 403, {
            valor: "MENOR",
            justificativa: "Tentativa de criar uma classificação sem permissão.",
        }),
    editar: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "PATCH", `/api/classificacoes/${contexto.classificacao.id}`, 403, {
            justificativa: "Tentativa de editar a classificação sem permissão.",
        }),
    excluir: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "DELETE", `/api/classificacoes/${contexto.classificacao.id}`, 403),
    publicar: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "POST", `/api/classificacoes/${contexto.classificacao.id}/publicar`, 403),
    concluir: (contexto: Contexto, quem: Quem) =>
        chamar(contexto[quem], "POST", `/api/classificacoes/${contexto.classificacao.id}/concluir`, 403),
};

type NomeAcao = keyof typeof acoes;

// RN-20: o editor não classifica — é recusado em tudo, mesmo sendo EDITOR. O qa e o gerente têm o papel, mas não estão
// no item.
const tabela: { estado: EstadoAlcancavel; recusas: [NomeAcao, Quem[]][] }[] = [
    {
        estado: "RASCUNHO",
        recusas: [
            ["ver", ["semPapel", "admin"]],
            ["criar", ["editor", "visualizador", "admin"]],
            ["editar", ["editor", "visualizador", "qa", "gerente"]],
            ["excluir", ["editor", "qa", "gerente"]],
            ["publicar", ["editor", "qa", "gerente"]],
        ],
    },
    {
        estado: "ABERTO",
        recusas: [["concluir", ["editor", "qa", "gerente", "visualizador", "admin", "semPapel"]]],
    },
];

describe("Permissões: Classificação", () => {
    it.each(tabela)("$estado recusa quem não tem permissão", async ({ estado, recusas }) => {
        const contexto = await preparar(estado);
        for (const [acao, pessoas] of recusas) {
            for (const quem of pessoas) {
                await acoes[acao](contexto, quem);
            }
        }
    });
});
