import { ChevronDown, ListFilter, Plus, Search, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
    type ContarNCEtapa,
    type ListarNC200ItensDaPaginaItem,
    type ListarNCParams,
    useContarNC,
    useContarNCPorEtapa,
    useListarNC,
    useListarSetores,
} from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC, IndicadoresDaNC } from "@/components/etapa-nc";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { diaNaTela } from "@/lib/datas";
import {
    filtrado as algumFiltro,
    comVisao,
    type Filtros,
    filtrosDaUrl,
    maisFiltrosLigados,
    PERIODOS,
    type Periodo,
    parametros,
    semVisao,
    type Visao,
} from "@/lib/filtros-da-lista";
import { nomeDeChamada } from "@/lib/pessoa";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";
import { type Opcao, PilulaDeEscolha, PilulaDeMaisFiltros } from "./pilulas-de-filtro";

type NC = ListarNC200ItensDaPaginaItem;
const VISOES: { valor: Visao; rotulo: string }[] = [
    { valor: "todas", rotulo: "Todas" },
    { valor: "minhas", rotulo: "Minhas" },
    { valor: "vencidas", rotulo: "Vencidas" },
];

const POR_PAGINA = 25;

// As colunas do computador, as mesmas no cabeçalho e nas linhas. Só a partir de 1024 px (lg): entre 768 e 1023 as 7 colunas
// não cabem, e a etapa ficava por cima do "Com quem" (achado da C-10, 10.1); ali vale o cartão do celular. De 1024 a
// 1279, 5 colunas: o Setor e a Detecção vão para baixo do título, senão o título truncava com uns 18 caracteres (10.3)
const COLUNAS =
    "lg:grid lg:grid-cols-[8.5rem_minmax(10rem,1fr)_8rem_minmax(0,15rem)_5.5rem] xl:grid-cols-[8.5rem_minmax(10rem,1fr)_8rem_minmax(0,15rem)_minmax(0,9rem)_5.5rem_6rem] lg:gap-4";

