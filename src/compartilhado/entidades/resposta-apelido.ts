// A resposta do ADMIN ao pedido de apelido (M7, RN-52): o aviso que a pessoa vê uma vez
export const RespostaApelido = {
    APROVADO: "APROVADO",
    RECUSADO: "RECUSADO",
} as const;

export type RespostaApelido = (typeof RespostaApelido)[keyof typeof RespostaApelido];
