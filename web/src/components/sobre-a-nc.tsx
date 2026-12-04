import { ChevronRight } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link } from "react-router";
import { type BuscarPorIdNC200, useListarSetores } from "@/api/gerado";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { diaNaTela } from "@/lib/datas";
import { ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

// "Sobre a NC" no topo dos filhos (516:71589, 510:66145): o que aconteceu, para quem preenche o item não precisar
// voltar à NC. No celular (510:67998), recolhido: só a descrição, cortada, e o "Ler mais" abre o resto. O setor vem da
// lista de setores, e a classificação é a última concluída
export function SobreANC({ nc }: { nc: BuscarPorIdNC200 }) {
    const [aberto, setAberto] = useState(false);
    // Só os ativos: os inativos são de quem gerencia setores (setor.service.ts). O que não está na lista foi desativado
    const setores = useListarSetores({ situacao: "ATIVO" });
    const setor =
        nc.setorId === null
            ? "—"
            : setores.data?.status === 200
              ? (setores.data.data.find((s) => s.id === nc.setorId)?.nome ?? "Setor desativado")
              : "…";
    const classificacao = nc.filhos.classificacoes
        .filter((c) => c.estado === "FECHADO")
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];

    const linhas: [string, ReactNode][] = [
        ["Requisito violado", nc.requisitoViolado ?? "—"],
        ["Setor", setor],
        ["Origem", nc.origem ? ROTULO.origem[nc.origem] : "—"],
        [
            "Classificação",
            classificacao ? (
                <span key="classificacao" className="inline-flex items-center gap-2">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {classificacao.valor ? ROTULO.classificacao[classificacao.valor] : "—"}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{classificacao.codigo}</span>
                </span>
            ) : (
                "—"
            ),
        ],
        ["Detectada em", diaNaTela(nc.detectadoEm)],
        ["Cliente", nc.cliente ?? "—"],
    ];

    return (
        <section aria-labelledby="titulo-sobre-a-nc" className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <h2 id="titulo-sobre-a-nc" className="text-lg font-semibold">
                    Sobre a NC
                </h2>
                <Link
                    to={`/ncs/${nc.id}`}
                    className="inline-flex shrink-0 items-center gap-0.5 text-sm hover:underline"
                    aria-label={`Abrir a ${nc.codigo ?? "NC"}`}
                >
                    Abrir a NC
                    <ChevronRight className="size-4" aria-hidden />
                </Link>
            </div>
            <dl
                id="detalhes-sobre-a-nc"
                className="mt-4 grid gap-x-6 gap-y-3 text-sm lg:grid-cols-[12rem_minmax(0,1fr)]"
            >
                <dt className="text-muted-foreground max-lg:sr-only">Descrição</dt>
                <dd className={cn("break-words whitespace-pre-line", !aberto && "max-lg:line-clamp-3")}>
                    <TextoComLinks texto={nc.descricao ?? "—"} />
                </dd>
                {linhas.map(([rotulo, valor]) => (
                    <div key={rotulo} className={cn("contents", !aberto && "max-lg:hidden")}>
                        <dt className="text-muted-foreground">{rotulo}</dt>
                        <dd className="break-words">{valor}</dd>
                    </div>
                ))}
            </dl>
            <Button
                type="button"
                variant="ghost"
                className="-ml-2.5 mt-2 lg:hidden"
                aria-expanded={aberto}
                aria-controls="detalhes-sobre-a-nc"
                onClick={() => setAberto((a) => !a)}
            >
                {aberto ? "Mostrar menos" : "Ler mais"}
            </Button>
        </section>
    );
}