// T-04 Lista de NCs (ui-ux.md §7.2, decisão (f) da B2): as visões Todas, Minhas e Vencidas, a busca por código ou
// título, as pílulas (Estado, Etapa, Setor e Mais filtros: origem, período e "sem aprovador"; 3.3) e o "Carregar
// mais". Trocar a visão ou um filtro volta à primeira página. O setor e os responsáveis (o "Com quem") vêm no item
// (3.1, B39); as contagens, do GET /nc/contagens (3.2). shortcut: sem o filtro de classificação, que a API já aceita;
// entra se a analista pedir
export function PaginaNCs() {
    const eu = useEu();
    // A aba e os filtros podem vir no link: o "Ver todas as suas NCs" da T-03 abre a Minhas; os relatórios (C-5 5.4)
    // trazem o recorte, o setor, a origem ou a aba Vencidas
    const [busca] = useSearchParams();
    const [visao, setVisao] = useState<Visao>(() =>
        VISOES.some((v) => v.valor === busca.get("visao")) ? (busca.get("visao") as Visao) : "todas",
    );
    const [filtros, setFiltros] = useState<Filtros>(() => filtrosDaUrl(busca));
    const [texto, setTexto] = useState("");
    const [agrupado, setAgrupado] = useState(false);
    // Só as opções do filtro: os ativos, que qualquer pessoa vê (o nome de cada NC vem nela, B39)
    const setores = useListarSetores({ situacao: "ATIVO" });
    const podeCriar = eu?.papeis.some((papel) => papel === "EDITOR" || papel === "GERENTE") ?? false;

    // Trocar a visão ou um filtro volta à primeira página: a lista é remontada pela chave, que leva os parâmetros
    function filtrar(parte: Partial<Filtros>) {
        setFiltros((atuais) => ({ ...atuais, ...parte }));
    }

    const params = parametros(visao, filtros, POR_PAGINA);
    const consultaDasContagens = useContarNC(semVisao(filtros));
    const contagens = consultaDasContagens.data?.status === 200 ? consultaDasContagens.data.data : undefined;
    const filtrado = algumFiltro(filtros);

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
                        onClick={() => setVisao(valor)}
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
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                    <PilulaDeEscolha
                        nome="Estado"
                        tudo="Todos os estados"
                        valor={filtros.estado}
                        opcoes={opcoesDe(ROTULO.estado)}
                        aoMudar={(estado) => filtrar({ estado })}
                    />
                    <PilulaDeEscolha
                        nome="Etapa"
                        tudo="Todas as etapas"
                        valor={filtros.etapa}
                        opcoes={opcoesDe(ROTULO.etapa)}
                        aoMudar={(etapa) => filtrar({ etapa })}
                    />
                    <PilulaDeEscolha
                        nome="Setor"
                        tudo="Todos os setores"
                        valor={filtros.setorId}
                        opcoes={
                            setores.data?.status === 200
                                ? setores.data.data.map((setor) => ({ valor: String(setor.id), rotulo: setor.nome }))
                                : []
                        }
                        aoMudar={(setorId) => filtrar({ setorId })}
                    />
                    <PilulaDeMaisFiltros
                        ligados={maisFiltrosLigados(filtros)}
                        aoLimpar={() => filtrar({ origem: "", periodo: "", semAprovador: false })}
                        secoes={[
                            {
                                nome: "Origem",
                                tudo: "Todas as origens",
                                valor: filtros.origem,
                                opcoes: opcoesDe(ROTULO.origem),
                                aoMudar: (origem) => filtrar({ origem: origem as Filtros["origem"] }),
                            },
                            {
                                nome: "Detectada nos",
                                tudo: "Qualquer data",
                                valor: filtros.periodo,
                                opcoes: opcoesDe(PERIODOS),
                                aoMudar: (periodo) => filtrar({ periodo: periodo as Periodo | "", recorte: null }),
                            },
                        ]}
                        semAprovador={filtros.semAprovador}
                        aoMudarSemAprovador={(semAprovador) => filtrar({ semAprovador })}
                    />
                    {filtros.recorte && (
                        <Button
                            variant="secondary"
                            size="sm"
                            className="shrink-0 rounded-full"
                            aria-label="Tirar o recorte do relatório"
                            onClick={() => filtrar({ recorte: null })}
                        >
                            Do relatório: {diaNaTela(filtros.recorte.de)} a {diaNaTela(filtros.recorte.ate)}, sem
                            rascunho e canceladas
                            <X aria-hidden />
                        </Button>
                    )}
                </div>
                <Agrupar agrupado={agrupado} aoMudar={setAgrupado} />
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
                    <span className="hidden xl:block">Setor</span>
                    <span>Com quem</span>
                    <span className="hidden xl:block">Detecção</span>
                </div>
                {agrupado ? (
                    <ListaAgrupada
                        key={JSON.stringify(params)}
                        visao={visao}
                        filtros={filtros}
                        params={params}
                        filtrado={filtrado}
                    />
                ) : (
                    <ListaPaginada
                        key={JSON.stringify(params)}
                        visao={visao}
                        params={params}
                        filtrado={filtrado}
                        total={contagens?.visoes[visao]}
                    />
                )}
            </div>
        </section>
    );
}

