import { Search } from "lucide-react";
import { Fragment } from "react";
import { NavLink } from "react-router";
import { ContadorDePendencias } from "@/components/shell/contador-pendencias";
import { ICONE_DA_TELA } from "@/components/shell/icones";
import { MenuDaPessoa } from "@/components/shell/menu-da-pessoa";
import { useTeclado } from "@/components/shell/teclado";
import { destinosDoPapel } from "@/lib/destinos";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

// O Shell/Doca (ui-ux.md §6.1, decisão (e)): só no computador, flutuando embaixo, no centro. Ícone e rótulo em cada
// item; o ativo com a pílula cinza; a administração depois de uma divisória; a pessoa no fim. O Buscar é o primeiro
// item e abre a mesma janela do Ctrl K
export function Doca() {
    const eu = useEu();
    const { abrirBusca } = useTeclado();
    if (!eu) {
        return null;
    }
    const destinos = destinosDoPapel(eu.papeis);

    return (
        <nav
            aria-label="Principal"
            className="fixed bottom-4 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-full border bg-card p-1.5 shadow-sm md:flex print:hidden"
        >
            <button
                type="button"
                onClick={abrirBusca}
                aria-keyshortcuts="Control+K"
                className="flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Search className="size-4" aria-hidden />
                Buscar
            </button>
            {destinos.map((destino, i) => {
                const Icone = ICONE_DA_TELA[destino.tela];
                const divisoria = destino.admin && !destinos[i - 1]?.admin && i > 0;
                return (
                    <Fragment key={destino.tela}>
                        {divisoria && <span className="mx-1 h-6 w-px bg-border" aria-hidden />}
                        <NavLink
                            to={destino.caminho}
                            className={({ isActive }) =>
                                cn(
                                    "flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                                    isActive && "bg-muted font-semibold text-foreground",
                                )
                            }
                        >
                            <Icone className="size-4" aria-hidden />
                            {destino.rotulo}
                            {destino.tela === "PENDENCIAS" && <ContadorDePendencias />}
                        </NavLink>
                    </Fragment>
                );
            })}
            {destinos.length > 0 && <span className="mx-1 h-6 w-px bg-border" aria-hidden />}
            <MenuDaPessoa />
        </nav>
    );
}
