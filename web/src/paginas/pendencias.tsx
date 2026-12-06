import { useQueryClient } from "@tanstack/react-query";
import {
    AtSign,
    ChevronDown,
    ChevronRight,
    CircleCheck,
    ClipboardCheck,
    Clock,
    FilePen,
    FileText,
    type LucideIcon,
    Pencil,
    RotateCcw,
    SearchCheck,
    Send,
    TriangleAlert,
    UserPlus,
    Wrench,
} from "lucide-react";
import { Link } from "react-router";
import { definirAprovador, useListarNC, useListarPendencias } from "@/api/gerado";
import { BrilhoIridescente } from "@/components/brilho-iridescente";
import { EsqueletoDeLista, EsqueletoDePendencias, EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC } from "@/components/etapa-nc";
import { AvisoDoApelido } from "@/components/eu/aviso-do-apelido";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import {
    agruparPendencias,
    caminhoDaPendencia,
    fraseDoDia,
    type IdDoGrupo,
    nomesDasPessoas,
    O_ITEM,
    type Pendencia,
    quandoMudou,
    rotuloDaPendencia,
    saudacao,
    textoDoPrazo,
    textoEmDia,
    tiposEmDia,
} from "@/lib/pendencias";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

const ICONE: Record<IdDoGrupo, LucideIcon> = {
    VENCIDAS: TriangleAlert,
    APROVAR: ClipboardCheck,
    CORRIGIR: Pencil,
    CRIAR_ACAO_SEGUINTE: RotateCcw,
    VERIFICAR: SearchCheck,
    EXECUTAR: Wrench,
    SUBMETER_FECHAMENTO: Send,
    TRIAGEM: UserPlus,
    CONTINUAR_RASCUNHO: FilePen,
    MENCIONADO: AtSign,
};

