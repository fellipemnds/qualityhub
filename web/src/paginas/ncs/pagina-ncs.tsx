import { Plus, Search, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import {
    type ContarNCParams,
    type ListarNC200ItensDaPaginaItem,
    type ListarNCParams,
    useContarNC,
    useListarNC,
    useListarSetores,
} from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC, IndicadoresDaNC } from "@/components/etapa-nc";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { diaNaTela } from "@/lib/datas";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

type NC = ListarNC200ItensDaPaginaItem;
type Visao = "todas" | "minhas" | "vencidas";
type Filtros = { busca: string; setorId: string; semAprovador: boolean };

const SEM_FILTRO: Filtros = { busca: "", setorId: "", semAprovador: false };

const VISOES: { valor: Visao; rotulo: string }[] = [
    { valor: "todas", rotulo: "Todas" },
    { valor: "minhas", rotulo: "Minhas" },
    { valor: "vencidas", rotulo: "Vencidas" },
];

// Os filtros, os mesmos no GET /nc e no GET /nc/contagens; o filtro vazio não vai
function semVisao(filtros: Filtros): ContarNCParams {
    return {
        busca: filtros.busca || undefined,
        setorId: filtros.setorId ? Number(filtros.setorId) : undefined,
        semAprovador: filtros.semAprovador ? "true" : undefined,
    };
}

// O que vai para o GET /nc, sem o cursor: a visão vira o minhas ou o vencido
function parametros(visao: Visao, filtros: Filtros): ListarNCParams {
    return {
        ...semVisao(filtros),
        minhas: visao === "minhas" ? "true" : undefined,
        vencido: visao === "vencidas" ? "true" : undefined,
        limit: POR_PAGINA,
    };
}

const POR_PAGINA = 25;

// As colunas do computador, as mesmas no cabeçalho e nas linhas
const COLUNAS =
    "md:grid md:grid-cols-[8.5rem_minmax(10rem,1fr)_8rem_minmax(0,15rem)_minmax(0,9rem)_5.5rem_6rem] md:gap-4";

// T-04 Lista de NCs (ui-ux.md §7.2, decisão (f) da B2): as visões Todas, Minhas e Vencidas, a busca por código ou
// título, o setor e o "sem aprovador" (B4), e o "Carregar mais". Trocar a visão ou um filtro volta à primeira página.
// O setor e os responsáveis (o "Com quem") vêm no item (3.1, B39); as contagens, do GET /nc/contagens (3.2).
// shortcut: sem os filtros de estado, origem, classificação, período e etapa (C-3, 3.3); a API já filtra estado, origem,
// classificação e período, falta só a tela
export function PaginaNCs() {
    const eu = useEu();
    const [visao, setVisao] = useState<Visao>("todas");
    const [filtros, setFiltros] = useState<Filtros>(SEM_FILTRO);
    const [texto, setTexto] = useState("");
    // Os cursores das páginas já abertas: a primeira sem cursor; o "Carregar mais" acrescenta o próximo
    const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
    // Só as opções do filtro: os ativos, que qualquer pessoa vê (o nome de cada NC vem nela, B39)
    const setores = useListarSetores({ situacao: "ATIVO" });
    const podeCriar = eu?.papeis.some((papel) => papel === "EDITOR" || papel === "GERENTE") ?? false;

    function trocarVisao(nova: Visao) {
        setVisao(nova);
        setCursores([undefined]);
    }

    function filtrar(parte: Partial<Filtros>) {
        setFiltros((atuais) => ({ ...atuais, ...parte }));
        setCursores([undefined]);
    }

    const params = parametros(visao, filtros);
    const consultaDasContagens = useContarNC(semVisao(filtros));
    const contagens = consultaDasContagens.data?.status === 200 ? consultaDasContagens.data.data : undefined;
    const filtrado = filtros.busca !== "" || filtros.setorId !== "" || filtros.semAprovador;

    return (
        <section aria-labelledby="titulo-ncs">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h1 id="titulo-ncs" className="text-2xl font-semibold">
                        Não Conformidades
                    </h1>
                    {contagens && <FraseDoTopo abertas={contagens.abertas} vencidas={contagens.comPrazoVencido} />}
                </div>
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
                        {contagens && (
                            <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                                {contagens.visoes[valor]}
                            </span>
                        )}
                    </button>
                ))}
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {/* A busca vale no Enter (ou no "Ir" do teclado do celular); apagar tudo volta a lista na hora */}
                <search className="relative sm:w-72">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            filtrar({ busca: texto.trim() });
                        }}
                    >
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            type="search"
                            aria-label="Buscar por código ou título"
                            placeholder="Código ou título"
                            className="pl-9"
                            value={texto}
                            onChange={(e) => {
                                setTexto(e.target.value);
                                if (e.target.value === "") filtrar({ busca: "" });
                            }}
                        />
                    </form>
                </search>
                <Select
                    value={filtros.setorId || "todos"}
                    onValueChange={(valor) => filtrar({ setorId: valor === "todos" ? "" : valor })}
                >
                    <SelectTrigger className="w-full sm:w-56" aria-label="Setor">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="todos">Todos os setores</SelectItem>
                        {setores.data?.status === 200 &&
                            setores.data.data.map((setor) => (
                                <SelectItem key={setor.id} value={String(setor.id)}>
                                    {setor.nome}
                                </SelectItem>
                            ))}
                    </SelectContent>
                </Select>
                <div className="flex min-h-11 items-center gap-2">
                    <Checkbox
                        id="sem-aprovador"
                        checked={filtros.semAprovador}
                        onCheckedChange={(marcado) => filtrar({ semAprovador: marcado === true })}
                    />
                    <Label htmlFor="sem-aprovador">Sem aprovador</Label>
                </div>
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
                    <span>Com quem</span>
                    <span>Detecção</span>
                </div>
                {cursores.map((cursor, i) => (
                    <PaginaDaLista
                        key={`${JSON.stringify(params)}-${cursor ?? "primeira"}`}
                        visao={visao}
                        params={params}
                        filtrado={filtrado}
                        cursor={cursor}
                        anteriores={i * POR_PAGINA}
                        total={contagens?.visoes[visao]}
                        ultima={i === cursores.length - 1}
                        aoCarregarMais={(proximo) => setCursores((atuais) => [...atuais, proximo])}
                    />
                ))}
            </div>
        </section>
    );
}

