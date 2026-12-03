import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useBuscarEu, useLogout, useSairDeTodos } from "@/api/gerado";

// Quem está usando: o GET /auth/eu, que o ExigirSessao já buscou (o React Query devolve do cache, sem nova chamada).
// Só dentro das rotas protegidas; fora delas, null
export function useEu() {
    const eu = useBuscarEu({ query: { retry: false } });
    return eu.data?.status === 200 ? eu.data.data : null;
}

// As duas saídas (fluxo-app.md §2.1). Depois de sair, o cache vai embora (nada da sessão anterior fica na memória da
// aba) e a pessoa volta para a T-01, com o aviso
export function useSair() {
    const navegar = useNavigate();
    const cache = useQueryClient();
    const sair = useLogout();
    const sairDeTodos = useSairDeTodos();

    async function terminar(aviso: string) {
        cache.clear();
        await navegar("/login", { replace: true, state: { aviso } });
    }

    return {
        pendente: sair.isPending || sairDeTodos.isPending,
        // O logout responde 204 mesmo sem sessão: em qualquer resposta, a pessoa sai da tela
        sair: async () => {
            await sair.mutateAsync().catch(() => undefined);
            await terminar("Você saiu.");
        },
        sairDeTodos: async () => {
            await sairDeTodos.mutateAsync().catch(() => undefined);
            await terminar("Você saiu de todos os aparelhos.");
        },
    };
}
