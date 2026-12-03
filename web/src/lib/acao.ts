import { useState } from "react";

export type RespostaDaApi = { status: number; data: unknown };
export type Recusa = { status: number; corpo: unknown };

// Uma ação de painel: limpa o aviso, chama a API e, se ela recusar (o cliente do Orval não lança num 4xx), guarda a
// recusa para a ListaDoQueFalta; a rede caída vira o status 0. Deu certo: o depois e o recarregar
export function useAcao(recarregar: () => Promise<unknown>) {
    const [recusa, setRecusa] = useState<Recusa | null>(null);

    async function executar(chamada: () => Promise<RespostaDaApi>, depois?: (resposta: RespostaDaApi) => void) {
        setRecusa(null);
        try {
            const resposta = await chamada();
            if (resposta.status >= 200 && resposta.status < 300) {
                depois?.(resposta);
                await recarregar();
                return true;
            }
            setRecusa({ status: resposta.status, corpo: resposta.data });
        } catch {
            setRecusa({ status: 0, corpo: null });
        }
        return false;
    }

    return { recusa, executar, limparRecusa: () => setRecusa(null) };
}
