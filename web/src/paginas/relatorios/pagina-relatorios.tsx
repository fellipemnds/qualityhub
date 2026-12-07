import { ArrowUpRight, FileDown, TriangleAlert } from "lucide-react";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
    type RelatorioAtrasados200,
    type RelatorioEficacia200,
    type RelatorioNcsAbertas200,
    type RelatorioTempoFechamento200,
    useRelatorioAtrasados,
    useRelatorioEficacia,
    useRelatorioNcsAbertas,
    useRelatorioTempoFechamento,
} from "@/api/gerado";
import { EsqueletoDeBloco, TelaDaConsulta } from "@/components/estado-da-tela";
import { Button } from "@/components/ui/button";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import { linkDaLista } from "@/lib/filtros-da-lista";
import { GRUPOS } from "@/lib/itens-da-nc";
import { NOME_DO_SISTEMA } from "@/lib/marca";
import { oQueMudou } from "@/lib/o-que-mudou";
import { saudacao } from "@/lib/pendencias";
import { ATALHOS, mesesDaRegua, type Periodo, periodoDoAtalho } from "@/lib/periodo";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

const GraficoTempoMedio = lazy(() => import("./grafico-tempo-medio"));

type Atalho = (typeof ATALHOS)[number];

// T-08 (ui-ux.md §7.12, spec docs/specs/c5-relatorios.md): a régua do período manda em tudo embaixo, o "O que mudou" e
// as quatro colunas da RF-19. O período escolhido fica na URL (?periodo=3M), para voltar e para mandar o link
export function Relatorios() {
    const eu = useEu();
    const hoje = hojeEmSaoPaulo();
    const [busca, setBusca] = useSearchParams();
    const atalho: Atalho = ATALHOS.find((a) => a.atalho === busca.get("periodo")) ?? ATALHOS[3];

    // O "Tudo" começa no dia da primeira NC, que vem em toda resposta: o padrão (12 meses) o traz.
    // shortcut: histórico de mais de 10 anos passa do teto da API (400); recortar aqui quando chegar perto disso
    const padrao = useRelatorioNcsAbertas(undefined, { query: { enabled: atalho.atalho === "TUDO" } });
    const esperandoInicio = atalho.atalho === "TUDO" && padrao.isPending;
    const inicio = padrao.data?.status === 200 ? padrao.data.data.inicioDoHistorico : null;
    const periodo = periodoDoAtalho(atalho.atalho, hoje, inicio);
    const opcoes = { query: { enabled: !esperandoInicio } };

    const abertas = useRelatorioNcsAbertas(periodo, opcoes);
    const tempo = useRelatorioTempoFechamento(periodo, opcoes);
    const eficacia = useRelatorioEficacia(periodo, opcoes);
    const atrasados = useRelatorioAtrasados();
    const dadosAbertas = abertas.data?.status === 200 ? abertas.data.data : undefined;
    const dadosAtrasados = atrasados.data?.status === 200 ? atrasados.data.data : undefined;

    return (
        <section aria-labelledby="titulo-relatorios" className="flex flex-col gap-8">
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    {/* No papel, o nome do sistema e o da tela no lugar da saudação (o PDF, C-5 5.5). Sem o logo da
                        empresa: Matthew decidiu ir sem ele (2026-12-07) */}
                    <p className="hidden text-sm text-muted-foreground print:block">{NOME_DO_SISTEMA} · Relatórios</p>
                    <p className="text-sm text-muted-foreground first-letter:uppercase">
                        {new Intl.DateTimeFormat("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                        }).format(new Date())}
                    </p>
                    <h1 id="titulo-relatorios" className="mt-1 text-2xl font-semibold">
                        <span className="print:hidden">
                            {saudacao()}
                            {eu ? `, ${eu.apelido ?? eu.nome.split(" ")[0]}` : ""}
                        </span>
                        <span className="hidden print:inline">Relatórios</span>
                    </h1>
                    <p className="mt-1 text-muted-foreground">{resumo(dadosAtrasados, dadosAbertas)}</p>
                </div>
                {/* O PDF é o da impressão do navegador ("Salvar como PDF"): o CSS de impressão (index.css) tira a doca, a
                    régua e o escuro. shortcut: o nome do arquivo é o título da aba; um PDF gerado no servidor, se a
                    empresa pedir um modelo fixo */}
                <Button variant="outline" className="min-h-11 sm:min-h-9 print:hidden" onClick={() => window.print()}>
                    <FileDown aria-hidden="true" />
                    Baixar PDF
                </Button>
            </header>

            <Regua
                hoje={hoje}
                periodo={periodo}
                atalho={atalho}
                totalDeAbertas={dadosAbertas?.total}
                aoEscolher={(escolhido) => setBusca({ periodo: escolhido.atalho }, { replace: true })}
            />

            {dadosAbertas && dadosAtrasados && (
                <OQueMudou abertas={dadosAbertas} atrasadas={dadosAtrasados.itens.length} atalho={atalho} />
            )}

            <div className="grid gap-10 lg:grid-cols-2 xl:grid-cols-4 xl:gap-0 xl:divide-x print:grid-cols-2 print:gap-8 print:divide-x-0">
                <Coluna id="titulo-abertas" titulo="NCs abertas" link={linkDaLista(periodo)}>
                    <TelaDaConsulta consulta={abertas} esqueleto={<EsqueletoDeBloco />}>
                        {({ data }) => <NcsAbertas dados={data} />}
                    </TelaDaConsulta>
                </Coluna>
                <Coluna id="titulo-tempo" titulo="Tempo médio até fechar">
                    <TelaDaConsulta consulta={tempo} esqueleto={<EsqueletoDeBloco />}>
                        {({ data }) => <TempoMedio dados={data} />}
                    </TelaDaConsulta>
                </Coluna>
                <Coluna id="titulo-atrasados" titulo="Atrasadas" link="/ncs?visao=vencidas">
                    <TelaDaConsulta consulta={atrasados} esqueleto={<EsqueletoDeBloco />}>
                        {({ data }) => <Atrasados dados={data} />}
                    </TelaDaConsulta>
                </Coluna>
                <Coluna id="titulo-eficacia" titulo="Eficácia">
                    <TelaDaConsulta consulta={eficacia} esqueleto={<EsqueletoDeBloco />}>
                        {({ data }) => <Eficacia dados={data} />}
                    </TelaDaConsulta>
                </Coluna>
            </div>
        </section>
    );
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
const dias = (n: number) => plural(n, "dia", "dias");
const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const porcentagem = (parte: number, todo: number) => (todo === 0 ? 0 : Math.round((parte / todo) * 100));

function resumo(atrasados: RelatorioAtrasados200 | undefined, abertas: RelatorioNcsAbertas200 | undefined) {
    const partes: string[] = [];
    const maisAntigo = atrasados?.itens[0];
    if (atrasados && maisAntigo) {
        const itens = plural(atrasados.itens.length, "item atrasado", "itens atrasados");
        partes.push(`${itens}, o mais antigo há ${dias(maisAntigo.diasDeAtraso)}`);
    }
    if (abertas) {
        partes.push(`${plural(abertas.total, "NC aberta", "NCs abertas")} no período`);
    }
    return partes.join(" · ");
}

// A comparação com o período anterior: a seta e o texto, nunca só a cor (ui-ux.md §7.12)
function Comparacao({
    diferenca,
    unidade,
    acima = "a mais",
    abaixo = "a menos",
}: {
    diferenca: number;
    unidade: (n: number) => string;
    acima?: string;
    abaixo?: string;
}) {
    const texto =
        diferenca === 0
            ? "= igual ao período anterior"
            : `${diferenca > 0 ? "↑" : "↓"} ${unidade(Math.abs(diferenca))} ${diferenca > 0 ? acima : abaixo} que no período anterior`;
    return <p className="text-sm text-muted-foreground">{texto}</p>;
}

function Regua({
    hoje,
    periodo,
    atalho,
    totalDeAbertas,
    aoEscolher,
}: {
    hoje: string;
    periodo: Periodo;
    atalho: Atalho;
    totalDeAbertas: number | undefined;
    aoEscolher: (atalho: Atalho) => void;
}) {
    const meses = mesesDaRegua(hoje, periodo);
    const tudo = atalho.atalho === "TUDO";
    return (
        <div className="flex flex-col gap-3">
            {/* O trilho são os últimos 24 meses, com o período hachurado; a frase embaixo diz o mesmo em texto */}
            <div aria-hidden="true" className="print:hidden">
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{meses[0]?.mes.slice(0, 4)}</span>
                    <span>{hoje.slice(0, 4)}</span>
                </div>
                <div className="mt-1 flex h-8 overflow-hidden rounded-md border">
                    {meses.map((m) => (
                        <div
                            key={m.mes}
                            className={cn(
                                "flex flex-1 items-end justify-center border-r pb-1 text-[11px] text-muted-foreground last:border-r-0",
                                (tudo || m.noPeriodo) && "hachura font-medium text-foreground",
                            )}
                        >
                            <span className="hidden xl:inline">{m.rotulo}</span>
                        </div>
                    ))}
                </div>
            </div>
            <fieldset className="flex flex-wrap gap-1 print:hidden">
                <legend className="sr-only">Período</legend>
                {/* O nome é o texto que se vê (3M, 3 meses), não o longo: quem usa a voz diz o que vê (WCAG 2.5.3) */}
                {ATALHOS.map((a) => (
                    <Button
                        key={a.atalho}
                        size="sm"
                        variant={a.atalho === atalho.atalho ? "secondary" : "ghost"}
                        aria-pressed={a.atalho === atalho.atalho}
                        className="min-h-11 rounded-full sm:min-h-8"
                        onClick={() => aoEscolher(a)}
                    >
                        <span className="lg:hidden">{a.curto}</span>
                        <span className="hidden lg:inline">{a.computador}</span>
                    </Button>
                ))}
            </fieldset>
            <p className="text-sm text-muted-foreground">
                {atalho.longo} · {diaNaTela(periodo.de)} a {diaNaTela(periodo.ate)}
                {totalDeAbertas !== undefined && ` · ${plural(totalDeAbertas, "NC aberta", "NCs abertas")} no período`}
            </p>
        </div>
    );
}

function OQueMudou({
    abertas,
    atrasadas,
    atalho,
}: {
    abertas: RelatorioNcsAbertas200;
    atrasadas: number;
    atalho: Atalho;
}) {
    const frases = oQueMudou(abertas, atrasadas);
    return (
        <section aria-labelledby="titulo-o-que-mudou" className="rounded-xl border bg-card p-4">
            <h2 id="titulo-o-que-mudou" className="font-semibold">
                O que mudou {atalho.frase}
            </h2>
            {frases.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nada mudou o bastante para virar destaque.</p>
            ) : (
                <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                    {frases.map((frase) => (
                        <li key={frase.texto} className="flex items-start gap-2">
                            {frase.alerta ? (
                                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
                            ) : (
                                <ArrowUpRight
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                                />
                            )}
                            {frase.texto}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

// As colunas não têm caixa: uma linha fina as separa no computador (ui-ux.md §7.12)
// O ↗ do título abre a lista de NCs daquele relatório, quando a lista tem o filtro que o reproduz (J12, spec C-5 §2)
function Coluna({ id, titulo, link, children }: { id: string; titulo: string; link?: string; children: ReactNode }) {
    return (
        <section
            aria-labelledby={id}
            className="flex min-w-0 flex-col gap-3 break-inside-avoid xl:px-6 xl:first:pl-0 xl:last:pr-0 print:px-0"
        >
            <h2 id={id} className="text-sm font-medium text-muted-foreground">
                {link ? (
                    <Link to={link} className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
                        {titulo}
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                        <span className="sr-only">: ver na lista de NCs</span>
                    </Link>
                ) : (
                    titulo
                )}
            </h2>
            {children}
        </section>
    );
}

const NumeroGrande = ({ children }: { children: ReactNode }) => (
    <p className="text-4xl font-semibold tabular-nums">{children}</p>
);

function NcsAbertas({ dados }: { dados: RelatorioNcsAbertas200 }) {
    const [por, setPor] = useState<"setor" | "origem">("setor");
    const linhas =
        por === "setor"
            ? dados.porSetor.map((l) => ({
                  chave: String(l.setorId),
                  rotulo: l.setor ?? "Sem setor",
                  n: l.quantidade,
                  // A lista não filtra "sem setor" nem "sem origem": essas linhas ficam sem link
                  link: l.setorId === null ? undefined : linkDaLista(dados.periodo, { setorId: l.setorId }),
              }))
            : dados.porOrigem.map((l) => ({
                  chave: String(l.origem),
                  rotulo: l.origem ? ROTULO.origem[l.origem] : "Sem origem",
                  n: l.quantidade,
                  link: l.origem === null ? undefined : linkDaLista(dados.periodo, { origem: l.origem }),
              }));
    return (
        <>
            <NumeroGrande>
                <Link to={linkDaLista(dados.periodo)} className="hover:underline">
                    {dados.total}
                </Link>
            </NumeroGrande>
            <Comparacao diferenca={dados.total - dados.anterior.total} unidade={String} />
            {dados.total > 0 && (
                <>
                    <fieldset className="flex gap-1">
                        <legend className="sr-only">Agrupar as NCs abertas</legend>
                        {(["setor", "origem"] as const).map((opcao) => (
                            <Button
                                key={opcao}
                                size="sm"
                                variant={por === opcao ? "secondary" : "ghost"}
                                aria-pressed={por === opcao}
                                className="min-h-11 rounded-full sm:min-h-8"
                                onClick={() => setPor(opcao)}
                            >
                                {opcao === "setor" ? "Por setor" : "Por origem"}
                            </Button>
                        ))}
                    </fieldset>
                    <ul className="flex flex-col gap-2.5 text-sm">
                        {linhas.map((linha) => (
                            <li key={linha.chave}>
                                <div className="flex justify-between gap-2">
                                    {linha.link ? (
                                        <Link to={linha.link} className="truncate underline-offset-2 hover:underline">
                                            {linha.rotulo}
                                        </Link>
                                    ) : (
                                        <span className="truncate">{linha.rotulo}</span>
                                    )}
                                    <span className="shrink-0 tabular-nums text-muted-foreground">
                                        {linha.n} · {porcentagem(linha.n, dados.total)}%
                                    </span>
                                </div>
                                <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
                                    <div
                                        className="h-full rounded-full bg-foreground"
                                        style={{ width: `${porcentagem(linha.n, dados.total)}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </>
    );
}

function TempoMedio({ dados }: { dados: RelatorioTempoFechamento200 }) {
    if (dados.mediaDias === null) {
        return (
            <>
                <NumeroGrande>—</NumeroGrande>
                <p className="text-sm text-muted-foreground">Nenhuma NC fechada no período.</p>
            </>
        );
    }
    const classificacoes = dados.porClassificacao.filter((c) => c.classificacao !== null && c.mediaDias !== null);
    return (
        <>
            <NumeroGrande>
                {numero(dados.mediaDias)} {dados.mediaDias === 1 ? "dia" : "dias"}
            </NumeroGrande>
            {dados.anterior.mediaDias === null ? (
                <p className="text-sm text-muted-foreground">Nenhuma NC fechada no período anterior.</p>
            ) : (
                <Comparacao
                    diferenca={dados.mediaDias - dados.anterior.mediaDias}
                    unidade={(n) => `${numero(n)} dias`}
                />
            )}
            <p className="text-sm text-muted-foreground">
                {plural(dados.fechadas, "NC fechada", "NCs fechadas")} no período
            </p>
            <ul className="flex flex-col gap-1 text-sm">
                {classificacoes.map((c) => (
                    <li key={String(c.classificacao)} className="flex justify-between gap-2">
                        <span>Classificação {c.classificacao === "MAIOR" ? "Maior" : "Menor"}</span>
                        <span className="tabular-nums text-muted-foreground">{numero(c.mediaDias ?? 0)} d</span>
                    </li>
                ))}
            </ul>
            <Suspense fallback={<div className="h-36" />}>
                <GraficoTempoMedio porMes={dados.porMes} />
            </Suspense>
            <p className="flex gap-4 text-xs text-muted-foreground" aria-hidden="true">
                <span className="flex items-center gap-1.5">
                    <span className="w-5 border-t-2 border-foreground" /> Maior
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="w-5 border-t-2 border-dashed border-foreground" /> Menor
                </span>
            </p>
        </>
    );
}

const caminho = (tipo: string, id: string) => `${GRUPOS.find((g) => g.tipo === tipo)?.caminho ?? "/ncs"}/${id}`;

function Atrasados({ dados }: { dados: RelatorioAtrasados200 }) {
    const maisAntigo = dados.itens[0];
    return (
        <>
            <NumeroGrande>
                {dados.itens.length}
                {dados.cortada && "+"}
            </NumeroGrande>
            <p className="text-sm text-muted-foreground">
                {maisAntigo
                    ? `O mais antigo há ${dias(maisAntigo.diasDeAtraso)}. Hoje, sem comparação.`
                    : "Nada atrasado hoje."}
            </p>
            {dados.itens.length > 0 && (
                <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto text-sm print:max-h-none print:overflow-visible">
                    {dados.itens.map((item) => (
                        <li key={item.registro.id}>
                            <div className="flex justify-between gap-2">
                                <Link className="underline" to={caminho(item.registro.tipo, item.registro.id)}>
                                    {item.registro.codigo ?? ROTULO.tipo[item.registro.tipo]}
                                </Link>
                                <span className="flex shrink-0 items-center gap-1 tabular-nums text-destructive">
                                    <TriangleAlert aria-hidden="true" className="size-3.5" />
                                    {dias(item.diasDeAtraso)}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {item.nc.codigo} · prazo {diaNaTela(item.prazo)}
                                {item.responsaveis.length > 0 &&
                                    ` · com ${item.responsaveis.map((p) => p.nome).join(", ")}`}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

// A barra segmentada separa os resultados por textura, não por tom (ui-ux.md §7.12): liso, hachurado e só o contorno
const TEXTURA = {
    EFICAZ: "bg-foreground",
    PARCIALMENTE_EFICAZ: "hachura",
    NAO_EFICAZ: "",
} as const;

function Eficacia({ dados }: { dados: RelatorioEficacia200 }) {
    const eficazes = dados.porResultado.find((r) => r.resultado === "EFICAZ")?.quantidade ?? 0;
    return (
        <>
            {dados.percentualEficaz === null ? (
                <>
                    <NumeroGrande>—</NumeroGrande>
                    <p className="text-sm text-muted-foreground">Nenhuma verificação concluída no período.</p>
                </>
            ) : (
                <>
                    <NumeroGrande>{numero(dados.percentualEficaz)}%</NumeroGrande>
                    {dados.anterior.percentualEficaz !== null && (
                        <Comparacao
                            diferenca={dados.percentualEficaz - dados.anterior.percentualEficaz}
                            unidade={(n) => (n === 1 ? "1 ponto" : `${numero(n)} pontos`)}
                            acima="acima"
                            abaixo="abaixo"
                        />
                    )}
                    <p className="text-sm text-muted-foreground">
                        {eficazes} de {plural(dados.verificacoes, "verificação", "verificações")} eficazes
                    </p>
                    <div className="flex h-4 overflow-hidden rounded-sm border border-foreground" aria-hidden="true">
                        {dados.porResultado.map((r) => (
                            <div
                                key={r.resultado}
                                className={cn("border-foreground not-last:border-r", TEXTURA[r.resultado])}
                                style={{ width: `${porcentagem(r.quantidade, dados.verificacoes)}%` }}
                            />
                        ))}
                    </div>
                    <ul className="flex flex-col gap-1 text-sm">
                        {dados.porResultado.map((r) => (
                            <li key={r.resultado} className="flex items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "size-3 shrink-0 rounded-xs border border-foreground",
                                        TEXTURA[r.resultado],
                                    )}
                                />
                                <span className="flex-1">{ROTULO.resultado[r.resultado]}</span>
                                <span className="tabular-nums text-muted-foreground">
                                    {r.quantidade} · {porcentagem(r.quantidade, dados.verificacoes)}%
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            <h3 className="mt-2 text-sm font-medium text-muted-foreground">Reincidência</h3>
            <p className="text-sm">
                {plural(dados.ncsReabertas, "NC reaberta", "NCs reabertas")} no período
                <span className="text-muted-foreground"> (no anterior: {dados.anterior.ncsReabertas})</span>
            </p>
        </>
    );
}
