import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
    type ComentarNCBodyConteudo,
    comentarNC,
    excluirComentario,
    type FeedNC200ItensDaPaginaItem,
    type FeedNCTipo,
    feedNC,
} from "@/api/gerado";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAcao } from "@/lib/acao";
import { linhaDoHistorico } from "@/lib/historico";
import { useEu } from "@/lib/sessao";

const POR_PAGINA = 30;
// O mesmo teto do backend (TEXTO_LONGO, spec D-3)
const TETO = 5000;

type Linha = FeedNC200ItensDaPaginaItem;
type Comentario = Extract<Linha, { tipo: "COMENTARIO" }>;

const FILTROS: [FeedNCTipo, string][] = [
    ["TUDO", "Tudo"],
    ["COMENTARIOS", "Comentários"],
    ["EVENTOS", "Histórico"],
];

const DIA = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "2-digit",
    month: "long",
});
const HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

const quandoDa = (linha: Linha) => new Date(linha.tipo === "EVENTO" ? linha.evento.registradoEm : linha.criadoEm);

// O texto do comentário vira o JSON do editor (spec D-1): uma linha, um parágrafo; a linha em branco, um parágrafo
// vazio. A 4.4 troca o campo pelo editor, que já produz o JSON
export function paraConteudo(texto: string): ComentarNCBodyConteudo {
    return {
        type: "doc",
        content: texto
            .trim()
            .split("\n")
            .map((linha) =>
                linha === "" ? { type: "paragraph" } : { type: "paragraph", content: [{ type: "text", text: linha }] },
            ),
    } as ComentarNCBodyConteudo;
}

// O feed da NC (RF-11, Q25) num painel à direita, que empurra a página no computador e ocupa a tela no celular: os
// eventos da NC e dos filhos e os comentários, do mais novo ao mais antigo, com Tudo · Comentários · Histórico. Aberto
// por um filho, vem filtrado por ele, com o filtro à vista (ui-ux §7.3, item 7)
export function PainelAtividade({
    ncId,
    ncEmRascunho,
    item,
    aoFechar,
}: {
    ncId: string;
    ncEmRascunho: boolean;
    item?: { id: string; codigo: string };
    aoFechar: () => void;
}) {
    const [tipo, setTipo] = useState<FeedNCTipo>("TUDO");
    const [filtroDoItem, setFiltroDoItem] = useState(item);
    const eu = useEu();
    const cache = useQueryClient();
    // Filtrado por um item, o feed traz só os eventos dele (os comentários são da NC, spec D-4)
    const params = filtroDoItem ? { tipo: "TUDO" as const, item: filtroDoItem.id } : { tipo };
    const feed = useInfiniteQuery({
        // A chave começa como a do useFeedNC: o recarregar abaixo pega as duas
        queryKey: [`/api/nc/${ncId}/feed`, params, "paginas"],
        queryFn: ({ pageParam }) => feedNC(ncId, { ...params, cursor: pageParam, limit: POR_PAGINA }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (ultima) => (ultima.status === 200 ? (ultima.data.proximoCursor ?? undefined) : undefined),
    });
    const recarregar = () => cache.invalidateQueries({ queryKey: [`/api/nc/${ncId}/feed`] });
    const { recusa, executar } = useAcao(recarregar);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    // Comentar: papel de escrita (spec D-5) e a NC publicada (D-4)
    const papeis = eu?.papeis ?? [];
    const comenta = !ncEmRascunho && papeis.some((p) => p === "EDITOR" || p === "APROVADOR" || p === "GERENTE");
    // Excluir: o autor que comenta, ou o gerente (RN-32)
    const exclui = (c: Comentario) => (c.autor.id === eu?.id && comenta) || papeis.includes("GERENTE");

    // Aberto, o foco vai para o painel (no celular ele cobre a tela); o Esc fecha
    const painel = useRef<HTMLElement>(null);
    useEffect(() => painel.current?.focus(), []);

    const linhas = feed.data?.pages.flatMap((p) => (p.status === 200 ? p.data.itensDaPagina : [])) ?? [];

    return (
        <section
            ref={painel}
            tabIndex={-1}
            onKeyDown={(e) => e.key === "Escape" && aoFechar()}
            aria-labelledby="titulo-atividade"
            className="fixed inset-0 z-50 flex flex-col gap-4 overflow-y-auto bg-background p-5 lg:sticky lg:top-4 lg:inset-auto lg:z-auto lg:max-h-[calc(100dvh-2rem)] lg:rounded-xl lg:border lg:bg-card"
        >
            <header className="flex items-center justify-between gap-3">
                <h2 id="titulo-atividade" className="text-lg font-semibold">
                    Atividade
                </h2>
                <Button type="button" variant="ghost" size="icon" aria-label="Fechar a atividade" onClick={aoFechar}>
                    <X className="size-4" aria-hidden />
                </Button>
            </header>

            <div className="flex flex-wrap items-center gap-2">
                {!filtroDoItem &&
                    FILTROS.map(([valor, rotulo]) => (
                        <Button
                            key={valor}
                            type="button"
                            size="sm"
                            variant={tipo === valor ? "default" : "outline"}
                            aria-pressed={tipo === valor}
                            onClick={() => setTipo(valor)}
                        >
                            {rotulo}
                        </Button>
                    ))}
                {filtroDoItem && (
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        aria-label={`Tirar o filtro de ${filtroDoItem.codigo}`}
                        onClick={() => setFiltroDoItem(undefined)}
                    >
                        {filtroDoItem.codigo}
                        <X className="size-3" aria-hidden />
                    </Button>
                )}
            </div>

            {comenta && !filtroDoItem && <CampoDeComentario ncId={ncId} aoComentar={recarregar} />}
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}

            {feed.isPending ? (
                <p className="text-sm text-muted-foreground">Carregando…</p>
            ) : linhas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nada por aqui ainda.</p>
            ) : (
                <ol className="flex flex-col gap-3">
                    {linhas.map((linha, i) => {
                        const dia = DIA.format(quandoDa(linha));
                        const anterior = linhas[i - 1];
                        const novoDia = !anterior || DIA.format(quandoDa(anterior)) !== dia;
                        return (
                            <li key={linha.id} className="flex flex-col gap-3">
                                {novoDia && <h3 className="pt-2 text-xs font-medium text-muted-foreground">{dia}</h3>}
                                {linha.tipo === "EVENTO" ? (
                                    <Evento linha={linha} />
                                ) : (
                                    <CartaoDoComentario
                                        comentario={linha}
                                        exclui={exclui}
                                        aoExcluir={(c) =>
                                            setConfirmacao({
                                                titulo: "Excluir o comentário?",
                                                texto: "O comentário sai da atividade. A exclusão fica registrada.",
                                                botao: "Excluir",
                                                fazer: async () => {
                                                    await executar(() => excluirComentario(c.id));
                                                },
                                            })
                                        }
                                    />
                                )}
                            </li>
                        );
                    })}
                </ol>
            )}

            {feed.hasNextPage && (
                <Button
                    type="button"
                    variant="outline"
                    disabled={feed.isFetchingNextPage}
                    onClick={() => void feed.fetchNextPage()}
                >
                    {feed.isFetchingNextPage ? "Carregando…" : "Ver mais antigos"}
                </Button>
            )}

            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </section>
    );
}

