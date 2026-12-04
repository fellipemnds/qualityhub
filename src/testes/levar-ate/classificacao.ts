import { expect } from "vitest";
import type { EstadoRegistro } from "../../compartilhado/entidades/estados.js";
import { chamar, ncPublicada } from "../cenarios.js";

// A Classificação não tem rota de cancelar, nem portão (Q22): CANCELADO e EM_APROVACAO não são alcançáveis
export type EstadoAlcancavel = Exclude<EstadoRegistro, "CANCELADO" | "EM_APROVACAO">;

// RN-20: quem cria, edita, publica e conclui é o APROVADOR ou o GERENTE (ação CLASSIFICAR), colaborador do item. Sem
// portão, ela não tem aprovador: quem classifica conclui direto (Q22)
export async function levarClassificacaoAte(estado: EstadoAlcancavel) {
    const cenario = await ncPublicada();
    const { aprovador, nc } = cenario;

    // Degrau 1: Rascunho
    const classificacao = await chamar(aprovador, "POST", `/api/nc/${nc.id}/classificacoes`, 201, {
        valor: "MAIOR",
        justificativa: "Vazamento afeta a segurança operacional e a qualidade do produto entregue ao cliente.",
    });

    expect(await chamar(aprovador, "GET", `/api/classificacoes/${classificacao.id}`, 200)).toMatchObject({
        estado: "RASCUNHO",
    });
    if (estado === "RASCUNHO") return { ...cenario, classificacao };

    // Degrau 2: Aberto
    await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/publicar`, 200);

    expect(await chamar(aprovador, "GET", `/api/classificacoes/${classificacao.id}`, 200)).toMatchObject({
        estado: "ABERTO",
    });

    if (estado === "ABERTO") return { ...cenario, classificacao };

    // Degrau 3: Fechado
    await chamar(aprovador, "POST", `/api/classificacoes/${classificacao.id}/concluir`, 200);

    expect(await chamar(aprovador, "GET", `/api/classificacoes/${classificacao.id}`, 200)).toMatchObject({
        estado: "FECHADO",
    });

    return { ...cenario, classificacao };
}