// A T-03 (ui-ux.md §7.1, Figma 542:18539): o brilho, a saudação com o avatar, o mais urgente, as gavetas com o "em dia"
// e, ao lado, as NCs da pessoa (C-3, 3.5)
export function Pendencias() {
    const eu = useEu();
    const consulta = useListarPendencias();
    const hoje = hojeEmSaoPaulo();
    const cache = useQueryClient();
    // O Assumir da Triagem: quem aprova se define aprovador da NC sem abrir (o backend confere o papel de novo)
    const { recusa, executar } = useAcao(() =>
        cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/pendencias") }),
    );
    const podeCriar = eu?.papeis.some((papel) => papel === "EDITOR" || papel === "GERENTE") ?? false;
    const podeAssumir = (p: Pendencia) =>
        p.tipo === "TRIAGEM" && eu?.papeis.includes("APROVADOR") === true
            ? () => void executar(() => definirAprovador(p.registro.id, { usuarioId: eu.id }))
            : undefined;

    return (
        <section aria-labelledby="titulo-pendencias" className="flex flex-col gap-6">
            <BrilhoIridescente />
            {eu && <AvisoDoApelido eu={eu} />}
            <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDePendencias />}>
                {({ data }) => {
                    const grupos = agruparPendencias(data.itens);
                    const emDia = tiposEmDia(data.itens, eu?.papeis ?? []);
                    const urgente = data.itens[0];
                    // No celular as gavetas começam fechadas, menos quando só há uma (ui-ux.md §7.1)
                    const abertas = grupos.length === 1 || !window.matchMedia("(max-width: 639px)").matches;
                    return (
                        <>
                            <header className="flex items-start gap-4">
                                {eu && <AvatarDaPessoa pessoa={eu} className="hidden size-14 text-lg sm:flex" />}
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm text-muted-foreground first-letter:uppercase">
                                        {new Intl.DateTimeFormat("pt-BR", {
                                            timeZone: "America/Sao_Paulo",
                                            weekday: "long",
                                            day: "numeric",
                                            month: "long",
                                        }).format(new Date())}
                                    </p>
                                    <h1 id="titulo-pendencias" className="mt-1 text-2xl font-semibold">
                                        {saudacao()}
                                        {eu ? `, ${eu.apelido ?? eu.nome.split(" ")[0]}` : ""}
                                    </h1>
                                    <p className="mt-1 text-muted-foreground">{fraseDoDia(data.itens, data.cortada)}</p>
                                    {data.cortada && (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            A lista mostra as 200 primeiras, pela urgência.
                                        </p>
                                    )}
                                </div>
                                {podeCriar && (
                                    <Button asChild variant="outline" className="hidden sm:inline-flex">
                                        <Link to="/ncs/nova">Nova NC</Link>
                                    </Button>
                                )}
                            </header>

                            {urgente ? (
                                <MaisUrgente pendencia={urgente} hoje={hoje} euId={eu?.id} />
                            ) : (
                                <EstadoDaTela
                                    tipo="vazio"
                                    titulo="Você está em dia"
                                    texto="Quando alguém pedir sua aprovação ou um prazo chegar perto, aparece aqui."
                                    acao={
                                        <Button asChild variant="outline">
                                            <Link to="/ncs">Ver as NCs</Link>
                                        </Button>
                                    }
                                />
                            )}

                            {/* Abaixo de 1024 px, as Suas NCs ficam no fim, depois de todas as gavetas: o caminho para
                                elas sobe para cá (C-10, 10.3) */}
                            {grupos.length > 0 && (
                                <Link
                                    to="/ncs?visao=minhas"
                                    className="-mt-2 flex min-h-11 items-center gap-2 self-start text-sm underline underline-offset-4 hover:text-foreground lg:hidden"
                                >
                                    Suas NCs em andamento
                                    <ChevronRight aria-hidden className="size-4" />
                                </Link>
                            )}

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                                {grupos.length > 0 && (
                                    <section aria-labelledby="titulo-hoje" className="flex flex-col gap-3">
                                        <h2 id="titulo-hoje" className="text-lg font-semibold">
                                            Para você hoje
                                        </h2>
                                        {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
                                        <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
                                            {grupos.map((grupo) => {
                                                const Icone = ICONE[grupo.id];
                                                return (
                                                    <details
                                                        key={grupo.id}
                                                        open={abertas}
                                                        className="group border-b last:border-b-0"
                                                    >
                                                        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 bg-muted/50 px-4 font-medium [&::-webkit-details-marker]:hidden">
                                                            <Icone
                                                                aria-hidden
                                                                className={cn(
                                                                    "size-4",
                                                                    grupo.id === "VENCIDAS" && "text-destructive",
                                                                )}
                                                            />
                                                            <span className="flex-1">{grupo.nome}</span>
                                                            <span className="rounded-full bg-background px-2 py-0.5 text-xs tabular-nums">
                                                                {grupo.itens.length}
                                                            </span>
                                                            <ChevronDown
                                                                aria-hidden
                                                                className="size-4 transition-transform group-open:rotate-180"
                                                            />
                                                        </summary>
                                                        <ul className="flex flex-col py-2">
                                                            {grupo.itens.map((p) => (
                                                                <li key={`${p.tipo}-${p.registro.id}`}>
                                                                    <Linha
                                                                        pendencia={p}
                                                                        naGavetaDasVencidas={grupo.id === "VENCIDAS"}
                                                                        hoje={hoje}
                                                                        assumir={podeAssumir(p)}
                                                                    />
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </details>
                                                );
                                            })}
                                            {emDia.length > 0 && (
                                                <p className="flex min-h-12 items-center gap-3 px-4 text-sm text-muted-foreground">
                                                    <CircleCheck aria-hidden className="size-4" />
                                                    {textoEmDia(emDia)}
                                                </p>
                                            )}
                                        </div>
                                    </section>
                                )}
                                <SuasNCs />
                            </div>
                        </>
                    );
                }}
            </TelaDaConsulta>
        </section>
    );
}

function Prazo({ pendencia, hoje }: { pendencia: Pendencia; hoje: string }) {
    if (!pendencia.prazo) return null;
    const vencido = pendencia.situacaoDoPrazo === "VENCIDO";
    const vencendo = pendencia.situacaoDoPrazo === "VENCENDO";
    const Icone = vencido ? TriangleAlert : Clock;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 text-xs tabular-nums",
                vencido ? "font-medium text-destructive" : vencendo ? "font-medium" : "text-muted-foreground",
            )}
        >
            <Icone aria-hidden className="size-3.5" />
            {textoDoPrazo(pendencia.prazo, hoje)}
        </span>
    );
}

