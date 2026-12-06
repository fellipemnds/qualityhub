import { Outlet, useMatches } from "react-router";
import { BarraInferior } from "@/components/shell/barra-inferior";
import { Doca } from "@/components/shell/doca";
import { ProvedorDoTeclado } from "@/components/shell/teclado";
import { cn } from "@/lib/utils";

// O layout de toda tela logada (ui-ux.md §6.1): o conteúdo, a doca no computador e a barra no celular. O pb-32 é o
// layout/folga-da-doca (128 px, DESIGN.md): sem ele, a doca cobriria o fim das listas. A rota com `handle.larga` (a NC e
// os filhos, com a lateral) usa a largura do Figma; as outras, a coluna de leitura
export type HandleDaRota = { larga?: boolean };

export function Casca() {
    const larga = useMatches().some((rota) => (rota.handle as HandleDaRota | undefined)?.larga);
    return (
        <ProvedorDoTeclado>
            <main
                className={cn("mx-auto w-full px-4 pt-6 pb-32 md:px-8 md:pt-10", larga ? "max-w-[85rem]" : "max-w-5xl")}
            >
                <Outlet />
            </main>
            <Doca />
            <BarraInferior />
        </ProvedorDoTeclado>
    );
}
