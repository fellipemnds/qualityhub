import { useListarPendencias } from "@/api/gerado";

// O selo da aba Pendências (ui-ux.md §7.1, item 5): quantas esperam pela pessoa; sem nenhuma, sem selo. Só é montado
// dentro do link das Pendências, que só aparece para quem pode abri-las. A cada minuto, para mostrar o que os outros
// fizeram (as ações da própria pessoa atualizam na hora, pelo useAcao)
export function ContadorDePendencias() {
    const consulta = useListarPendencias({ query: { refetchInterval: 60_000 } });
    if (consulta.data?.status !== 200 || consulta.data.data.itens.length === 0) {
        return null;
    }
    const { itens, cortada } = consulta.data.data;
    const total = `${itens.length}${cortada ? "+" : ""}`;
    return (
        <>
            <span
                aria-hidden
                className="min-w-5 rounded-full bg-foreground px-1.5 text-center text-[11px] leading-5 font-semibold text-background tabular-nums"
            >
                {total}
            </span>
            <span className="sr-only">, {total} esperando</span>
        </>
    );
}
