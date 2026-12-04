import type { OQueFalta200 } from "@/api/gerado";
import { explicarErro } from "@/lib/erros";

// A lista do "o que falta" (B6), na ordem em que o clique confere: o aprovador, a guarda (no formato do 409) e os
// campos (no do 400, com os nomes da tela). Um item repetido aparece uma vez
export function itensDoQueFalta(resposta: OQueFalta200, rotulos: Record<string, string> = {}): string[] {
    const itens = [
        ...(resposta.semAprovador ? ["Aprovador: ainda não definido."] : []),
        ...(resposta.guarda.length > 0 ? explicarErro(409, { error: resposta.guarda }).itens : []),
        ...(resposta.campos.length > 0 ? explicarErro(400, { error: resposta.campos }, rotulos).itens : []),
    ];
    return [...new Set(itens)];
}
