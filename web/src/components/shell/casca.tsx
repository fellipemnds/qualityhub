import { Outlet } from "react-router";
import { BarraInferior } from "@/components/shell/barra-inferior";
import { Doca } from "@/components/shell/doca";

// O layout de toda tela logada (ui-ux.md §6.1): o conteúdo, a doca no computador e a barra no celular. O pb-32 é o
// layout/folga-da-doca (128 px, DESIGN.md): sem ele, a doca cobriria o fim das listas
export function Casca() {
    return (
        <>
            <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-32 md:px-8 md:pt-10">
                <Outlet />
            </main>
            <Doca />
            <BarraInferior />
        </>
    );
}
