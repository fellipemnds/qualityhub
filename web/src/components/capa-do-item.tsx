import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { EstadoBadge } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AcaoDoItem } from "@/lib/acoes-disponiveis";
import type { ROTULO } from "@/lib/rotulos";

type Estado = keyof typeof ROTULO.estado;

// O nome de cada ação na barra (ui-ux.md §10.2). O que abre diálogo termina em "…"
const NA_BARRA: Partial<Record<AcaoDoItem, string>> = {
    PUBLICAR: "Publicar",
    SUBMETER: "Enviar para aprovação",
    FINALIZAR_EXECUCAO: "Finalizar execução…",
    CONCLUIR: "Concluir verificação…",
    APROVAR: "Aprovar",
    REPROVAR: "Reprovar…",
    REABRIR: "Reabrir…",
};
// O "Mais": o que não é o caminho principal (ui-ux.md §8.2)
const NO_MAIS: Partial<Record<AcaoDoItem, { rotulo: string; dica: string }>> = {
    RETIRAR: { rotulo: "Retirar da aprovação", dica: "Volta a ser editável, sem decisão" },
    CANCELAR: { rotulo: "Cancelar…", dica: "Pede o motivo; não se desfaz" },
    EXCLUIR_RASCUNHO: { rotulo: "Excluir rascunho…", dica: "Apaga de vez" },
};

// A capa de um item (a NC e os filhos, T-06 e T-07): o código, o título, o estado, o que o tipo acrescenta ao lado
// dele e embaixo (a etapa e os indicadores da NC) e a barra de ações. `nomes` troca o nome de uma ação no tipo ("Enviar para
// fechamento", "Cancelar a NC…")
export function CapaDoItem({
    codigo,
    titulo,
    estado,
    acoes,
    aoFazer,
    nomes = {},
    aoLadoDoEstado,
    children,
}: {
    codigo: string;
    titulo: string;
    estado: Estado;
    acoes: AcaoDoItem[];
    aoFazer: (acao: AcaoDoItem) => void;
    nomes?: Partial<Record<AcaoDoItem, string>>;
    aoLadoDoEstado?: ReactNode;
    children?: ReactNode;
}) {
    const naBarra = acoes.filter((a) => NA_BARRA[a]);
    const noMais = acoes.filter((a) => NO_MAIS[a]);
    return (
        <header className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:p-6 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-col gap-2">
                <p className="text-sm text-muted-foreground tabular-nums">{codigo}</p>
                <h1 className="text-2xl font-semibold break-words">{titulo}</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <EstadoBadge estado={estado} />
                    {aoLadoDoEstado}
                </div>
                {children}
            </div>
            {naBarra.length + noMais.length > 0 && (
                <div className="flex shrink-0 flex-wrap gap-2">
                    {naBarra.map((acao, i) => (
                        <Button key={acao} variant={i === 0 ? "default" : "outline"} onClick={() => aoFazer(acao)}>
                            {nomes[acao] ?? NA_BARRA[acao]}
                        </Button>
                    ))}
                    {noMais.length > 0 && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    Mais
                                    <ChevronDown aria-hidden />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                                {noMais.map((acao) => (
                                    <DropdownMenuItem
                                        key={acao}
                                        className="flex flex-col items-start gap-0.5"
                                        onSelect={() => aoFazer(acao)}
                                    >
                                        <span>{nomes[acao] ?? NO_MAIS[acao]?.rotulo}</span>
                                        <span className="text-xs text-muted-foreground">{NO_MAIS[acao]?.dica}</span>
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            )}
        </header>
    );
}
