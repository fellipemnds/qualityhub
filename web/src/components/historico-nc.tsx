import { useState } from "react";
import { Link } from "react-router";
import { useHistoricoNC } from "@/api/gerado";
import { Button } from "@/components/ui/button";
import { linhaDoHistorico } from "@/lib/historico";

const POR_PAGINA = 50;

// O histórico da NC (B7): o que aconteceu nela e nos filhos, só para ler, do mais novo ao mais antigo. Fechado ao
// abrir a página, e a consulta só sai quando alguém abre: é para quem precisa reconstituir o caminho, não para todo dia.
// Cada "Ver mais antigos" acrescenta uma página, pelo cursor da anterior.
// shortcut: sem o motivo da reprovação e do cancelamento (a auditoria não o guarda); ler da Aprovacao se fizer falta
export function HistoricoNC({ ncId }: { ncId: string }) {
    const [aberto, setAberto] = useState(false);
    const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);

    return (
        <details className="rounded-xl border bg-card p-5 sm:p-6" onToggle={(e) => setAberto(e.currentTarget.open)}>
            <summary className="cursor-pointer text-lg font-semibold">Histórico</summary>
            {aberto && (
                <ol className="mt-4 flex flex-col gap-3">
                    {cursores.map((cursor, i) => (
                        <PaginaDoHistorico
                            key={cursor ?? "primeira"}
                            ncId={ncId}
                            cursor={cursor}
                            aoPedirMais={
                                i === cursores.length - 1 ? (proximo) => setCursores([...cursores, proximo]) : undefined
                            }
                        />
                    ))}
                </ol>
            )}
        </details>
    );
}

function PaginaDoHistorico({
    ncId,
    cursor,
    aoPedirMais,
}: {
    ncId: string;
    cursor?: string;
    aoPedirMais?: (proximo: string) => void;
}) {
    const pagina = useHistoricoNC(ncId, { cursor, limit: POR_PAGINA });
    if (pagina.data?.status !== 200) {
        return <li className="text-sm text-muted-foreground">Carregando…</li>;
    }
    const { itensDaPagina, proximoCursor } = pagina.data.data;

    return (
        <>
            {itensDaPagina.map((bruta) => {
                const linha = linhaDoHistorico(bruta);
                return (
                    <li key={bruta.id} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:gap-4">
                        <span className="shrink-0 text-muted-foreground tabular-nums sm:w-36">{linha.quando}</span>
                        <span className="min-w-0">
                            {linha.frase} ·{" "}
                            {linha.caminho ? (
                                <Link to={linha.caminho} className="underline-offset-4 hover:underline">
                                    {linha.item}
                                </Link>
                            ) : (
                                <span className="text-muted-foreground">{linha.item}</span>
                            )}
                        </span>
                    </li>
                );
            })}
            {aoPedirMais && proximoCursor && (
                <li>
                    <Button variant="outline" size="sm" onClick={() => aoPedirMais(proximoCursor)}>
                        Ver mais antigos
                    </Button>
                </li>
            )}
        </>
    );
}
