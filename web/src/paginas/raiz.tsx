import { Navigate } from "react-router";
import { caminhoInicial } from "@/lib/destinos";
import { useEu } from "@/lib/sessao";

// O "/" não é uma tela: leva à tela inicial da pessoa (fluxo-app.md §3), que o GET /auth/eu já calcula
export function Raiz() {
    const eu = useEu();
    if (!eu) {
        return null;
    }
    return <Navigate to={caminhoInicial(eu.telaInicial, eu.papeis)} replace />;
}
