import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, CircleAlert } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
    type AtualizarNCBody,
    atualizarNC,
    type BuscarPorIdNC200,
    cancelarNC,
    decidirNC,
    excluirRascunhoNC,
    publicarNC,
    reabrirNC,
    retirarNC,
    submeterNC,
    useBuscarPorIdNC,
    useListarAtribuicoes,
} from "@/api/gerado";
import { CampoSetor } from "@/components/campo-setor";
import { ChecklistFechamento } from "@/components/checklist-fechamento";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { DialogoMotivo, type PedidoDeMotivo } from "@/components/dialogo-motivo";
import { EstadoBadge } from "@/components/estado-badge";
import { TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC, IndicadoresDaNC } from "@/components/etapa-nc";
import { Campo, CampoOrigem, Grupo, type Origem } from "@/components/formulario";
import { ItensDaNC } from "@/components/itens-da-nc";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { PainelAtribuicoes } from "@/components/painel-atribuicoes";
import { SecaoAnexos } from "@/components/secao-anexos";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type RespostaDaApi, useAcao } from "@/lib/acao";
import { type AcaoDoItem, acoesDisponiveis } from "@/lib/acoes-disponiveis";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";

type NC = BuscarPorIdNC200;

// T-06 Detalhe da NC (ui-ux.md §7.3), na T13 da entrega: a capa (código, título, estado, etapa, indicadores e as
// ações) e os Dados, editáveis por quem colabora enquanto ela está em rascunho ou aberta; o checklist e os itens
// (T17), as atribuições (T16) e os anexos. O feed vem depois
export function DetalheNC() {
    const { id = "" } = useParams();
    const nc = useBuscarPorIdNC(id);
    return (
        <TelaDaConsulta
            consulta={nc}
            linkDoNaoEncontrado={
                <Button variant="outline" asChild>
                    <Link to="/ncs">Ver as NCs</Link>
                </Button>
            }
        >
            {({ data }) => <PaginaDaNC key={data.id} nc={data} />}
        </TelaDaConsulta>
    );
}

// Os campos editáveis, como texto na tela: o vazio vira null (ou some) no envio
type Campos = {
    titulo: string;
    descricao: string;
    detectadoEm: string;
    processoAfetado: string;
    cliente: string;
    requisitoViolado: string;
    riscosRevisados: string;
    mudancasSGQ: string;
};

function camposDa(nc: NC): Campos {
    return {
        titulo: nc.titulo ?? "",
        descricao: nc.descricao ?? "",
        detectadoEm: nc.detectadoEm ?? "",
        processoAfetado: nc.processoAfetado ?? "",
        cliente: nc.cliente ?? "",
        requisitoViolado: nc.requisitoViolado ?? "",
        riscosRevisados: nc.riscosRevisados ?? "",
        mudancasSGQ: nc.mudancasSGQ ?? "",
    };
}

