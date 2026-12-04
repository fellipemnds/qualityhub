import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";

export const TransicaoComFalta = {
    PUBLICAR: "PUBLICAR",
    SUBMETER: "SUBMETER",
    FINALIZAR_EXECUCAO: "FINALIZAR_EXECUCAO",
    CONCLUIR: "CONCLUIR",
} as const;

export type TransicaoComFalta = (typeof TransicaoComFalta)[keyof typeof TransicaoComFalta];

// O próximo passo de quem preenche um filho da NC, pelo tipo e pelo estado (fluxo-app.md §7): é o que o "o que falta"
// confere antes do clique. A NC fica de fora: ela tem o checklist de fechamento (GET /nc/:id/checklist-fechamento)
export function proximaTransicao(
    tipo: TipoRegistro,
    estado: EstadoRegistro,
    planoAprovado: boolean,
): TransicaoComFalta | null {
    if (tipo === "NAO_CONFORMIDADE") return null;
    if (estado === "RASCUNHO") return "PUBLICAR";
    if (estado !== "ABERTO") return null;
    if (tipo === "VERIFICACAO") return "CONCLUIR";
    if (tipo === "ACAO_CORRETIVA" && planoAprovado) return "FINALIZAR_EXECUCAO";
    return "SUBMETER";
}
