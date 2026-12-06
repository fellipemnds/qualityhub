import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
    comentarNC,
    editarComentario,
    excluirComentario,
    type FeedNC200ItensDaPaginaItem,
    type FeedNCTipo,
    feedNC,
    listarRespostas,
    marcarMencoesVistas,
} from "@/api/gerado";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { ConteudoDoComentario } from "@/components/conteudo-do-comentario";
import { EditorDeComentario } from "@/components/editor-de-comentario";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { paraOEditor } from "@/lib/conteudo";
import { linhaDoHistorico } from "@/lib/historico";
import { nomeDeChamada } from "@/lib/pessoa";
import { useEu } from "@/lib/sessao";

const POR_PAGINA = 30;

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
        // A chave começa pela URL do feed: o recarregar abaixo invalida por esse começo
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
    const exclui = (c: Mensagem) => (c.autor.id === eu?.id && comenta) || papeis.includes("GERENTE");
    // Editar: só o autor que ainda comenta (RN-31), em qualquer estado da NC (RN-37)
    const edita = (c: Mensagem) => c.autor.id === eu?.id && comenta;

    // Aberto, o foco vai para o painel (no celular ele cobre a tela); o Esc fecha
    const painel = useRef<HTMLElement>(null);
    useEffect(() => painel.current?.focus(), []);

    // Abrir a atividade é ver as menções desta NC: a gaveta Mencionado das Pendências esvazia (4.5)
    // Filtrado por um item, o painel não mostra comentário: as menções ficam por ver
    useEffect(() => {
        if (filtroDoItem) return;
        void marcarMencoesVistas(ncId).then(() =>
            cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/pendencias") }),
        );
    }, [ncId, cache, filtroDoItem]);

    const linhas = feed.data?.pages.flatMap((p) => (p.status === 200 ? p.data.itensDaPagina : [])) ?? [];

    return (
        <section
            ref={painel}
            tabIndex={-1}
            // O Esc que fechou o menu do @ (o editor marca preventDefault) não fecha o painel
            onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && aoFechar()}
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
                                        ncId={ncId}
                                        responde={comenta}
                                        aoResponder={recarregar}
                                        exclui={exclui}
                                        edita={edita}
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

type Mensagem = Pick<Comentario, "id" | "autor" | "conteudo" | "mencoes" | "criadoEm" | "editadoEm">;

// O comentário em cartão, com as respostas dentro (um nível só, RN-34: o Responder fica só no raiz, e a resposta de uma
// resposta seria gravada nele de todo jeito). O feed traz as primeiras respostas (L4); o resto, o "Ver mais" pede. O
// conteúdo é montado a partir do JSON, nunca como HTML (spec, 4.4)
function CartaoDoComentario({
    comentario,
    ncId,
    responde,
    aoResponder,
    exclui,
    edita,
    aoExcluir,
}: {
    comentario: Comentario;
    ncId: string;
    responde: boolean;
    aoResponder: () => Promise<unknown>;
    exclui: (c: Mensagem) => boolean;
    edita: (c: Mensagem) => boolean;
    aoExcluir: (c: Mensagem) => void;
}) {
    const [respondendo, setRespondendo] = useState(false);
    const [maisRespostas, setMaisRespostas] = useState<Mensagem[]>([]);
    const [carregando, setCarregando] = useState(false);
    const { recusa, executar } = useAcao(aoResponder);
    const respostas = [...comentario.respostas, ...maisRespostas];
    const faltam = comentario.totalDeRespostas - respostas.length;
    // Editada ou excluída uma resposta, o feed recarrega as do começo; as pedidas pelo "Ver mais" voltam para ele
    const aoMudar = () => {
        setMaisRespostas([]);
        return aoResponder();
    };

    // Depois da última resposta à vista: as do feed e as já pedidas. Uma resposta nova entra no fim, e o cursor a pega
    async function verMais() {
        setCarregando(true);
        const r = await listarRespostas(comentario.id, { cursor: respostas.at(-1)?.id, limit: 100 }).catch(() => null);
        if (r?.status === 200) setMaisRespostas((antes) => [...antes, ...r.data.itensDaPagina]);
        setCarregando(false);
    }

    return (
        <article className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <MensagemComAcoes
                mensagem={comentario}
                ncId={ncId}
                edita={edita(comentario)}
                // Com resposta, o raiz não sai (RN-33)
                exclui={exclui(comentario) && comentario.totalDeRespostas === 0}
                aoExcluir={() => aoExcluir(comentario)}
                aoMudar={aoMudar}
            >
                {responde && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-expanded={respondendo}
                        onClick={() => setRespondendo((r) => !r)}
                    >
                        Responder
                    </Button>
                )}
            </MensagemComAcoes>
            {respostas.length > 0 && (
                <ol className="flex flex-col gap-3 border-l-2 pl-3">
                    {respostas.map((resposta) => (
                        <li key={resposta.id}>
                            <MensagemComAcoes
                                mensagem={resposta}
                                ncId={ncId}
                                edita={edita(resposta)}
                                exclui={exclui(resposta)}
                                aoExcluir={() => {
                                    setMaisRespostas([]);
                                    aoExcluir(resposta);
                                }}
                                aoMudar={aoMudar}
                            />
                        </li>
                    ))}
                </ol>
            )}
            {faltam > 0 && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    disabled={carregando}
                    onClick={() => void verMais()}
                >
                    {carregando ? "Carregando…" : `Ver mais ${faltam} ${faltam === 1 ? "resposta" : "respostas"}`}
                </Button>
            )}
            {respondendo && (
                <div className="flex flex-col gap-2 border-l-2 pl-3">
                    <EditorDeComentario
                        ncId={ncId}
                        rotulo={`Resposta a ${nomeDeChamada(comentario.autor)}`}
                        textoDoBotao="Responder"
                        dica="Escreva uma resposta"
                        focar
                        aoEnviar={(conteudo) =>
                            executar(
                                () => comentarNC(ncId, { conteudo, respostaAId: comentario.id }),
                                () => {
                                    setRespondendo(false);
                                    // Com o fio aberto até o fim, a resposta nova (a última) já aparece
                                    if (maisRespostas.length > 0 && faltam === 0) void verMais();
                                },
                            )
                        }
                    />
                    {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
                </div>
            )}
        </article>
    );
}