function PaginaDaNC({ nc }: { nc: NC }) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const atribuicoes = useListarAtribuicoes(nc.id, { limit: 100 });
    const [campos, setCampos] = useState(camposDa(nc));
    const [origem, setOrigem] = useState<Origem | null>(nc.origem);
    const [setorId, setSetorId] = useState<number | null>(nc.setorId);
    const [sujo, setSujo] = useState(false);
    const [salvo, setSalvo] = useState(false);
    const [motivo, setMotivo] = useState<PedidoDeMotivo | null>(null);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    // Tudo o que começa por /api/nc: a lista, esta NC e o checklist dela
    const recarregar = () =>
        Promise.all([
            cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/nc") }),
            cache.invalidateQueries({ queryKey: [`/api/registros/${nc.id}/atribuicoes`] }),
        ]);
    const { recusa, executar } = useAcao(recarregar);

    // As funções da pessoa nesta NC: enquanto a lista não chega, nenhuma (a barra aparece sem as ações dela)
    const minhas =
        atribuicoes.data?.status === 200
            ? (atribuicoes.data.data.itensDaPagina.find((p) => p.id === eu?.id)?.funcoes.map((f) => f.funcao) ?? [])
            : [];
    const acoes = acoesDisponiveis({
        tipo: "NAO_CONFORMIDADE",
        estado: nc.estado,
        papeis: eu?.papeis ?? [],
        colaborador: minhas.includes("COLABORADOR"),
        aprovador: minhas.includes("APROVADOR"),
    });
    const edita = acoes.includes("SALVAR");
    const codigo = nc.codigo ?? "Rascunho";

    function mudar(campo: keyof Campos, valor: string) {
        setCampos((atuais) => ({ ...atuais, [campo]: valor }));
        setSujo(true);
        setSalvo(false);
    }

    // Os obrigatórios vazios ficam de fora (o PATCH não os aceita nulos); os opcionais vazios vão como null
    function corpo(): AtualizarNCBody {
        const t = (v: string) => v.trim();
        const obrigatorio = (v: string) => (t(v) ? t(v) : undefined);
        const opcional = (v: string) => (t(v) ? t(v) : null);
        return {
            titulo: obrigatorio(campos.titulo),
            descricao: obrigatorio(campos.descricao),
            processoAfetado: obrigatorio(campos.processoAfetado),
            requisitoViolado: obrigatorio(campos.requisitoViolado),
            detectadoEm: opcional(campos.detectadoEm),
            cliente: opcional(campos.cliente),
            riscosRevisados: opcional(campos.riscosRevisados),
            mudancasSGQ: opcional(campos.mudancasSGQ),
            ...(origem ? { origem } : {}),
            ...(setorId !== null ? { setorId } : {}),
        };
    }

    // O formulário guarda o que foi digitado entre os recarregamentos (a chave da página é só o id): salvo, ele é o
    // que está no banco
    async function salvar() {
        const deu = await executar(() => atualizarNC(nc.id, corpo()));
        if (deu) {
            setSujo(false);
            setSalvo(true);
        }
        return deu;
    }

    // Publicar e enviar levam o que está na tela: com algo por salvar, salva antes
    async function comOQueEstaNaTela(chamada: () => Promise<RespostaDaApi>) {
        if (sujo && edita && !(await salvar())) return false;
        return executar(chamada);
    }

    // O diálogo fecha também na recusa: o erro aparece no topo da página, e não atrás do véu
    const comMotivo = (chamada: (motivo: string) => Promise<RespostaDaApi>) => async (m: string) => {
        await executar(() => chamada(m));
        return true;
    };

    function fazer(acao: AcaoDoItem) {
        switch (acao) {
            case "PUBLICAR":
                return void comOQueEstaNaTela(() => publicarNC(nc.id));
            case "SUBMETER":
                return void comOQueEstaNaTela(() => submeterNC(nc.id));
            case "APROVAR":
                return void executar(() => decidirNC(nc.id, { decisao: "APROVADO" }));
            case "RETIRAR":
                return void executar(() => retirarNC(nc.id));
            case "REPROVAR":
                return setMotivo({
                    titulo: `Reprovar o fechamento da ${codigo}?`,
                    texto: "Ela volta para aberta, para quem preenche corrigir. O seu motivo aparece no topo da NC até o próximo envio.",
                    botao: "Reprovar",
                    fazer: comMotivo((m) => decidirNC(nc.id, { decisao: "REPROVADO", motivo: m })),
                });
            case "CANCELAR":
                return setMotivo({
                    titulo: `Cancelar a ${codigo}?`,
                    texto: "Ela fica no histórico como cancelada e não pode ser reaberta.",
                    botao: "Cancelar a NC",
                    destrutivo: true,
                    fazer: comMotivo((m) => cancelarNC(nc.id, { motivo: m })),
                });
            case "REABRIR":
                return setMotivo({
                    titulo: `Reabrir a ${codigo}?`,
                    texto: "Ela volta para aberta, e o motivo fica no histórico.",
                    botao: "Reabrir a NC",
                    fazer: comMotivo((m) => reabrirNC(nc.id, { motivo: m })),
                });
            case "EXCLUIR_RASCUNHO":
                return setConfirmacao({
                    titulo: "Excluir o rascunho?",
                    texto: "Não dá para desfazer.",
                    botao: "Excluir rascunho",
                    fazer: async () => {
                        await executar(
                            () => excluirRascunhoNC(nc.id),
                            () => void navegar("/ncs", { replace: true }),
                        );
                    },
                });
            default:
                return;
        }
    }

    function enviar(evento: FormEvent) {
        evento.preventDefault();
        void salvar();
    }

    return (
        <article className="mx-auto flex max-w-4xl flex-col gap-6">
            <Link
                to="/ncs"
                className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ChevronLeft className="size-4" aria-hidden />
                NCs
            </Link>

            <Capa nc={nc} codigo={codigo} acoes={acoes} aoFazer={fazer} />

            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}

            {nc.estado === "ABERTO" && nc.ultimoMotivoReprovacao && (
                <div className="flex gap-3 rounded-lg border px-4 py-3 text-sm">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <p>
                        <span className="font-semibold">O fechamento foi reprovado: </span>
                        {nc.ultimoMotivoReprovacao}
                    </p>
                </div>
            )}

            <section aria-labelledby="titulo-dados" className="rounded-xl border bg-card p-5 sm:p-6">
                <h2 id="titulo-dados" className="text-lg font-semibold">
                    Dados
                </h2>
                {edita ? (
                    <form onSubmit={enviar} className="mt-6 flex flex-col gap-8" noValidate>
                        <Grupo titulo="O que aconteceu">
                            <Campo id="titulo" rotulo="Título" ajuda="Pelo menos 5 caracteres.">
                                <Input
                                    id="titulo"
                                    maxLength={200}
                                    value={campos.titulo}
                                    onChange={(e) => mudar("titulo", e.target.value)}
                                />
                            </Campo>
                            <Campo id="descricao" rotulo="Descrição" ajuda="Pelo menos 20 caracteres.">
                                <Textarea
                                    id="descricao"
                                    rows={4}
                                    value={campos.descricao}
                                    onChange={(e) => mudar("descricao", e.target.value)}
                                />
                            </Campo>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Campo id="detectadoEm" rotulo="Detectada em">
                                    <Input
                                        id="detectadoEm"
                                        type="date"
                                        max={hojeEmSaoPaulo()}
                                        value={campos.detectadoEm}
                                        onChange={(e) => mudar("detectadoEm", e.target.value)}
                                    />
                                </Campo>
                                <CampoOrigem
                                    valor={origem}
                                    aoMudar={(valor) => {
                                        setOrigem(valor);
                                        setSujo(true);
                                    }}
                                />
                            </div>
                        </Grupo>
                        <Grupo titulo="Onde">
                            <CampoSetor
                                valor={setorId}
                                aoMudar={(valor) => {
                                    setSetorId(valor);
                                    setSujo(true);
                                }}
                            />
                            <Campo id="processoAfetado" rotulo="Processo afetado">
                                <Input
                                    id="processoAfetado"
                                    maxLength={200}
                                    value={campos.processoAfetado}
                                    onChange={(e) => mudar("processoAfetado", e.target.value)}
                                />
                            </Campo>
                            <Campo id="cliente" rotulo="Cliente (opcional)">
                                <Input
                                    id="cliente"
                                    maxLength={200}
                                    value={campos.cliente}
                                    onChange={(e) => mudar("cliente", e.target.value)}
                                />
                            </Campo>
                        </Grupo>
                        <Grupo titulo="O que foi violado">
                            <Campo id="requisitoViolado" rotulo="Requisito violado">
                                <Input
                                    id="requisitoViolado"
                                    maxLength={200}
                                    value={campos.requisitoViolado}
                                    onChange={(e) => mudar("requisitoViolado", e.target.value)}
                                />
                            </Campo>
                        </Grupo>
                        {nc.estado === "ABERTO" && (
                            <Grupo titulo="Envio para fechamento">
                                <Campo
                                    id="riscosRevisados"
                                    rotulo="Riscos revisados"
                                    ajuda="Preencha quando os itens estiverem resolvidos."
                                >
                                    <Textarea
                                        id="riscosRevisados"
                                        rows={3}
                                        value={campos.riscosRevisados}
                                        onChange={(e) => mudar("riscosRevisados", e.target.value)}
                                    />
                                </Campo>
                                <Campo id="mudancasSGQ" rotulo="Mudanças no SGQ">
                                    <Textarea
                                        id="mudancasSGQ"
                                        rows={3}
                                        value={campos.mudancasSGQ}
                                        onChange={(e) => mudar("mudancasSGQ", e.target.value)}
                                    />
                                </Campo>
                            </Grupo>
                        )}
                        <div className="flex items-center gap-3">
                            <Button type="submit" variant="outline" disabled={!sujo}>
                                Salvar
                            </Button>
                            {salvo && !sujo && (
                                <span role="status" className="text-sm text-muted-foreground">
                                    Salvo.
                                </span>
                            )}
                        </div>
                    </form>
                ) : (
                    <DadosParaLer nc={nc} />
                )}
            </section>

            {nc.estado === "ABERTO" && <ChecklistFechamento ncId={nc.id} />}
            <ItensDaNC nc={nc} />
            <PainelAtribuicoes registroId={nc.id} estado={nc.estado} />
            <SecaoAnexos registroId={nc.id} edita={edita} />

            <DialogoMotivo pedido={motivo} aoFechar={() => setMotivo(null)} />
            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </article>
    );
}

