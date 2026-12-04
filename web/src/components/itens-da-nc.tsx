import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router";
import {
    type BuscarPorIdNC200,
    criarRascunhoAcaoCorretiva,
    criarRascunhoClassificacao,
    criarRascunhoContencao,
    criarRascunhoInvestigacao,
} from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type RespostaDaApi, useAcao } from "@/lib/acao";
import { diaNaTela } from "@/lib/datas";
import { GRUPOS, podeCriar, type TipoDoFilho } from "@/lib/itens-da-nc";
import { type ItemParaRotulo, rotuloDoItem } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";

type NC = BuscarPorIdNC200;

// Cada filho da NC no formato do rótulo, com o prazo de quem tem (a ação e a verificação)
type Linha = ItemParaRotulo & { id: string; estado: NC["estado"]; prazo?: string | null };

function linhasDo(tipo: TipoDoFilho, filhos: NC["filhos"]): Linha[] {
    switch (tipo) {
        case "CLASSIFICACAO":
            return filhos.classificacoes.map((f) => ({ ...f, tipo }));
        case "CONTENCAO":
            return filhos.contencoes.map((f) => ({ ...f, tipo }));
        case "INVESTIGACAO":
            return filhos.investigacoes.map((f) => ({ ...f, tipo }));
        case "ACAO_CORRETIVA":
            return filhos.acoesCorretivas.map((f) => ({ ...f, tipo }));
        case "VERIFICACAO":
            return filhos.verificacoes.map((f) => ({ ...f, tipo }));
    }
}

// Os itens da NC (fluxo-app.md, T-06 §5), num cartão, agrupados na ordem do processo. Cada item leva à página dele
// (T-07); o "+ Nova" cria o rascunho e abre a página. shortcut: sem o responsável de cada item (o filhos da API não
// o traz), entra quando a T-07 mostrar as atribuições do item
export function ItensDaNC({ nc }: { nc: NC }) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const { recusa, executar } = useAcao(() =>
        cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/nc") }),
    );
    const abertas = nc.filhos.investigacoes.filter((i) => i.estado === "ABERTO");
    const umaSo = abertas.length === 1 ? abertas[0] : undefined;

    function criar(caminho: string, chamada: () => Promise<RespostaDaApi>) {
        void executar(chamada, (resposta) => {
            const { id } = resposta.data as { id: string };
            void navegar(`${caminho}/${id}`);
        });
    }

    const CRIAR: Record<Exclude<TipoDoFilho, "VERIFICACAO" | "ACAO_CORRETIVA">, () => Promise<RespostaDaApi>> = {
        CLASSIFICACAO: () => criarRascunhoClassificacao(nc.id, {}),
        CONTENCAO: () => criarRascunhoContencao(nc.id, {}),
        INVESTIGACAO: () => criarRascunhoInvestigacao(nc.id, {}),
    };

    // O andamento (503:63847): os fechados entre os que contam, sem os cancelados
    const contam = GRUPOS.flatMap(({ tipo }) => linhasDo(tipo, nc.filhos)).filter((l) => l.estado !== "CANCELADO");
    const fechados = contam.filter((l) => l.estado === "FECHADO").length;

    return (
        <section aria-labelledby="titulo-itens" className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 id="titulo-itens" className="text-lg font-semibold">
                    Itens da NC
                </h2>
                {contam.length > 0 && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        {fechados} de {contam.length} fechados
                        <span className="flex gap-1" aria-hidden>
                            {contam.map((l) => (
                                <span
                                    key={l.id}
                                    className={`h-1.5 w-3 rounded-full ${l.estado === "FECHADO" ? "bg-foreground" : "bg-muted"}`}
                                />
                            ))}
                        </span>
                    </p>
                )}
            </div>
            {recusa && (
                <div className="mt-4">
                    <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />
                </div>
            )}
            <div className="mt-4 flex flex-col divide-y">
                {GRUPOS.map(({ tipo, titulo, caminho, dica }) => {
                    const linhas = linhasDo(tipo, nc.filhos);
                    const nova = `Nova ${titulo.toLowerCase()}`;
                    return (
                        <section key={tipo} aria-label={titulo} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex min-h-9 items-center justify-between gap-3">
                                <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    {titulo}
                                    <span className="ml-1.5 tabular-nums">{linhas.length}</span>
                                    {dica && <span className="ml-1.5 normal-case tracking-normal">· {dica}</span>}
                                </h3>
                                {tipo !== "VERIFICACAO" &&
                                    podeCriar(tipo, nc.estado, eu?.papeis ?? [], abertas.length) &&
                                    (tipo !== "ACAO_CORRETIVA" ? (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={nova}
                                            onClick={() => criar(caminho, CRIAR[tipo])}
                                        >
                                            <Plus aria-hidden />
                                            Nova
                                        </Button>
                                    ) : umaSo ? (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={nova}
                                            onClick={() =>
                                                criar(caminho, () =>
                                                    criarRascunhoAcaoCorretiva(nc.id, { investigacaoId: umaSo.id }),
                                                )
                                            }
                                        >
                                            <Plus aria-hidden />
                                            Nova
                                        </Button>
                                    ) : (
                                        // RN-49: com mais de uma investigação aberta, a pessoa escolhe de qual a ação nasce
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button size="sm" variant="ghost" aria-label={nova}>
                                                    <Plus aria-hidden />
                                                    Nova
                                                    <ChevronDown aria-hidden />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-72">
                                                {abertas.map((inv) => (
                                                    <DropdownMenuItem
                                                        key={inv.id}
                                                        onSelect={() =>
                                                            criar(caminho, () =>
                                                                criarRascunhoAcaoCorretiva(nc.id, {
                                                                    investigacaoId: inv.id,
                                                                }),
                                                            )
                                                        }
                                                    >
                                                        Da {rotuloDoItem({ ...inv, tipo: "INVESTIGACAO" })}
                                                    </DropdownMenuItem>
                                                ))}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    ))}
                            </div>
                            {linhas.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Nenhum item.</p>
                            ) : (
                                <ul className="mt-1 flex flex-col">
                                    {linhas.map((linha) => (
                                        <li key={linha.id}>
                                            <Link
                                                to={`${caminho}/${linha.id}`}
                                                className="-mx-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 hover:bg-muted"
                                            >
                                                <span className="min-w-0 flex-1 truncate text-sm">
                                                    {rotuloDoItem(linha)}
                                                </span>
                                                {linha.prazo && (
                                                    <span className="text-xs text-muted-foreground tabular-nums">
                                                        Prazo {diaNaTela(linha.prazo)}
                                                    </span>
                                                )}
                                                <EstadoBadge estado={linha.estado} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    );
                })}
            </div>
        </section>
    );
}
