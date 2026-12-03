import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { podeAbrir, type Tela } from "@/lib/destinos";
import { useEu } from "@/lib/sessao";

// A guarda de rota: quem não pode abrir a tela (pelo papel, fluxo-app.md §2.1) volta para o "/", que o leva à tela
// inicial dele. Vale para o link digitado ou guardado nos favoritos. É conforto, não segurança: quem protege os dados é
// a API, que responde 403 a quem não tem o papel, com ou sem esta guarda
export function ExigirTela({ tela, children }: { tela: Tela; children: ReactNode }) {
    const eu = useEu();
    if (!eu || !podeAbrir(tela, eu.papeis)) {
        return <Navigate to="/" replace />;
    }
    return children;
}
