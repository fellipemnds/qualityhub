import { useState } from "react";
import { Link } from "react-router";
import { useHistoricoNC } from "@/api/gerado";
import { linhaDoHistorico } from "@/lib/historico";

// O histórico da NC (B7): o que aconteceu nela e nos filhos, só para ler, do mais novo ao mais antigo. Fechado ao
// abrir a página, e a consulta só sai quando alguém abre: é para quem precisa reconstituir o caminho, não para todo dia.
// shortcut: sem o motivo da reprovação e do cancelamento (a auditoria não o guarda); ler da Aprovacao se fizer falta
export function HistoricoNC({ ncId }: { ncId: string }) {
    const [aberto, setAberto] = useState(false);
    const historico = useHistoricoNC(ncId, { query: { enabled: aberto } });
    const linhas = historico.data?.status === 200 ? historico.data.data : null;

    return (
        <details
            className="group rounded-xl border bg-card p-5 sm:p-6"
            onToggle={(e) => setAberto(e.currentTarget.open)}
        >
            <summary className="cursor-pointer text-lg font-semibold">Histórico</summary>
            {aberto && !linhas && <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>}
            {linhas && (
                <ol className="mt-4 flex flex-col gap-3">
                    {linhas.map((bruta) => {
                        const linha = linhaDoHistorico(bruta);
                        return (
                            <li key={bruta.id} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:gap-4">
                                <span className="shrink-0 text-muted-foreground tabular-nums sm:w-36">
                                    {linha.quando}
                                </span>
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
                </ol>
            )}
        </details>
    );
}