// Um evento na linha do tempo: quem fez o quê, em qual item, e a hora
function Evento({ linha }: { linha: Extract<Linha, { tipo: "EVENTO" }> }) {
    const { frase, item, caminho } = linhaDoHistorico(linha.evento);
    return (
        <p className="flex gap-3 border-l-2 pl-3 text-sm">
            <span className="min-w-0 flex-1">
                {frase} ·{" "}
                {caminho ? (
                    <Link to={caminho} className="underline underline-offset-2">
                        {item}
                    </Link>
                ) : (
                    item
                )}
            </span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
                {HORA.format(new Date(linha.evento.registradoEm))}
            </span>
        </p>
    );
}

type Mensagem = Pick<Comentario, "id" | "autor" | "conteudo" | "criadoEm" | "editadoEm">;

// O comentário em cartão, com as respostas dentro (um nível só, RN-34). O conteúdo é montado a partir do JSON, nunca
// como HTML (spec, 4.4)
function CartaoDoComentario({
    comentario,
    exclui,
    aoExcluir,
}: {
    comentario: Comentario;
    exclui: (c: Comentario) => boolean;
    aoExcluir: (c: Comentario) => void;
}) {
    return (
        <article className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <Mensagem mensagem={comentario} />
            {exclui(comentario) && comentario.respostas.length === 0 && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => aoExcluir(comentario)}
                >
                    Excluir
                </Button>
            )}
            {comentario.respostas.length > 0 && (
                <ol className="flex flex-col gap-3 border-l-2 pl-3">
                    {comentario.respostas.map((resposta) => (
                        <li key={resposta.id}>
                            <Mensagem mensagem={resposta} />
                        </li>
                    ))}
                </ol>
            )}
        </article>
    );
}

function Mensagem({ mensagem }: { mensagem: Mensagem }) {
    return (
        <div className="flex gap-3">
            <AvatarDaPessoa nome={mensagem.autor.nome} className="size-7" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm">
                    <span className="font-semibold">{mensagem.autor.nome}</span>{" "}
                    <span className="text-muted-foreground tabular-nums">
                        {HORA.format(new Date(mensagem.criadoEm))}
                        {mensagem.editadoEm && " · editado"}
                    </span>
                </p>
                <p className="text-sm break-words whitespace-pre-wrap">
                    {mensagem.conteudo.content.map((p) => p.content?.map((t) => t.text).join("") ?? "").join("\n")}
                </p>
            </div>
        </div>
    );
}

// O campo de comentário em texto simples (4.3); a 4.4 o troca pelo editor
function CampoDeComentario({ ncId, aoComentar }: { ncId: string; aoComentar: () => Promise<unknown> }) {
    const [texto, setTexto] = useState("");
    const { recusa, executar } = useAcao(aoComentar);

    async function enviar(evento: FormEvent) {
        evento.preventDefault();
        if (texto.trim() === "") return;
        await executar(
            () => comentarNC(ncId, { conteudo: paraConteudo(texto) }),
            () => setTexto(""),
        );
    }

    return (
        <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2">
            <label htmlFor="novo-comentario" className="sr-only">
                Comentário
            </label>
            <Textarea
                id="novo-comentario"
                value={texto}
                maxLength={TETO}
                placeholder="Escreva um comentário"
                onChange={(e) => setTexto(e.target.value)}
            />
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
            <Button type="submit" className="self-end" disabled={texto.trim() === ""}>
                Comentar
            </Button>
        </form>
    );
}
