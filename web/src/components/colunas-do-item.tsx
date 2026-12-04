import type { ReactNode } from "react";

// As duas colunas da NC e dos filhos no computador (503:63847, 516:71589): o conteúdo e a lateral (Atribuições, Anexos
// e, com o feed, a Atividade). No celular, empilhadas na ordem do DOM, a mesma do teclado: o conteúdo, depois a lateral
export function ColunasDoItem({ lateral, children }: { lateral: ReactNode; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">{children}</div>
            <aside aria-label="Sobre o item" className="flex min-w-0 flex-col gap-6">
                {lateral}
            </aside>
        </div>
    );
}
