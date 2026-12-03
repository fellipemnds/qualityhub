import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useBuscarEu } from "@/api/gerado";

// A rota que pede login: sem sessão (401), vai para a T-01 com o ?de=, para voltar aqui depois de entrar
// (ui-ux.md §7.7, "Sessão expirada")
export function ExigirSessao({ children }: { children: ReactNode }) {
    const local = useLocation();
    const eu = useBuscarEu({ query: { retry: false } });
    if (eu.isPending) {
        return null;
    }
    if (eu.data?.status !== 200) {
        const de = encodeURIComponent(local.pathname + local.search);
        return <Navigate to={`/login?de=${de}`} replace />;
    }
    return children;
}
