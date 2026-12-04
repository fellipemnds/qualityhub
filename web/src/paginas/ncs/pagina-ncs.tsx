import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { type ListarNC200ItensDaPaginaItem, useListarNC, useListarSetores } from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC, IndicadoresDaNC } from "@/components/etapa-nc";
import { Button } from "@/components/ui/button";
import { diaNaTela } from "@/lib/datas";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

type NC = ListarNC200ItensDaPaginaItem;
type Visao = "todas" | "minhas";

const VISOES: { valor: Visao; rotulo: string }[] = [
    { valor: "todas", rotulo: "Todas" },
    { valor: "minhas", rotulo: "Minhas" },
];

const POR_PAGINA = 25;

// As colunas do computador, as mesmas no cabeçalho e nas linhas
const COLUNAS = "md:grid md:grid-cols-[8.5rem_minmax(0,1fr)_8rem_minmax(0,15rem)_minmax(0,9rem)_6rem] md:gap-4";

// T-04 Lista de NCs (ui-ux.md §7.2, decisão (f) da B2), no nível A da entrega: as visões Todas e Minhas e o "Carregar
// mais". A busca, os filtros, a Vencidas, o Com quem e as contagens ficam para o nível B (B4)
export function PaginaNCs() {
    const eu = useEu();
    const [visao, setVisao] = useState<Visao>("todas");
    // Os cursores das páginas já abertas: a primeira sem cursor; o "Carregar mais" acrescenta o próximo
    const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
    const setores = useListarSetores({ situacao: "TODOS" });
    const nomeDoSetor = (id: number | null) =>
        (setores.data?.status === 200 && setores.data.data.find((s) => s.id === id)?.nome) || "—";
    const podeCriar = eu?.papeis.some((papel) => papel === "EDITOR" || papel === "GERENTE") ?? false;

    function trocarVisao(nova: Visao) {
        setVisao(nova);
        setCursores([undefined]);
    }

    return (
        <section aria-labelledby="titulo-ncs">
            <div className="flex items-center justify-between gap-2">
                <h1 id="titulo-ncs" className="text-2xl font-semibold">
                    Não Conformidades
                </h1>
                {podeCriar && (
                    <Button asChild>
                        <Link to="/ncs/nova">
                            <Plus aria-hidden />
                            Nova NC
                        </Link>
                    </Button>
                )}
            </div>
            <div className="mt-4 flex gap-1 border-b" role="tablist" aria-label="Visão">
                {VISOES.map(({ valor, rotulo }) => (
                    <button
                        key={valor}
                        type="button"
                        role="tab"
                        aria-selected={visao === valor}
                        onClick={() => trocarVisao(valor)}
                        className={cn(
                            "-mb-px min-h-11 border-b-2 border-transparent px-3 text-sm text-muted-foreground",
                            visao === valor && "border-foreground font-semibold text-foreground",
                        )}
                    >
                        {rotulo}
                    </button>
                ))}
            </div>
            <div className="mt-4" role="tabpanel">
                <div
                    className={cn(
                        "hidden rounded-md bg-muted/60 px-3 py-2 text-xs font-medium text-muted-foreground",
                        COLUNAS,
                    )}
                    aria-hidden
                >
                    <span>Código</span>
                    <span>Título</span>
                    <span>Estado</span>
                    <span>Etapa</span>
                    <span>Setor</span>
                    <span>Detecção</span>
                </div>
                {cursores.map((cursor, i) => (
                    <PaginaDaLista
                        key={cursor ?? "primeira"}
                        visao={visao}
                        cursor={cursor}
                        ultima={i === cursores.length - 1}
                        nomeDoSetor={nomeDoSetor}
                        aoCarregarMais={(proximo) => setCursores((atuais) => [...atuais, proximo])}
                    />
                ))}
            </div>
        </section>
    );
}

function PaginaDaLista({
    visao,
    cursor,
    ultima,
    nomeDoSetor,
    aoCarregarMais,
}: {
    visao: Visao;
    cursor: string | undefined;
    ultima: boolean;
    nomeDoSetor: (id: number | null) => string;
    aoCarregarMais: (cursor: string) => void;
}) {
    const consulta = useListarNC({ minhas: visao === "minhas" ? "true" : undefined, cursor, limit: POR_PAGINA });
    const primeira = cursor === undefined;

    return (
        <TelaDaConsulta
            consulta={consulta}
            esqueleto={primeira ? undefined : <p className="py-4 text-sm">Carregando…</p>}
        >
            {({ data }) => {
                if (primeira && data.itensDaPagina.length === 0) {
                    return (
                        <EstadoDaTela
                            tipo="vazio"
                            titulo={visao === "minhas" ? "Nenhuma NC com você." : "Nenhuma NC registrada ainda."}
                            texto={
                                visao === "minhas"
                                    ? "Aqui aparecem as NCs em que você colabora ou aprova."
                                    : "Registre a primeira pela Nova NC."
                            }
                        />
                    );
                }
                return (
                    <>
                        <ul className="flex flex-col gap-2 md:gap-0">
                            {data.itensDaPagina.map((nc) => (
                                <LinhaDaNC key={nc.id} nc={nc} setor={nomeDoSetor(nc.setorId)} />
                            ))}
                        </ul>
                        {ultima && data.proximoCursor && (
                            <div className="mt-4 flex justify-center">
                                <Button variant="outline" onClick={() => aoCarregarMais(data.proximoCursor as string)}>
                                    Carregar mais
                                </Button>
                            </div>
                        )}
                    </>
                );
            }}
        </TelaDaConsulta>
    );
}

// No computador, uma linha da tabela; no celular, um cartão de linhas justas (ui-ux.md §7.2)
function LinhaDaNC({ nc, setor }: { nc: NC; setor: string }) {
    const codigo = nc.codigo ?? "Rascunho";
    const titulo = nc.titulo?.trim() || "Sem título";
    return (
        <li>
            <Link
                to={`/ncs/${nc.id}`}
                className={cn(
                    "block rounded-lg border bg-card px-3 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring md:items-center md:rounded-none md:border-0 md:border-b md:bg-transparent",
                    COLUNAS,
                )}
            >
                {/* Celular */}
                <span className="flex flex-col gap-0.5 md:hidden">
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="truncate">
                            {codigo} · {setor}
                        </span>
                        <EstadoBadge estado={nc.estado} />
                    </span>
                    <span className="font-semibold">{titulo}</span>
                    <IndicadoresDaNC indicadores={nc.indicadores} />
                    <EtapaNC etapa={nc.etapa} />
                </span>
                {/* Computador */}
                <span className="hidden text-sm text-muted-foreground tabular-nums md:block">{codigo}</span>
                <span className="hidden min-w-0 md:flex md:flex-col md:gap-0.5">
                    <span className="truncate font-medium">{titulo}</span>
                    <IndicadoresDaNC indicadores={nc.indicadores} />
                </span>
                <span className="hidden md:block">
                    <EstadoBadge estado={nc.estado} />
                </span>
                <span className="hidden min-w-0 md:block">
                    <EtapaNC etapa={nc.etapa} />
                </span>
                <span className="hidden truncate text-sm md:block">{setor}</span>
                <span className="hidden text-sm tabular-nums md:block">{diaNaTela(nc.detectadoEm)}</span>
            </Link>
        </li>
    );
}