// "Agrupar: nenhum ⌄", só no computador (ui-ux.md §7.2, item 4): para quem gerencia a fila
function Agrupar({ agrupado, aoMudar }: { agrupado: boolean; aoMudar: (agrupado: boolean) => void }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="ml-auto hidden min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground md:flex">
                <ListFilter className="size-4" aria-hidden />
                Agrupar: {agrupado ? "etapa" : "nenhum"}
                <ChevronDown className="size-3.5" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                    value={agrupado ? "etapa" : "nenhum"}
                    onValueChange={(valor) => aoMudar(valor === "etapa")}
                >
                    <DropdownMenuRadioItem value="nenhum">Nenhum</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="etapa">Etapa</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// As etapas das NCs já fechadas: o grupo começa recolhido
const RECOLHIDAS: ContarNCEtapa[] = ["FECHADA_ACAO_EM_EXECUCAO", "FECHADA_EM_VERIFICACAO", "CONCLUIDA"];

// Um grupo por etapa que tem NC, com a contagem ("Em investigação · 20"). Cada grupo é a lista com o filtro da etapa,
// com o seu cursor e o seu "Carregar mais": a paginação continua por cursor, grupo a grupo
function ListaAgrupada({
    visao,
    filtros,
    params,
    filtrado,
}: {
    visao: Visao;
    filtros: Filtros;
    params: ListarNCParams;
    filtrado: boolean;
}) {
    const consulta = useContarNCPorEtapa(comVisao(visao, filtros));
    return (
        <TelaDaConsulta consulta={consulta}>
            {({ data }) => {
                const grupos = (Object.keys(ROTULO.etapa) as ContarNCEtapa[]).filter((etapa) => (data[etapa] ?? 0) > 0);
                if (grupos.length === 0) {
                    return (
                        <EstadoDaTela
                            tipo="vazio"
                            titulo="Nenhuma NC nesta visão."
                            texto={filtrado ? "Tire um filtro ou mude a busca." : "Troque a aba ou registre uma NC."}
                        />
                    );
                }
                return grupos.map((etapa) => (
                    <GrupoDaEtapa
                        key={etapa}
                        etapa={etapa}
                        total={data[etapa] ?? 0}
                        visao={visao}
                        params={{ ...params, etapa }}
                        filtrado={filtrado}
                    />
                ));
            }}
        </TelaDaConsulta>
    );
}

function GrupoDaEtapa({
    etapa,
    total,
    visao,
    params,
    filtrado,
}: {
    etapa: ContarNCEtapa;
    total: number;
    visao: Visao;
    params: ListarNCParams;
    filtrado: boolean;
}) {
    // Recolhido, o grupo não busca as NCs: só a contagem, que já veio
    const [aberto, setAberto] = useState(!RECOLHIDAS.includes(etapa));
    return (
        <details open={aberto} onToggle={(e) => setAberto(e.currentTarget.open)} className="group mt-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-b text-sm font-medium [&::-webkit-details-marker]:hidden">
                <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" aria-hidden />
                <EtapaNC etapa={etapa} />
                <span className="text-muted-foreground">· {total}</span>
            </summary>
            {aberto && <ListaPaginada visao={visao} params={params} filtrado={filtrado} total={total} />}
        </details>
    );
}

// As páginas já abertas de uma lista: a primeira sem cursor; o "Carregar mais" acrescenta o próximo
function ListaPaginada({
    visao,
    params,
    filtrado,
    total,
}: {
    visao: Visao;
    params: ListarNCParams;
    filtrado: boolean;
    total: number | undefined;
}) {
    const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
    return cursores.map((cursor, i) => (
        <PaginaDaLista
            key={cursor ?? "primeira"}
            visao={visao}
            params={params}
            filtrado={filtrado}
            cursor={cursor}
            anteriores={i * POR_PAGINA}
            total={total}
            ultima={i === cursores.length - 1}
            aoCarregarMais={(proximo) => setCursores((atuais) => [...atuais, proximo])}
        />
    ));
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
                        <ul className="flex flex-col gap-2 lg:gap-0">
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

// As opções de uma pílula a partir do mapa de rótulos, na ordem dele
function opcoesDe<V extends string>(rotulos: Record<V, string>): Opcao<V>[] {
    return (Object.entries(rotulos) as [V, string][]).map(([valor, rotulo]) => ({ valor, rotulo }));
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
                data-linha
                className={cn(
                    "block rounded-lg border bg-card px-3 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring lg:items-center lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent",
                    COLUNAS,
                )}
            >
                {/* Celular */}
                <span className="flex flex-col gap-0.5 lg:hidden">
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
                <span className="hidden text-sm text-muted-foreground tabular-nums lg:block">{codigo}</span>
                <span className="hidden min-w-0 lg:flex lg:flex-col lg:gap-0.5">
                    <span className="truncate font-medium">{titulo}</span>
                    <span className="truncate text-xs text-muted-foreground xl:hidden">
                        {setor} · {diaNaTela(nc.detectadoEm)}
                    </span>
                    <IndicadoresDaNC indicadores={nc.indicadores} />
                </span>
                <span className="hidden lg:block">
                    <EstadoBadge estado={nc.estado} />
                </span>
                <span className="hidden min-w-0 lg:block">
                    <EtapaNC etapa={nc.etapa} />
                </span>
                <span className="hidden min-w-0 xl:block">
                    {nc.setor ? (
                        <span className="inline-block max-w-full truncate rounded-full bg-muted px-2 py-0.5 text-xs font-medium align-middle">
                            {setor}
                        </span>
                    ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                    )}
                </span>
                <span className="hidden lg:block">
                    <ComQuem pessoas={nc.responsaveis} />
                </span>
                <span className="hidden text-sm tabular-nums xl:block">{diaNaTela(nc.detectadoEm)}</span>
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
                <span key={p.id} title={nomeDeChamada(p)}>
                    <AvatarDaPessoa pessoa={p} className="size-6" />
                </span>
            ))}
            {resto > 0 && <span className="text-xs text-muted-foreground">+{resto}</span>}
            <span className="sr-only">Com {pessoas.map(nomeDeChamada).join(", ")}</span>
        </span>
    );
}