// A mensagem com o Editar e o Excluir de quem pode (e o Responder, no raiz). Editando, o editor toma o lugar do texto,
// com as menções de volta com o nome (paraOEditor)
function MensagemComAcoes({
    mensagem,
    ncId,
    edita,
    exclui,
    aoExcluir,
    aoMudar,
    children,
}: {
    mensagem: Mensagem;
    ncId: string;
    edita: boolean;
    exclui: boolean;
    aoExcluir: () => void;
    aoMudar: () => Promise<unknown>;
    children?: ReactNode;
}) {
    const [editando, setEditando] = useState(false);
    const { recusa, executar } = useAcao(aoMudar);
    if (editando) {
        return (
            <div className="flex flex-col gap-2">
                <EditorDeComentario
                    ncId={ncId}
                    rotulo="Editar o comentário"
                    textoDoBotao="Salvar"
                    focar
                    conteudoInicial={paraOEditor(mensagem.conteudo, mensagem.mencoes)}
                    aoEnviar={(conteudo) =>
                        executar(
                            () => editarComentario(mensagem.id, { conteudo }),
                            () => setEditando(false),
                        )
                    }
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => setEditando(false)}
                >
                    Cancelar
                </Button>
                {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
            </div>
        );
    }
    return (
        <div className="flex flex-col gap-1">
            <Mensagem mensagem={mensagem} />
            {(children || edita || exclui) && (
                <div className="flex flex-wrap gap-1 pl-8">
                    {children}
                    {edita && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(true)}>
                            Editar
                        </Button>
                    )}
                    {exclui && (
                        <Button type="button" variant="ghost" size="sm" onClick={aoExcluir}>
                            Excluir
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

function Mensagem({ mensagem }: { mensagem: Mensagem }) {
    return (
        <div className="flex gap-3">
            <AvatarDaPessoa pessoa={mensagem.autor} className="size-7" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm">
                    <span className="font-semibold">{nomeDeChamada(mensagem.autor)}</span>{" "}
                    <span className="text-muted-foreground tabular-nums">
                        {HORA.format(new Date(mensagem.criadoEm))}
                        {mensagem.editadoEm && " · editado"}
                    </span>
                </p>
                <ConteudoDoComentario conteudo={mensagem.conteudo} mencoes={mensagem.mencoes} />
            </div>
        </div>
    );
}

// O editor e a recusa do backend, se houver (o 400 de um link fora da regra, o 409 da NC em rascunho)
function CampoDeComentario({ ncId, aoComentar }: { ncId: string; aoComentar: () => Promise<unknown> }) {
    const { recusa, executar } = useAcao(aoComentar);
    return (
        <div className="flex flex-col gap-2">
            <EditorDeComentario
                ncId={ncId}
                rotulo="Comentário"
                aoEnviar={(conteudo) => executar(() => comentarNC(ncId, { conteudo }))}
            />
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
        </div>
    );
}
