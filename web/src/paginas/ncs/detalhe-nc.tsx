import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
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
    useChecklistFechamentoNC,
    useListarAnexos,
    useListarAtribuicoes,
} from "@/api/gerado";
import { CampoSetor } from "@/components/campo-setor";
import { AcoesNoCelular, CapaDoItem } from "@/components/capa-do-item";
import { ChecklistFechamento } from "@/components/checklist-fechamento";
import { ColunasDoItem, FaixaDaLateral } from "@/components/colunas-do-item";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { DialogoMotivo, type PedidoDeMotivo } from "@/components/dialogo-motivo";
import { EsqueletoDeDetalhe, TelaDaConsulta } from "@/components/estado-da-tela";
import { EtapaNC, IndicadoresDaNC } from "@/components/etapa-nc";
import { Campo, CampoOrigem, Grupo, type Origem } from "@/components/formulario";
import { ItensDaNC } from "@/components/itens-da-nc";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { PainelAtividade } from "@/components/painel-atividade";
import { PainelAtribuicoes } from "@/components/painel-atribuicoes";
import { SecaoAnexos } from "@/components/secao-anexos";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type RespostaDaApi, useAcao } from "@/lib/acao";
import { type AcaoDoItem, acoesDisponiveis } from "@/lib/acoes-disponiveis";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { useTelaLarga } from "@/lib/tela";

type NC = BuscarPorIdNC200;

const FORMULARIO = "dados-da-nc";

// T-06 Detalhe da NC (ui-ux.md §7.3), na T13 da entrega: a capa (código, título, estado, etapa, indicadores e as
// ações) e os Dados, editáveis por quem colabora enquanto ela está em rascunho ou aberta; o checklist e os itens
// (T17), as atribuições (T16) e os anexos. O feed vem depois
export function DetalheNC() {
    const { id = "" } = useParams();
    const nc = useBuscarPorIdNC(id);
    return (
        <TelaDaConsulta
            consulta={nc}
            esqueleto={<EsqueletoDeDetalhe />}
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
    const envolvidos = atribuicoes.data?.status === 200 ? atribuicoes.data.data.itensDaPagina : [];
    // Abaixo de 1024 px, as Atribuições e os Anexos recolhidos logo depois da capa, como na A3, e não no fim (C-10, 10.3).
    // A mesma consulta da SecaoAnexos: o resumo não pede de novo
    const telaLarga = useTelaLarga();
    const anexos = useListarAnexos(nc.id, { limit: 100 });
    const minhas = envolvidos.find((p) => p.id === eu?.id)?.funcoes.map((f) => f.funcao) ?? [];
    const acoes = acoesDisponiveis({
        tipo: "NAO_CONFORMIDADE",
        estado: nc.estado,
        papeis: eu?.papeis ?? [],
        colaborador: minhas.includes("COLABORADOR"),
        aprovador: minhas.includes("APROVADOR"),
    });
    const edita = acoes.includes("SALVAR");
    const checklist = useChecklistFechamentoNC(nc.id, { query: { enabled: nc.estado === "ABERTO" } });
    const faltaParaEnviar =
        checklist.data?.status === 200 ? checklist.data.data.filter((i) => !i.atendido).map((i) => i.mensagem) : [];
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

    const barra = {
        acoes,
        aoFazer: fazer,
        nomes: { SUBMETER: "Enviar para fechamento", CANCELAR: "Cancelar a NC…" },
        salvar: edita ? { form: FORMULARIO, sujo, salvo } : undefined,
        // O que o checklist diz que falta (o mesmo do cartão); com algo por salvar, o botão fica livre: o clique salva antes
        bloqueio:
            acoes.includes("SUBMETER") && !sujo
                ? { acao: "SUBMETER" as const, titulo: "Para enviar para fechamento, falta:", falta: faltaParaEnviar }
                : undefined,
    };

    return (
        <article className="flex flex-col gap-6">
            <CapaDoItem
                {...barra}
                titulo={`${codigo} · ${nc.titulo?.trim() || "Sem título"}`}
                estado={nc.estado}
                aoLadoDoEstado={
                    <>
                        <EtapaNC etapa={nc.etapa} />
                        <IndicadoresDaNC indicadores={nc.indicadores} />
                    </>
                }
                envolvidos={envolvidos}
            />

            <ColunasDoItem
                atividade={{
                    rotulo: "Atividade",
                    painel: (aoFechar) => (
                        <PainelAtividade ncId={nc.id} ncEmRascunho={nc.estado === "RASCUNHO"} aoFechar={aoFechar} />
                    ),
                }}
                faixa={!telaLarga}
                lateral={
                    telaLarga ? (
                        <>
                            {nc.estado === "ABERTO" && <ChecklistFechamento ncId={nc.id} />}
                            <PainelAtribuicoes registroId={nc.id} estado={nc.estado} />
                            <SecaoAnexos registroId={nc.id} edita={edita} />
                        </>
                    ) : (
                        <FaixaDaLateral
                            envolvidos={envolvidos}
                            anexos={anexos.data?.status === 200 ? anexos.data.data.itensDaPagina.length : undefined}
                            atribuicoes={<PainelAtribuicoes registroId={nc.id} estado={nc.estado} />}
                            painelDeAnexos={<SecaoAnexos registroId={nc.id} edita={edita} />}
                        />
                    )
                }
            >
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
                        <form id={FORMULARIO} onSubmit={enviar} className="mt-6 flex flex-col gap-8" noValidate>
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
                        </form>
                    ) : (
                        <DadosParaLer nc={nc} />
                    )}
                </section>

                {/* No celular, acima dos itens, como antes; no computador, na lateral */}
                {nc.estado === "ABERTO" && <ChecklistFechamento ncId={nc.id} className="lg:hidden" />}
                <ItensDaNC nc={nc} />
                {nc.estado !== "RASCUNHO" && (
                    <section aria-labelledby="titulo-envio" className="rounded-xl border bg-card p-5 sm:p-6">
                        <h2 id="titulo-envio" className="text-lg font-semibold">
                            Envio para fechamento
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Preenchidos antes de enviar para fechamento, quando os itens estiverem resolvidos.
                        </p>
                        {edita && nc.estado === "ABERTO" ? (
                            // Fora do <form> dos Dados, mas no mesmo estado: o Salvar da capa leva os dois
                            <div className="mt-6 flex flex-col gap-5">
                                <Campo id="riscosRevisados" rotulo="Riscos revisados">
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
                            </div>
                        ) : (
                            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                                {(
                                    [
                                        ["Riscos revisados", nc.riscosRevisados],
                                        ["Mudanças no SGQ", nc.mudancasSGQ],
                                    ] as const
                                ).map(([rotulo, valor]) => (
                                    <div key={rotulo} className="contents">
                                        <dt className="text-sm text-muted-foreground">{rotulo}</dt>
                                        <dd className="text-sm break-words whitespace-pre-line">
                                            <TextoComLinks texto={valor ?? "—"} />
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </section>
                )}
            </ColunasDoItem>
            <AcoesNoCelular {...barra} />

            <DialogoMotivo pedido={motivo} aoFechar={() => setMotivo(null)} />
            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </article>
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
    ];
    return (
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            {linhas.map(([rotulo, valor]) => (
                <div key={rotulo} className="contents">
                    <dt className="text-sm text-muted-foreground">{rotulo}</dt>
                    <dd className="text-sm break-words whitespace-pre-line">
                        <TextoComLinks texto={valor} />
                    </dd>
                </div>
            ))}
        </dl>
    );
}
