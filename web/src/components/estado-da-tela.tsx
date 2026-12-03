import type { UseQueryResult } from "@tanstack/react-query";
import { CircleOff, Inbox, Lock, SearchX, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// O organismo Estado da tela (DESIGN.md regra 6; fluxo-app.md §8): a tela inteira, no lugar do conteúdo e com a casca
// de pé, só quando não há tela para mostrar. A ilustração em ASCII da decisão (q) fica para depois da entrega
type Tipo = "vazio" | "erro" | "sem-permissao" | "nao-encontrado" | "erro-inesperado";

const PADRAO: Record<Tipo, { icone: typeof Inbox; titulo: string; texto?: string }> = {
    vazio: { icone: Inbox, titulo: "Nada por aqui ainda." },
    erro: {
        icone: WifiOff,
        titulo: "Não deu para abrir esta tela.",
        texto: "Confira a internet e tente de novo.",
    },
    "sem-permissao": { icone: Lock, titulo: "Você não tem acesso a esta página." },
    "nao-encontrado": { icone: SearchX, titulo: "Este item não existe ou foi excluído." },
    "erro-inesperado": {
        icone: CircleOff,
        titulo: "Algo deu errado.",
        texto: "Recarregue a página. Se continuar, avise o administrador.",
    },
};

export function EstadoDaTela({
    tipo,
    titulo,
    texto,
    acao,
    aoTentarDeNovo,
}: {
    tipo: Tipo;
    titulo?: string;
    texto?: string;
    // O que resolve: "Registrar a primeira" no vazio; o link da lista no não encontrado
    acao?: ReactNode;
    aoTentarDeNovo?: () => void;
}) {
    const padrao = PADRAO[tipo];
    const Icone = padrao.icone;
    return (
        <div className="flex flex-col items-center py-16 text-center">
            <Icone className="size-8 text-muted-foreground" aria-hidden />
            <p className="mt-4 font-semibold">{titulo ?? padrao.titulo}</p>
            {(texto ?? padrao.texto) && <p className="mt-1 text-sm text-muted-foreground">{texto ?? padrao.texto}</p>}
            <div className="mt-6 flex gap-2">
                {aoTentarDeNovo && (
                    <Button variant="outline" onClick={aoTentarDeNovo}>
                        Tentar de novo
                    </Button>
                )}
                {acao}
                {tipo === "sem-permissao" && !acao && (
                    <Button variant="outline" asChild>
                        <Link to="/">Ir para a tela inicial</Link>
                    </Button>
                )}
            </div>
        </div>
    );
}

// O esqueleto (fluxo-app.md §8): cinza, pulsando, parado com o "reduzir movimento" (DESIGN.md regra 5)
export function Esqueleto({ className }: { className?: string }) {
    return <div className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)} />;
}

export function EsqueletoDeLista({ linhas = 5 }: { linhas?: number }) {
    return (
        <div className="flex flex-col gap-3" role="status" aria-busy="true">
            <span className="sr-only">Carregando…</span>
            <Esqueleto className="h-8 w-48" />
            {Array.from({ length: linhas }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do esqueleto não mudam de ordem
                <Esqueleto key={i} className="h-14 w-full" />
            ))}
        </div>
    );
}

type Resposta = { status: number; data: unknown };

// Uma tela que depende de uma consulta: o esqueleto enquanto carrega, o Estado da tela no erro (403, 404, rede, 5xx)
// e o conteúdo com a resposta 200. O cliente do Orval não lança erro num 4xx: o status vem na resposta
export function TelaDaConsulta<R extends Resposta>({
    consulta,
    esqueleto = <EsqueletoDeLista />,
    linkDoNaoEncontrado,
    children,
}: {
    consulta: UseQueryResult<R, unknown>;
    esqueleto?: ReactNode;
    linkDoNaoEncontrado?: ReactNode;
    children: (resposta: Extract<R, { status: 200 }>) => ReactNode;
}) {
    if (consulta.isPending) {
        return esqueleto;
    }
    if (consulta.isError) {
        return <EstadoDaTela tipo="erro" aoTentarDeNovo={() => void consulta.refetch()} />;
    }
    const resposta = consulta.data;
    if (resposta.status === 200) {
        return children(resposta as Extract<R, { status: 200 }>);
    }
    if (resposta.status === 403) {
        return <EstadoDaTela tipo="sem-permissao" />;
    }
    if (resposta.status === 404) {
        return <EstadoDaTela tipo="nao-encontrado" acao={linkDoNaoEncontrado} />;
    }
    return <EstadoDaTela tipo="erro" aoTentarDeNovo={() => void consulta.refetch()} />;
}