// Embaixo do rótulo: o motivo no Corrigir (L7); nas Vencidas, o que fazer, que a gaveta não diz; senão, a NC do item
function Contexto({ pendencia, comOQueFazer }: { pendencia: Pendencia; comOQueFazer?: boolean }) {
    const daNC = pendencia.registro.tipo === "NAO_CONFORMIDADE" ? null : (pendencia.nc.codigo ?? "NC");
    const ncInteira = `${pendencia.nc.codigo ?? "NC"} · ${pendencia.nc.titulo ?? ""}`;
    let texto: string;
    if (pendencia.tipo === "CORRIGIR" && pendencia.motivo) {
        texto = `Motivo: ${pendencia.motivo}`;
    } else if (pendencia.tipo === "CRIAR_ACAO_SEGUINTE") {
        // O texto da verificação é o código da ação de onde ela veio (docs/specs/acao-seguinte.md)
        texto = `${pendencia.texto ?? "A ação"} foi parcialmente eficaz: falta criar outra ação`;
    } else if (pendencia.tipo === "MENCIONADO") {
        texto = "Você foi mencionado num comentário";
    } else if (comOQueFazer) {
        texto = [ROTULO_DO_TIPO[pendencia.tipo], daNC].filter(Boolean).join(" · ");
    } else if (pendencia.tipo === "TRIAGEM") {
        texto = "Sem aprovador";
    } else {
        texto = daNC ? ncInteira : ROTULO_DO_TIPO[pendencia.tipo];
    }
    return <span className="min-w-0 truncate text-xs text-muted-foreground">{texto}</span>;
}

