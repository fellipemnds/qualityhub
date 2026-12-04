import type { BuscarEu200PapeisItem, BuscarPorIdNC200Estado } from "@/api/gerado";

type Papel = BuscarEu200PapeisItem;
type Estado = BuscarPorIdNC200Estado;

const EDITAVEIS: Estado[] = ["RASCUNHO", "ABERTO"];
const tem = (papeis: Papel[], ...quais: Papel[]) => quais.some((p) => papeis.includes(p));

// O que o painel de atribuições deixa fazer (fluxo-app.md §6 da T-06): os mesmos limites do backend, para o botão não
// aparecer quando a API vai recusar. Responsáveis: EDITOR ou GERENTE, mesmo sem estar no item (RN-18). Aprovador:
// APROVADOR ou GERENTE, ou o EDITOR que é responsável pelo item (Q23); em aprovação, só o GERENTE troca (RN-47); o
// item que não passa por aprovação (a Verificação, Q22) não tem aprovador. Fechado e cancelado: só leitura
export function podeNoPainel(estado: Estado, papeis: Papel[], souResponsavel = false, comAprovador = true) {
    const editavel = EDITAVEIS.includes(estado);
    const defineAprovador = tem(papeis, "APROVADOR", "GERENTE") || (souResponsavel && tem(papeis, "EDITOR"));
    return {
        responsaveis: editavel && tem(papeis, "EDITOR", "GERENTE"),
        aprovador:
            comAprovador && ((editavel && defineAprovador) || (estado === "EM_APROVACAO" && tem(papeis, "GERENTE"))),
    };
}