function PaginaDaLista({
    visao,
    params,
    filtrado,
    cursor,
    anteriores,
    total,
    ultima,
    aoCarregarMais,
}: {
    visao: Visao;
    params: ListarNCParams;
    filtrado: boolean;
    cursor: string | undefined;
    // Quantas as páginas de cima já mostram (cheias, porque tiveram o próximo cursor) e o total da aba
    anteriores: number;
    total: number | undefined;
    ultima: boolean;
    aoCarregarMais: (cursor: string) => void;
}) {
    const consulta = useListarNC({ ...params, cursor });
    const primeira = cursor === undefined;

    return (
        <TelaDaConsulta
            consulta={consulta}
            esqueleto={primeira ? undefined : <p className="py-4 text-sm">Carregando…</p>}
        >
            {({ data }) => {
                if (primeira && data.itensDaPagina.length === 0) {
                    return filtrado || visao === "vencidas" ? (
                        <EstadoDaTela
                            tipo="vazio"
                            titulo={filtrado ? "Nenhuma NC com esses filtros." : "Nenhuma NC com prazo vencido."}
                            texto={
                                filtrado
                                    ? "Tire um filtro ou mude a busca."
                                    : "Aqui aparecem as NCs com uma ação ou verificação em aberto depois do prazo."
                            }
                        />
                    ) : (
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
                                <LinhaDaNC key={nc.id} nc={nc} />
                            ))}
                        </ul>
                        {ultima && (
                            <div className="mt-4 flex min-h-9 items-center justify-between gap-4">
                                <p className="text-sm text-muted-foreground">
                                    {total !== undefined &&
                                        `Mostrando ${anteriores + data.itensDaPagina.length} de ${total}`}
                                </p>
                                {data.proximoCursor && (
                                    <Button
                                        variant="outline"
                                        onClick={() => aoCarregarMais(data.proximoCursor as string)}
                                    >
                                        Carregar mais
                                    </Button>
                                )}
                            </div>
                        )}
                    </>
                );
            }}
        </TelaDaConsulta>
    );
}

// "38 abertas · ⚠ 3 com prazo vencido": o estado da fila, sem os filtros (ui-ux.md §7.2)
function FraseDoTopo({ abertas, vencidas }: { abertas: number; vencidas: number }) {
    return (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            {abertas === 1 ? "1 aberta" : `${abertas} abertas`}
            {vencidas > 0 && (
                <>
                    <span aria-hidden>·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-estado-vencida">
                        <TriangleAlert className="size-3.5" aria-hidden />
                        {vencidas} com prazo vencido
                    </span>
                </>
            )}
        </p>
    );
}

// No computador, uma linha da tabela; no celular, um cartão de linhas justas (ui-ux.md §7.2)
function LinhaDaNC({ nc }: { nc: NC }) {
    const codigo = nc.codigo ?? "Rascunho";
    const setor = nc.setor?.nome ?? "—";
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
                    <span className="flex items-center justify-between gap-2">
                        <EtapaNC etapa={nc.etapa} />
                        <ComQuem pessoas={nc.responsaveis} />
                    </span>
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
                <span className="hidden min-w-0 md:block">
                    {nc.setor ? (
                        <span className="inline-block max-w-full truncate rounded-full bg-muted px-2 py-0.5 text-xs font-medium align-middle">
                            {setor}
                        </span>
                    ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                    )}
                </span>
                <span className="hidden md:block">
                    <ComQuem pessoas={nc.responsaveis} />
                </span>
                <span className="hidden text-sm tabular-nums md:block">{diaNaTela(nc.detectadoEm)}</span>
            </Link>
        </li>
    );
}

// Os responsáveis da NC em iniciais (506:65287), até três e o resto em número; o nome inteiro para o leitor de tela
function ComQuem({ pessoas }: { pessoas: NC["responsaveis"] }) {
    if (pessoas.length === 0) return <span className="text-sm text-muted-foreground">—</span>;
    const visiveis = pessoas.slice(0, 3);
    const resto = pessoas.length - visiveis.length;
    return (
        <span className="flex items-center gap-1">
            {visiveis.map((p) => (
                <span key={p.id} title={p.nome}>
                    <AvatarDaPessoa nome={p.nome} className="size-6" />
                </span>
            ))}
            {resto > 0 && <span className="text-xs text-muted-foreground">+{resto}</span>}
            <span className="sr-only">Com {pessoas.map((p) => p.nome).join(", ")}</span>
        </span>
    );
}