// Uma linha (542:18539): o item e, embaixo, o contexto; à direita, o prazo, se tiver, ou há quanto tempo chegou
function Linha({
    pendencia,
    hoje,
    assumir,
    naGavetaDasVencidas,
}: {
    pendencia: Pendencia;
    hoje: string;
    assumir?: () => void;
    naGavetaDasVencidas?: boolean;
}) {
    const link = (
        <Link
            to={caminhoDaPendencia(pendencia)}
            data-linha
            className="flex min-h-11 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                {/* No celular, até duas linhas: numa só, o código ocupava a linha e o título não aparecia (C-10, 10.3) */}
                <span className="line-clamp-2 text-sm sm:truncate">{rotuloDaPendencia(pendencia)}</span>
                <Contexto pendencia={pendencia} comOQueFazer={naGavetaDasVencidas} />
            </span>
            {pendencia.prazo ? (
                <Prazo pendencia={pendencia} hoje={hoje} />
            ) : (
                <span className="shrink-0 text-xs text-muted-foreground">{quandoMudou(pendencia, hoje)}</span>
            )}
            <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </Link>
    );
    if (!assumir) return link;
    // O botão ao lado do link, não dentro: um controle dentro do outro confunde o leitor de tela
    return (
        <div className="flex items-center pr-4">
            <div className="min-w-0 flex-1">{link}</div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Assumir ${pendencia.registro.codigo ?? "a NC"} como aprovador`}
                onClick={assumir}
            >
                Assumir
            </Button>
        </div>
    );
}

// O atalho para a primeira da lista (a ordem da urgência vem da API): o item continua na gaveta dele. A borda que pega
// a luz (DESIGN.md §2.5): um fio na cor do texto, visível só no canto de cima, de onde o brilho vem
function MaisUrgente({ pendencia, hoje, euId }: { pendencia: Pendencia; hoje: string; euId: string | undefined }) {
    const grupo = pendencia.situacaoDoPrazo === "VENCIDO" ? "VENCIDAS" : pendencia.tipo;
    const Icone = ICONE[grupo];
    const doItem = pendencia.registro.tipo !== "NAO_CONFORMIDADE";
    return (
        <section
            aria-labelledby="titulo-urgente"
            className="relative flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center"
        >
            <span
                aria-hidden
                className="pointer-events-none absolute -inset-px rounded-xl border border-foreground/25 [mask-image:linear-gradient(160deg,black,transparent_35%)] dark:border-foreground/45"
            />
            <span className="hidden size-12 shrink-0 items-center justify-center rounded-lg bg-muted sm:flex">
                <Icone aria-hidden className={cn("size-5", grupo === "VENCIDAS" && "text-destructive")} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 id="titulo-urgente" className="text-xs text-muted-foreground">
                        O mais urgente · {ROTULO_DO_TIPO[pendencia.tipo]}
                    </h2>
                    <Prazo pendencia={pendencia} hoje={hoje} />
                    {pendencia.situacaoDoPrazo === "VENCIDO" && pendencia.prazo && (
                        <span className="text-xs text-muted-foreground">
                            o prazo era {diaNaTela(pendencia.prazo.slice(0, 10))}
                        </span>
                    )}
                </div>
                <p className="font-medium">{rotuloDaPendencia(pendencia)}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {doItem && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                            <FileText aria-hidden className="size-3.5 shrink-0" />
                            <span className="truncate">
                                {pendencia.nc.codigo ?? "NC"} · {pendencia.nc.titulo}
                            </span>
                        </span>
                    )}
                    {pendencia.responsaveis.length > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                            <span className="flex -space-x-1">
                                {pendencia.responsaveis.slice(0, 3).map((pessoa) => (
                                    <AvatarDaPessoa
                                        key={pessoa.id}
                                        pessoa={pessoa}
                                        className="size-5 text-[0.6rem] ring-2 ring-card"
                                    />
                                ))}
                            </span>
                            {nomesDasPessoas(pendencia.responsaveis, euId)}
                        </span>
                    )}
                </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                {doItem && (
                    <Button asChild variant="outline">
                        <Link to={`/ncs/${pendencia.nc.id}`}>Ver a NC</Link>
                    </Button>
                )}
                <Button asChild>
                    <Link to={caminhoDaPendencia(pendencia)}>Abrir {O_ITEM[pendencia.registro.tipo]}</Link>
                </Button>
            </div>
        </section>
    );
}

// As NCs em andamento em que a pessoa está, ao lado das gavetas (542:18539): as cinco primeiras e o caminho para a aba
// Minhas da lista
function SuasNCs() {
    const consulta = useListarNC({ minhas: "true", emAndamento: "true", limit: 5 });
    return (
        <section aria-labelledby="titulo-suas-ncs" className="flex flex-col gap-3">
            <h2 id="titulo-suas-ncs" className="text-lg font-semibold">
                Suas NCs
            </h2>
            <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeLista />}>
                {({ data }) => (
                    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
                        {data.itensDaPagina.length === 0 ? (
                            <p className="px-4 py-3 text-sm text-muted-foreground">Nenhuma NC em andamento com você.</p>
                        ) : (
                            <ul>
                                {data.itensDaPagina.map((nc) => (
                                    <li key={nc.id} className="border-b">
                                        <Link
                                            to={`/ncs/${nc.id}`}
                                            className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                                        >
                                            <FileText aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                                            <span className="flex min-w-0 flex-1 flex-col gap-1">
                                                <span className="truncate text-sm">
                                                    {nc.codigo ?? "Rascunho"} · {nc.titulo ?? "Sem título"}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    <EtapaNC etapa={nc.etapa} />
                                                </span>
                                            </span>
                                            <ChevronRight
                                                aria-hidden
                                                className="size-4 shrink-0 text-muted-foreground"
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Link
                            to="/ncs?visao=minhas"
                            className="flex min-h-11 items-center px-4 text-sm underline underline-offset-4 hover:text-foreground"
                        >
                            Ver todas as suas NCs
                        </Link>
                    </div>
                )}
            </TelaDaConsulta>
        </section>
    );
}

const ROTULO_DO_TIPO: Record<Pendencia["tipo"], string> = {
    APROVAR: "Aprovar",
    CORRIGIR: "Corrigir",
    CRIAR_ACAO_SEGUINTE: "Criar outra ação",
    CONTINUAR_RASCUNHO: "Continuar o rascunho",
    TRIAGEM: "Definir o aprovador",
    EXECUTAR: "Executar a ação",
    VERIFICAR: "Verificar a eficácia",
    SUBMETER_FECHAMENTO: "Enviar para fechamento",
    MENCIONADO: "Ver a menção",
};
