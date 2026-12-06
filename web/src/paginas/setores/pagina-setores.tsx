import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useMatch } from "react-router";
import { EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { contagem, IconeDoSetor, useSetores } from "./comum";

// T-12 Setores (ui-ux.md §7.16, decisão (m)): a lista + painel da T-09, com as abas Ativos e Desativados
export function PaginaSetores() {
    const painelAberto = useMatch("/setores/:id") !== null;
    const [aba, setAba] = useState<"ativos" | "desativados">("ativos");
    const setores = useSetores();

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <section className={cn(painelAberto && "hidden md:block")} aria-label="Lista de setores">
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-2xl font-semibold">Setores</h1>
                    <Button asChild>
                        <Link to="/setores/novo">
                            <Plus aria-hidden />
                            Novo setor
                        </Link>
                    </Button>
                </div>
                <TelaDaConsulta consulta={setores}>
                    {({ data }) => {
                        const ativos = data.filter((s) => s.desativadoEm === null);
                        const desativados = data.filter((s) => s.desativadoEm !== null);
                        const daAba = aba === "ativos" ? ativos : desativados;
                        return (
                            <>
                                <div className="mt-4 flex gap-1 border-b" role="tablist" aria-label="Situação">
                                    {(
                                        [
                                            ["ativos", "Ativos", ativos.length],
                                            ["desativados", "Desativados", desativados.length],
                                        ] as const
                                    ).map(([valor, rotulo, quantos]) => (
                                        <button
                                            key={valor}
                                            type="button"
                                            role="tab"
                                            aria-selected={aba === valor}
                                            onClick={() => setAba(valor)}
                                            className={cn(
                                                "-mb-px min-h-11 border-b-2 border-transparent px-3 text-sm text-muted-foreground",
                                                aba === valor && "border-foreground font-semibold text-foreground",
                                            )}
                                        >
                                            {rotulo} {quantos}
                                        </button>
                                    ))}
                                </div>
                                <div className="mt-4" role="tabpanel">
                                    {daAba.length === 0 ? (
                                        <EstadoDaTela
                                            tipo="vazio"
                                            titulo={
                                                aba === "ativos" ? "Nenhum setor ainda." : "Nenhum setor desativado."
                                            }
                                            texto={aba === "ativos" ? "Crie o primeiro pelo Novo setor." : undefined}
                                        />
                                    ) : (
                                        <ul className="flex flex-col gap-1">
                                            {daAba.map((setor) => {
                                                return (
                                                    <li key={setor.id}>
                                                        <NavLink
                                                            to={`/setores/${setor.id}`}
                                                            className={({ isActive }) =>
                                                                cn(
                                                                    "flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                                                                    isActive && "bg-muted",
                                                                )
                                                            }
                                                        >
                                                            <IconeDoSetor nome={setor.nome} />
                                                            <span className="flex min-w-0 flex-1 flex-col">
                                                                <span className="truncate font-semibold">
                                                                    {setor.nome}
                                                                </span>
                                                                <span className="truncate text-sm text-muted-foreground">
                                                                    {contagem(
                                                                        setor.pessoasAtivas,
                                                                        setor.pessoasInativas,
                                                                    )}
                                                                </span>
                                                            </span>
                                                        </NavLink>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                            </>
                        );
                    }}
                </TelaDaConsulta>
            </section>
            <section className={cn(!painelAberto && "hidden md:block")} aria-label="Painel">
                <Outlet />
            </section>
        </div>
    );
}

export function NenhumSetorEscolhido() {
    return <EstadoDaTela tipo="vazio" titulo="Escolha um setor na lista." texto="Ou crie um novo setor." />;
}