// O nome de cada ação na barra (ui-ux.md §10.2). O que abre diálogo termina em "…"
const NA_BARRA: Partial<Record<AcaoDoItem, string>> = {
    PUBLICAR: "Publicar",
    SUBMETER: "Enviar para fechamento",
    APROVAR: "Aprovar",
    REPROVAR: "Reprovar…",
    REABRIR: "Reabrir…",
};
// O "Mais": o que não é o caminho principal (ui-ux.md §8.2)
const NO_MAIS: Partial<Record<AcaoDoItem, { rotulo: string; dica: string }>> = {
    RETIRAR: { rotulo: "Retirar da aprovação", dica: "Volta para aberta, sem decisão" },
    CANCELAR: { rotulo: "Cancelar a NC…", dica: "Pede o motivo; não se desfaz" },
    EXCLUIR_RASCUNHO: { rotulo: "Excluir rascunho…", dica: "Apaga de vez" },
};

function Capa({
    nc,
    codigo,
    acoes,
    aoFazer,
}: {
    nc: NC;
    codigo: string;
    acoes: AcaoDoItem[];
    aoFazer: (acao: AcaoDoItem) => void;
}) {
    const naBarra = acoes.filter((a) => NA_BARRA[a]);
    const noMais = acoes.filter((a) => NO_MAIS[a]);
    return (
        <header className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:p-6 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-col gap-2">
                <p className="text-sm text-muted-foreground tabular-nums">{codigo}</p>
                <h1 className="text-2xl font-semibold break-words">{nc.titulo?.trim() || "Sem título"}</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <EstadoBadge estado={nc.estado} />
                    <EtapaNC etapa={nc.etapa} />
                </div>
                <IndicadoresDaNC indicadores={nc.indicadores} />
            </div>
            {acoes.some((a) => NA_BARRA[a] || NO_MAIS[a]) && (
                <div className="flex shrink-0 flex-wrap gap-2">
                    {naBarra.map((acao, i) => (
                        <Button key={acao} variant={i === 0 ? "default" : "outline"} onClick={() => aoFazer(acao)}>
                            {NA_BARRA[acao]}
                        </Button>
                    ))}
                    {noMais.length > 0 && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    Mais
                                    <ChevronDown aria-hidden />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                                {noMais.map((acao) => (
                                    <DropdownMenuItem
                                        key={acao}
                                        className="flex flex-col items-start gap-0.5"
                                        onSelect={() => aoFazer(acao)}
                                    >
                                        <span>{NO_MAIS[acao]?.rotulo}</span>
                                        <span className="text-xs text-muted-foreground">{NO_MAIS[acao]?.dica}</span>
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            )}
        </header>
    );
}

function DadosParaLer({ nc }: { nc: NC }) {
    const linhas: [string, string][] = [
        ["Descrição", nc.descricao ?? "—"],
        ["Detectada em", diaNaTela(nc.detectadoEm)],
        ["Origem", nc.origem ? ROTULO.origem[nc.origem] : "—"],
        ["Processo afetado", nc.processoAfetado ?? "—"],
        ["Cliente", nc.cliente ?? "—"],
        ["Requisito violado", nc.requisitoViolado ?? "—"],
        ["Riscos revisados", nc.riscosRevisados ?? "—"],
        ["Mudanças no SGQ", nc.mudancasSGQ ?? "—"],
    ];
    return (
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            {linhas.map(([rotulo, valor]) => (
                <div key={rotulo} className="contents">
                    <dt className="text-sm text-muted-foreground">{rotulo}</dt>
                    <dd className="text-sm break-words whitespace-pre-line">{valor}</dd>
                </div>
            ))}
        </dl>
    );
}
