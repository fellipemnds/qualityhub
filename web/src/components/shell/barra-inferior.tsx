import { Search, UserRound } from "lucide-react";
import { NavLink } from "react-router";
import { ContadorDePendencias } from "@/components/shell/contador-pendencias";
import { ICONE_DA_TELA } from "@/components/shell/icones";
import { useTeclado } from "@/components/shell/teclado";
import { destinosDoPapel } from "@/lib/destinos";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

// O Shell/Barra inferior (ui-ux.md §6.1, U2): só no celular, uma pílula flutuante com três abas, a última é a Eu. Os
// dois primeiros destinos do papel (Pendências e NCs; para o ADMIN sem papel de negócio, Usuários e Setores); o resto
// mora na tela Eu, na Gestão. A lupa ao lado abre a busca em tela cheia (decisão (n))
export function BarraInferior() {
    const eu = useEu();
    const { abrirBusca } = useTeclado();
    if (!eu) {
        return null;
    }
    const abas = [
        ...destinosDoPapel(eu.papeis)
            .slice(0, 2)
            .map((d) => ({ chave: d.tela, rotulo: d.rotulo, caminho: d.caminho, Icone: ICONE_DA_TELA[d.tela] })),
        { chave: "EU", rotulo: "Eu", caminho: "/eu", Icone: UserRound },
    ];

    return (
        <div className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-2 md:hidden print:hidden">
            <nav
                aria-label="Principal"
                className="flex flex-1 items-center justify-around rounded-full border bg-card p-1.5 shadow-sm"
            >
                {abas.map(({ chave, rotulo, caminho, Icone }) => (
                    <NavLink
                        key={chave}
                        to={caminho}
                        className={({ isActive }) =>
                            cn(
                                "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring",
                                isActive && "bg-muted font-semibold text-foreground",
                            )
                        }
                    >
                        <span className="relative">
                            <Icone className="size-5" aria-hidden />
                            {chave === "PENDENCIAS" && (
                                <span className="absolute -top-1.5 left-3.5 flex">
                                    <ContadorDePendencias />
                                </span>
                            )}
                        </span>
                        {rotulo}
                    </NavLink>
                ))}
            </nav>
            <button
                type="button"
                onClick={abrirBusca}
                aria-label="Buscar"
                className="flex size-14 shrink-0 items-center justify-center rounded-full border bg-card shadow-sm focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Search className="size-5" aria-hidden />
            </button>
        </div>
    );
}
