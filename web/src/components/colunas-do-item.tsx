import { ChevronDown, Paperclip } from "lucide-react";
import type { ReactNode } from "react";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";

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

type Envolvido = { id: string; nome: string; funcoes: { funcao: "COLABORADOR" | "APROVADOR" }[] };

// A lateral recolhida da A3 (516:71890 e 516:73292), que precisa da largura: uma faixa de resumos no topo, e cada um
// abre no lugar o painel inteiro (as mesmas Atribuições e Anexos da lateral). shortcut: sem o resumo da Atividade, que
// espera o feed (C-4)
export function FaixaDaLateral({
    envolvidos,
    anexos,
    atribuicoes,
    painelDeAnexos,
}: {
    envolvidos: Envolvido[];
    anexos: number | undefined;
    atribuicoes: ReactNode;
    painelDeAnexos: ReactNode;
}) {
    const aprovador = envolvidos.find((p) => p.funcoes.some((f) => f.funcao === "APROVADOR"));
    const responsaveis = envolvidos.filter((p) => p.funcoes.some((f) => f.funcao === "COLABORADOR"));
    return (
        <aside aria-label="Sobre o item" className="grid gap-4 md:grid-cols-2 md:items-start">
            <Resumo titulo="Atribuições" painel={atribuicoes}>
                {aprovador && (
                    <>
                        <AvatarDaPessoa nome={aprovador.nome} className="size-6" />
                        <span className="rounded-full bg-foreground px-2 py-0.5 text-xs text-background">
                            Aprovador
                        </span>
                    </>
                )}
                {responsaveis.slice(0, 3).map((p) => (
                    <AvatarDaPessoa key={p.id} nome={p.nome} className="size-6" />
                ))}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {responsaveis.length === 1 ? "1 responsável" : `${responsaveis.length} responsáveis`}
                </span>
            </Resumo>
            <Resumo titulo="Anexos" painel={painelDeAnexos}>
                <Paperclip className="size-4 text-muted-foreground" aria-hidden />
                <span className="text-sm">
                    {anexos === undefined
                        ? "…"
                        : anexos === 0
                          ? "Nenhum anexo"
                          : anexos === 1
                            ? "1 anexo"
                            : `${anexos} anexos`}
                </span>
            </Resumo>
        </aside>
    );
}

// <details>: abre e fecha sem estado, pelo teclado, e o leitor de tela anuncia expandido ou recolhido
function Resumo({ titulo, painel, children }: { titulo: string; painel: ReactNode; children: ReactNode }) {
    return (
        <details className="group flex flex-col gap-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs text-muted-foreground">{titulo}</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-1.5">{children}</span>
                </span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="mt-3">{painel}</div>
        </details>
    );
}
