import { useQueryClient } from "@tanstack/react-query";
import {
    ChevronRight,
    CircleCheck,
    ClipboardCheck,
    Clock,
    FilePen,
    type LucideIcon,
    Pencil,
    SearchCheck,
    Send,
    TriangleAlert,
    UserPlus,
    Wrench,
} from "lucide-react";
import { Link } from "react-router";
import { definirAprovador, useListarPendencias } from "@/api/gerado";
import { EsqueletoDeLista, EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { hojeEmSaoPaulo } from "@/lib/datas";
import {
    agruparPendencias,
    caminhoDaPendencia,
    fraseDoDia,
    type IdDoGrupo,
    type Pendencia,
    saudacao,
    textoDoPrazo,
    tiposEmDia,
} from "@/lib/pendencias";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { cn } from "@/lib/utils";

const ICONE: Record<IdDoGrupo, LucideIcon> = {
    VENCIDAS: TriangleAlert,
    APROVAR: ClipboardCheck,
    CORRIGIR: Pencil,
    VERIFICAR: SearchCheck,
    EXECUTAR: Wrench,
    SUBMETER_FECHAMENTO: Send,
    TRIAGEM: UserPlus,
    CONTINUAR_RASCUNHO: FilePen,
};

const rotulo = (p: Pendencia) => `${p.registro.codigo ?? "Rascunho"} · ${ROTULO.tipo[p.registro.tipo]}`;

// A T-03 (ui-ux.md §7.1), no tamanho da entrega (plano da entrega, linha das pendências): a saudação, o mais urgente
// e as gavetas com o "em dia". shortcut: sem o brilho da porta e sem a coluna Suas NCs; volta com a C3 do plano de
// implementação
export function Pendencias() {
    const eu = useEu();
    const consulta = useListarPendencias();
    const hoje = hojeEmSaoPaulo();
    const cache = useQueryClient();
    // O Assumir da Triagem: quem aprova se define aprovador da NC sem abrir (o backend confere o papel de novo)
    const { recusa, executar } = useAcao(() =>
        cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/pendencias") }),
    );
    const podeAssumir = (p: Pendencia) =>
        p.tipo === "TRIAGEM" && eu?.papeis.includes("APROVADOR") === true
            ? () => void executar(() => definirAprovador(p.registro.id, { usuarioId: eu.id }))
            : undefined;

    return (
        <section aria-labelledby="titulo-pendencias" className="flex flex-col gap-6">
            <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeLista />}>
                {({ data }) => {
                    const grupos = agruparPendencias(data.itens);
                    const emDia = tiposEmDia(data.itens, eu?.papeis ?? []);
                    const urgente = data.itens[0];
                    // No celular as gavetas começam fechadas, menos quando só há uma (ui-ux.md §7.1)
                    const abertas = grupos.length === 1 || !window.matchMedia("(max-width: 639px)").matches;
                    return (
                        <>
                            <header>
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
                                    {eu ? `, ${eu.nome.split(" ")[0]}` : ""}
                                </h1>
                                <p className="mt-1 text-muted-foreground">{fraseDoDia(data.itens, data.cortada)}</p>
                                {data.cortada && (
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        A lista mostra as 200 primeiras, pela urgência.
                                    </p>
                                )}
                            </header>

                            {urgente ? (
                                <MaisUrgente pendencia={urgente} hoje={hoje} />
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
                                                        <span className="tabular-nums text-muted-foreground">
                                                            {grupo.itens.length}
                                                        </span>
                                                        <ChevronRight
                                                            aria-hidden
                                                            className="size-4 transition-transform group-open:rotate-90"
                                                        />
                                                    </summary>
                                                    <ul className="flex flex-col py-2">
                                                        {grupo.itens.map((p) => (
                                                            <li key={`${p.tipo}-${p.registro.id}`}>
                                                                <Linha
                                                                    pendencia={p}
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
                                                {emDia.join(", ")}: em dia
                                            </p>
                                        )}
                                    </div>
                                </section>
                            )}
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

// A NC do item, ou o motivo no Corrigir (L7)
function Contexto({ pendencia }: { pendencia: Pendencia }) {
    const daNC = pendencia.registro.tipo === "NAO_CONFORMIDADE" ? pendencia.nc.titulo : null;
    const texto =
        pendencia.tipo === "CORRIGIR" && pendencia.motivo
            ? `Motivo: ${pendencia.motivo}`
            : (daNC ?? `${pendencia.nc.codigo ?? "NC"} · ${pendencia.nc.titulo ?? ""}`);
    return <span className="min-w-0 truncate text-xs text-muted-foreground">{texto}</span>;
}

function Linha({ pendencia, hoje, assumir }: { pendencia: Pendencia; hoje: string; assumir?: () => void }) {
    const link = (
        <Link
            to={caminhoDaPendencia(pendencia)}
            className="flex min-h-11 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm">{rotulo(pendencia)}</span>
                <Contexto pendencia={pendencia} />
            </span>
            <Prazo pendencia={pendencia} hoje={hoje} />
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

// O atalho para a primeira da lista (a ordem da urgência vem da API): o item continua na gaveta dele
function MaisUrgente({ pendencia, hoje }: { pendencia: Pendencia; hoje: string }) {
    const grupo = pendencia.situacaoDoPrazo === "VENCIDO" ? "VENCIDAS" : pendencia.tipo;
    const Icone = ICONE[grupo];
    return (
        <section aria-labelledby="titulo-urgente" className="rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Icone aria-hidden className="size-4" />
                <h2 id="titulo-urgente" className="text-sm text-muted-foreground">
                    O mais urgente · {ROTULO_DO_TIPO[pendencia.tipo]}
                </h2>
                <Prazo pendencia={pendencia} hoje={hoje} />
            </div>
            <p className="mt-2 font-medium">{rotulo(pendencia)}</p>
            <Contexto pendencia={pendencia} />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                {pendencia.registro.tipo !== "NAO_CONFORMIDADE" && (
                    <Button asChild variant="outline">
                        <Link to={`/ncs/${pendencia.nc.id}`}>Ver a NC</Link>
                    </Button>
                )}
                <Button asChild>
                    <Link to={caminhoDaPendencia(pendencia)}>Abrir</Link>
                </Button>
            </div>
        </section>
    );
}

const ROTULO_DO_TIPO: Record<Pendencia["tipo"], string> = {
    APROVAR: "Aprovar",
    CORRIGIR: "Corrigir",
    CONTINUAR_RASCUNHO: "Continuar o rascunho",
    TRIAGEM: "Definir o aprovador",
    EXECUTAR: "Executar a ação",
    VERIFICAR: "Verificar a eficácia",
    SUBMETER_FECHAMENTO: "Enviar para fechamento",
};
