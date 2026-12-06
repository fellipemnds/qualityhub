import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Clock, TriangleAlert } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { useNavigate } from "react-router";
import { useBuscarPorIdNC, useListarAnexos, useListarAtribuicoes, useOQueFalta } from "@/api/gerado";
import { AcoesNoCelular, CapaDoItem } from "@/components/capa-do-item";
import { type Atividade, ColunasDoItem, FaixaDaLateral } from "@/components/colunas-do-item";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { DialogoEfeito, type PedidoDeEfeito } from "@/components/dialogo-efeito";
import { DialogoMotivo, type PedidoDeMotivo } from "@/components/dialogo-motivo";
import { Campo } from "@/components/formulario";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { PainelAtividade } from "@/components/painel-atividade";
import { PainelAtribuicoes } from "@/components/painel-atribuicoes";
import { AreaDeArrastar, SecaoAnexos, useEnviosDeAnexos } from "@/components/secao-anexos";
import { SobreANC } from "@/components/sobre-a-nc";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { type RespostaDaApi, useAcao } from "@/lib/acao";
import { type AcaoDoItem, acoesDisponiveis } from "@/lib/acoes-disponiveis";
import { daquiADiasEmSaoPaulo, diaNaTela, hojeEmSaoPaulo, ontemEmSaoPaulo } from "@/lib/datas";
import { itensDoQueFalta } from "@/lib/o-que-falta";
import { textoDoPrazo } from "@/lib/pendencias";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { useTelaLarga } from "@/lib/tela";
import { cn } from "@/lib/utils";
import { type CampoDoItem, type ConfigDoItem, efeitoDaConclusao, type Valores } from "./config";

// O próximo passo de quem preenche e como a lista do "o que falta" o chama (B6)
const PARA: Partial<Record<AcaoDoItem, string>> = {
    PUBLICAR: "publicar",
    SUBMETER: "enviar para aprovação",
    FINALIZAR_EXECUCAO: "finalizar a execução",
    CONCLUIR: "concluir",
};

// O que a página usa de todo item filho, além dos campos do tipo
type ItemBase = {
    id: string;
    estado: keyof typeof ROTULO.estado;
    codigo: string | null;
    naoConformidadeId: string;
    ultimoMotivoReprovacao: string | null;
    // Só a Ação Corretiva
    planoAprovado?: boolean;
    // A Ação Corretiva e a Verificação
    prazo?: string | null;
};

const FORMULARIO = "dados-do-item";

// T-07 Detalhe do item filho (fluxo-app.md): a mesma página para os tipos, pela tabela do config.ts. O caminho de
// volta para a NC, a capa com a barra de ações, o formulário (ou a leitura), as atribuições e os anexos. `extra` é o
// que só um tipo tem (as ações da investigação, o "Sobre a ação" da verificação), e `aoLadoDoEstado`, o selo do tipo
// (o "Plano aprovado"). `formulario` troca os campos da tabela por um formulário próprio (a A3), que guarda o estado
// dele e entrega à página o corpo pronto a cada mudança. shortcut: sem o atalho "Atividade deste item", que espera o
// feed
export function PaginaDoItem<Item extends ItemBase, Corpo>({
    item,
    config,
    extra,
    aoLadoDoEstado,
    formulario,
    noGrupo,
    sobre,
}: {
    item: Item;
    config: ConfigDoItem<Item, Corpo>;
    extra?: ReactNode;
    // O que só o tipo tem dentro de um bloco, depois de um campo (a investigação no Plano; a área de arrastar na Execução)
    noGrupo?: Partial<Record<string, { depoisDe: string; conteudo: ReactNode }>>;
    aoLadoDoEstado?: ReactNode;
    // O cartão de contexto no topo, no lugar do "Sobre a NC" (o "Sobre a ação" da verificação, 510:66857)
    sobre?: ReactNode;
    formulario?: {
        render: (p: { edita: boolean; aoMudar: (corpo: Corpo) => void; idDoFormulario: string }) => ReactNode;
    };
}) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const nc = useBuscarPorIdNC(item.naoConformidadeId);
    const atribuicoes = useListarAtribuicoes(item.id, { limit: 100 });
    const fila = useEnviosDeAnexos(item.id);
    const [valores, setValores] = useState(config.valores(item));
    const [sujo, setSujo] = useState(false);
    const [corpoDoFormulario, setCorpoDoFormulario] = useState<Corpo | null>(null);
    const [salvo, setSalvo] = useState(false);
    const [motivo, setMotivo] = useState<PedidoDeMotivo | null>(null);
    const [efeito, setEfeito] = useState<PedidoDeEfeito | null>(null);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    // Uma transição do item muda a NC (a etapa, os itens, o checklist), as atribuições e as pendências: recarrega tudo
    const { recusa, executar } = useAcao(() => cache.invalidateQueries());

    const envolvidos = atribuicoes.data?.status === 200 ? atribuicoes.data.data.itensDaPagina : [];
    const minhas = envolvidos.find((p) => p.id === eu?.id)?.funcoes.map((f) => f.funcao) ?? [];
    const acoes = acoesDisponiveis({
        tipo: config.tipo,
        estado: item.estado,
        papeis: eu?.papeis ?? [],
        colaborador: minhas.includes("COLABORADOR"),
        aprovador: minhas.includes("APROVADOR"),
        planoAprovado: item.planoAprovado,
    }).filter((a) => temChamada(config, a));
    const edita = acoes.includes("SALVAR");
    // A lista do que falta só para quem pode dar o próximo passo: para quem só lê, ela não diz nada que ele possa fazer
    const proxima = acoes.find((a) => PARA[a]);
    const oQueFalta = useOQueFalta(item.id, { query: { enabled: proxima !== undefined } });
    const rotulos = Object.fromEntries(config.campos.map((c) => [c.id, c.rotulo]));
    const falta =
        proxima && oQueFalta.data?.status === 200 && oQueFalta.data.data.acao === proxima
            ? itensDoQueFalta(oQueFalta.data.data, rotulos)
            : [];
    const editaveis = config.editaveis?.(item) ?? config.campos.map((c) => c.id);
    const codigo = item.codigo ?? "Rascunho";
    const ncNaTela = nc.data?.status === 200 ? nc.data.data : null;

    function mudar(campo: string, valor: string) {
        setValores((atuais) => ({ ...atuais, [campo]: valor }));
        setSujo(true);
        setSalvo(false);
    }

    async function salvar() {
        const deu = await executar(() => config.atualizar(item.id, corpoDoFormulario ?? config.corpo(valores, item)));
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

    // A barra só mostra o que tem chamada (temChamada), então cada caso confere a sua só para o TypeScript
    function fazer(acao: AcaoDoItem) {
        const { publicar, submeter, decidir, retirar, cancelar, excluirRascunho, finalizarExecucao, concluir } = config;
        switch (acao) {
            case "PUBLICAR":
                return publicar && void comOQueEstaNaTela(() => publicar(item.id));
            case "SUBMETER":
                return submeter && void comOQueEstaNaTela(() => submeter(item.id));
            case "APROVAR":
                return decidir && void executar(() => decidir(item.id, { decisao: "APROVADO" }));
            case "RETIRAR":
                return retirar && void executar(() => retirar(item.id));
            case "REPROVAR":
                return (
                    decidir &&
                    setMotivo({
                        titulo: `Reprovar ${config.nome}?`,
                        texto: "Volta para aberto, para quem preenche corrigir. O seu motivo aparece no topo até o próximo envio.",
                        botao: "Reprovar",
                        fazer: comMotivo((m) => decidir(item.id, { decisao: "REPROVADO", motivo: m })),
                    })
                );
            case "FINALIZAR_EXECUCAO":
                return (
                    finalizarExecucao &&
                    setEfeito({
                        titulo: "Finalizar a execução?",
                        texto: "A ação fecha, e a verificação da eficácia nasce aberta, para quem aprovou o plano, com o prazo nos dias abaixo.",
                        botao: "Finalizar execução",
                        pedeDias: true,
                        fazer: (dias = 0) =>
                            comOQueEstaNaTela(() => finalizarExecucao(item.id, { diasParaVerificar: dias })),
                    })
                );
            case "CONCLUIR": {
                if (!concluir) return;
                // A Verificação explica o efeito do resultado; a Classificação só fecha (Q22)
                const { titulo, texto, destrutivo } =
                    config.tipo === "VERIFICACAO"
                        ? efeitoDaConclusao(valores.resultado ?? "", ncNaTela?.codigo ?? "NC")
                        : {
                              titulo: `Concluir ${config.nome}?`,
                              texto: "Fecha sem passar por aprovação e conta para o fechamento da NC. Depois, não se edita mais.",
                              destrutivo: false,
                          };
                return setEfeito({
                    titulo,
                    texto,
                    destrutivo,
                    botao: "Concluir",
                    fazer: () => comOQueEstaNaTela(() => concluir(item.id)),
                });
            }
            case "CANCELAR":
                return (
                    cancelar &&
                    setMotivo({
                        titulo: `Cancelar ${config.nome}?`,
                        texto: "Fica no histórico como cancelado e não pode ser reaberto.",
                        botao: "Cancelar",
                        destrutivo: true,
                        fazer: comMotivo((m) => cancelar(item.id, { motivo: m })),
                    })
                );
            case "EXCLUIR_RASCUNHO":
                return (
                    excluirRascunho &&
                    setConfirmacao({
                        titulo: "Excluir o rascunho?",
                        texto: "Não dá para desfazer.",
                        botao: "Excluir rascunho",
                        fazer: async () => {
                            await executar(
                                () => excluirRascunho(item.id),
                                () => void navegar(`/ncs/${item.naoConformidadeId}`, { replace: true }),
                            );
                        },
                    })
                );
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
        nomes: NOMES_NA_BARRA[config.tipo] ?? {},
        salvar: edita ? { form: FORMULARIO, sujo, salvo } : undefined,
        // Com algo por salvar, o botão fica livre: o clique salva antes, e o que falta é conferido pelo que foi salvo
        bloqueio: proxima && !sujo ? { acao: proxima, titulo: `Para ${PARA[proxima]}, falta:`, falta } : undefined,
    };

    return (
        <article className="flex flex-col gap-6">
            <CapaDoItem
                {...barra}
                caminho={{
                    para: `/ncs/${item.naoConformidadeId}`,
                    rotulo: ncNaTela ? `${ncNaTela.codigo ?? "NC"} · ${ncNaTela.titulo ?? ""}` : "A NC",
                    atual: codigo,
                }}
                titulo={ROTULO.tipo[config.tipo]}
                estado={item.estado}
                aoLadoDoEstado={
                    <>
                        {aoLadoDoEstado}
                        <Prazo prazo={item.prazo} estado={item.estado} />
                    </>
                }
                envolvidos={envolvidos}
            />

            <Leiaute
                largura={formulario ? "faixa" : "colunas"}
                registroId={item.id}
                envolvidos={envolvidos}
                atribuicoes={
                    <PainelAtribuicoes
                        registroId={item.id}
                        estado={item.estado}
                        comAprovador={config.decidir !== undefined}
                    />
                }
                anexos={<SecaoAnexos registroId={item.id} edita={edita} fila={fila} />}
                atividade={{
                    rotulo: "Atividade deste item",
                    painel: (aoFechar) => (
                        <PainelAtividade
                            ncId={item.naoConformidadeId}
                            ncEmRascunho={ncNaTela?.estado === "RASCUNHO"}
                            item={{ id: item.id, codigo }}
                            aoFechar={aoFechar}
                        />
                    ),
                }}
            >
                {sobre ?? (ncNaTela && <SobreANC nc={ncNaTela} />)}
                {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} rotulos={rotulos} />}

                {item.estado === "ABERTO" && item.ultimoMotivoReprovacao && (
                    <div className="flex gap-3 rounded-lg border px-4 py-3 text-sm">
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <p>
                            <span className="font-semibold">Reprovado: </span>
                            {item.ultimoMotivoReprovacao}
                        </p>
                    </div>
                )}

                {formulario ? (
                    // Os campos do formulário próprio são controlados (o corpo vem do estado): o <form> fica vazio, só
                    // para o Salvar da capa, e as etapas, com os botões delas, não moram num formulário
                    <>
                        <form id={FORMULARIO} onSubmit={enviar} noValidate hidden />
                        {formulario.render({
                            edita,
                            idDoFormulario: FORMULARIO,
                            aoMudar: (corpo) => {
                                setCorpoDoFormulario(corpo);
                                setSujo(true);
                                setSalvo(false);
                            },
                        })}
                    </>
                ) : (
                    <CartoesDosCampos
                        config={config}
                        item={item}
                        noGrupo={{
                            ...noGrupo,
                            ...(config.arrastar &&
                                edita && {
                                    [config.arrastar.grupo]: {
                                        depoisDe: config.arrastar.depoisDe,
                                        conteudo: <AreaDeArrastar fila={fila} titulo={config.arrastar.titulo} />,
                                    },
                                }),
                        }}
                        edita={edita}
                        editaveis={editaveis}
                        valores={valores}
                        aoMudar={mudar}
                        aoEnviar={enviar}
                    />
                )}

                {extra}
            </Leiaute>
            <AcoesNoCelular {...barra} />

            <DialogoMotivo pedido={motivo} aoFechar={() => setMotivo(null)} />
            <DialogoEfeito pedido={efeito} aoFechar={() => setEfeito(null)} />
            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </article>
    );
}

// Os campos do tipo em cartões, um por bloco ("Ação imediata", "Execução"; 510:66145), com a ajuda do bloco; sem bloco,
// um cartão "Dados". Para quem edita, um formulário só em volta dos cartões (o Salvar da capa o envia pelo id)
function CartoesDosCampos<I, C>({
    config,
    item,
    noGrupo,
    edita,
    editaveis,
    valores,
    aoMudar,
    aoEnviar,
}: {
    config: ConfigDoItem<I, C>;
    item: I;
    noGrupo?: Partial<Record<string, { depoisDe: string; conteudo: ReactNode }>>;
    edita: boolean;
    editaveis: string[];
    valores: Valores;
    aoMudar: (campo: string, valor: string) => void;
    aoEnviar: (evento: FormEvent) => void;
}) {
    const avisos = config.avisoDoGrupo?.(item) ?? {};
    const cartoes = grupos(config.campos).map(([grupo, campos], i) => {
        const titulo = `titulo-bloco-${i}`;
        const ajuda = grupo && config.ajudaDosGrupos?.[grupo];
        const aviso = grupo && avisos[grupo];
        const duas = grupo !== undefined && config.duasColunas?.includes(grupo);
        const travado = edita && config.travadoDiz && campos.every((c) => !editaveis.includes(c.id));
        const junto = grupo ? noGrupo?.[grupo] : undefined;
        // O conteúdo do tipo entra depois do campo que ele diz, na mesma grade
        const comOJunto = (lista: ReactNode[]) => {
            const depois = campos.findIndex((c) => c.id === junto?.depoisDe);
            if (!junto || depois < 0) return lista;
            return [
                ...lista.slice(0, depois + 1),
                <div key="junto" className="min-w-0">
                    {junto.conteudo}
                </div>,
                ...lista.slice(depois + 1),
            ];
        };
        const largo = (campo: CampoDoItem) => (duas && campo.largo ? "sm:col-span-2" : undefined);
        return (
            <section key={grupo ?? "dados"} aria-labelledby={titulo} className="rounded-xl border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h2 id={titulo} className="text-lg font-semibold">
                        {grupo ?? "Dados"}
                    </h2>
                    {travado && !aviso && <span className="text-sm text-muted-foreground">{config.travadoDiz}</span>}
                </div>
                {ajuda && <p className="mt-1 text-sm text-muted-foreground">{ajuda}</p>}
                {aviso ? (
                    <p className="mt-2 text-sm text-muted-foreground">{aviso}</p>
                ) : edita || duas ? (
                    <div className={cn("mt-6 grid gap-5", duas && "sm:grid-cols-2 sm:gap-x-6")}>
                        {comOJunto(
                            campos.map((campo) =>
                                edita && editaveis.includes(campo.id) ? (
                                    <div key={campo.id} className={cn("min-w-0", largo(campo))}>
                                        <CampoEditavel
                                            campo={campo}
                                            valor={valores[campo.id] ?? ""}
                                            aoMudar={(v) => aoMudar(campo.id, v)}
                                        />
                                    </div>
                                ) : (
                                    <div key={campo.id} className={cn("flex min-w-0 flex-col gap-1", largo(campo))}>
                                        <p className="text-sm text-muted-foreground">{campo.rotulo}</p>
                                        <p className="text-sm break-words whitespace-pre-line">
                                            <TextoComLinks texto={naLeitura(campo, valores[campo.id] ?? "")} />
                                        </p>
                                    </div>
                                ),
                            ),
                        )}
                    </div>
                ) : (
                    <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                        {campos.map((campo) => (
                            <div key={campo.id} className="contents">
                                <dt className="text-sm text-muted-foreground">{campo.rotulo}</dt>
                                <dd className="text-sm break-words whitespace-pre-line">
                                    <TextoComLinks texto={naLeitura(campo, valores[campo.id] ?? "")} />
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </section>
        );
    });
    return edita ? (
        <form id={FORMULARIO} onSubmit={aoEnviar} className="flex flex-col gap-6" noValidate>
            {cartoes}
        </form>
    ) : (
        cartoes
    );
}

// O prazo do item enquanto ele corre (a Ação Corretiva e a Verificação), em palavras; vencido em vermelho, com o ⚠
// (a exceção da regra 1 do DESIGN.md). A mesma régua do backend: vence quando o dia dele já passou
function Prazo({ prazo, estado }: { prazo?: string | null; estado: ItemBase["estado"] }) {
    if (!prazo || estado === "FECHADO" || estado === "CANCELADO") return null;
    const hoje = hojeEmSaoPaulo();
    const vencido = prazo.slice(0, 10) < hoje;
    const Icone = vencido ? TriangleAlert : Clock;
    return (
        <span
            className={`inline-flex items-center gap-1 text-sm ${vencido ? "font-medium text-estado-vencida" : "text-muted-foreground"}`}
        >
            <Icone className="size-4 shrink-0" aria-hidden />
            {textoDoPrazo(prazo, hoje)}
        </span>
    );
}

// O nome de uma ação no tipo, quando o da capa não serve (o "Concluir verificação…" é o padrão)
const NOMES_NA_BARRA: Partial<Record<string, Partial<Record<AcaoDoItem, string>>>> = {
    ACAO_CORRETIVA: { SUBMETER: "Enviar o plano para aprovação" },
    CLASSIFICACAO: { CONCLUIR: "Concluir classificação…" },
};

// Que ação da barra o tipo tem: a que não tem chamada na tabela não aparece
function temChamada<I, C>(config: ConfigDoItem<I, C>, acao: AcaoDoItem): boolean {
    const chamada: Partial<Record<AcaoDoItem, unknown>> = {
        SALVAR: config.atualizar,
        PUBLICAR: config.publicar,
        EXCLUIR_RASCUNHO: config.excluirRascunho,
        SUBMETER: config.submeter,
        FINALIZAR_EXECUCAO: config.finalizarExecucao,
        CONCLUIR: config.concluir,
        RETIRAR: config.retirar,
        APROVAR: config.decidir,
        REPROVAR: config.decidir,
        CANCELAR: config.cancelar,
    };
    return chamada[acao] !== undefined;
}

// Os campos em blocos, na ordem em que aparecem; sem bloco, um grupo só, sem título
function grupos(campos: CampoDoItem[]): [string | undefined, CampoDoItem[]][] {
    const blocos = new Map<string | undefined, CampoDoItem[]>();
    for (const campo of campos) blocos.set(campo.grupo, [...(blocos.get(campo.grupo) ?? []), campo]);
    return [...blocos];
}

function naLeitura(campo: CampoDoItem, valor: string) {
    if (!valor) return "—";
    if (campo.tipo === "data") return diaNaTela(valor);
    if (campo.tipo === "opcao") return campo.opcoes?.[valor] ?? valor;
    return valor;
}

function CampoEditavel({
    campo,
    valor,
    aoMudar,
}: {
    campo: CampoDoItem;
    valor: Valores[string];
    aoMudar: (valor: string) => void;
}) {
    if (campo.tipo === "opcao" && campo.explicacoes) {
        return <CartoesDeOpcao campo={campo} valor={valor} aoMudar={aoMudar} />;
    }
    return (
        <Campo id={campo.id} rotulo={campo.rotulo} ajuda={campo.ajuda}>
            {campo.tipo === "texto-longo" ? (
                <Textarea id={campo.id} rows={4} value={valor} onChange={(e) => aoMudar(e.target.value)} />
            ) : campo.tipo === "data" ? (
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        id={campo.id}
                        type="date"
                        className="w-fit"
                        max={campo.futuro ? undefined : hojeEmSaoPaulo()}
                        value={valor}
                        onChange={(e) => aoMudar(e.target.value)}
                    />
                    {/* Os atalhos do dia: no passado (quando foi executada), Hoje e Ontem; no prazo, 15 e 30 dias (516:71511) */}
                    {(
                        (campo.futuro
                            ? [
                                  ["Em 15 dias", daquiADiasEmSaoPaulo(15)],
                                  ["Em 30 dias", daquiADiasEmSaoPaulo(30)],
                              ]
                            : [
                                  ["Hoje", hojeEmSaoPaulo()],
                                  ["Ontem", ontemEmSaoPaulo()],
                              ]) as [string, string][]
                    ).map(([rotulo, dia]) => (
                        <Button
                            key={rotulo}
                            type="button"
                            variant="outline"
                            className="rounded-full"
                            aria-label={`${campo.rotulo}: ${rotulo.toLowerCase()}`}
                            aria-pressed={valor === dia}
                            onClick={() => aoMudar(dia)}
                        >
                            {rotulo}
                        </Button>
                    ))}
                </div>
            ) : (
                <Select value={valor} onValueChange={aoMudar}>
                    <SelectTrigger id={campo.id} className="w-full sm:w-72">
                        <SelectValue placeholder="Escolha" />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(campo.opcoes ?? {}).map(([chave, rotulo]) => (
                            <SelectItem key={chave} value={chave}>
                                {rotulo}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        </Campo>
    );
}

// A opção com a explicação de cada valor (a Disposição; 510:66145): cartões de rádio nativos, que guardam as setas do
// teclado; em duas colunas no computador
function CartoesDeOpcao({
    campo,
    valor,
    aoMudar,
}: {
    campo: CampoDoItem;
    valor: string;
    aoMudar: (valor: string) => void;
}) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{campo.rotulo}</legend>
            {/* Três opções (o resultado da verificação) lado a lado no computador; duas ou quatro, em pares */}
            <div
                className={cn(
                    "grid gap-3 sm:grid-cols-2",
                    Object.keys(campo.opcoes ?? {}).length === 3 && "lg:grid-cols-3",
                )}
            >
                {Object.entries(campo.opcoes ?? {}).map(([chave, rotulo]) => (
                    <label
                        key={chave}
                        className="flex cursor-pointer gap-3 rounded-lg border p-3 has-checked:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring"
                    >
                        <input
                            type="radio"
                            name={campo.id}
                            value={chave}
                            checked={valor === chave}
                            onChange={() => aoMudar(chave)}
                            className="mt-0.5 size-4 shrink-0 accent-foreground"
                        />
                        <span className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">{rotulo}</span>
                            <span className="text-xs text-muted-foreground">{campo.explicacoes?.[chave]}</span>
                        </span>
                    </label>
                ))}
            </div>
            {campo.ajuda && <p className="text-sm text-muted-foreground">{campo.ajuda}</p>}
        </fieldset>
    );
}

// As duas colunas, ou, com o formulário próprio (a A3), a faixa de resumos no topo e a página inteira para a sequência
function Leiaute({
    largura,
    registroId,
    envolvidos,
    atribuicoes,
    anexos,
    atividade,
    children,
}: {
    largura: "colunas" | "faixa";
    registroId: string;
    envolvidos: { id: string; nome: string; funcoes: { funcao: "COLABORADOR" | "APROVADOR" }[] }[];
    atribuicoes: ReactNode;
    anexos: ReactNode;
    atividade: Atividade;
    children: ReactNode;
}) {
    // A mesma consulta da SecaoAnexos (a mesma chave): o resumo não pede de novo
    const lista = useListarAnexos(registroId, { limit: 100 });
    // Abaixo de 1024 px, a faixa também nos outros itens: as Atribuições e os Anexos logo depois da capa, recolhidos,
    // e não no fim da página (C-10, 10.3)
    const telaLarga = useTelaLarga();
    const faixa = largura === "faixa" || !telaLarga;
    return (
        <ColunasDoItem
            faixa={faixa}
            atividade={atividade}
            lateral={
                faixa ? (
                    <FaixaDaLateral
                        envolvidos={envolvidos}
                        anexos={lista.data?.status === 200 ? lista.data.data.itensDaPagina.length : undefined}
                        atribuicoes={atribuicoes}
                        painelDeAnexos={anexos}
                    />
                ) : (
                    <>
                        {atribuicoes}
                        {anexos}
                    </>
                )
            }
        >
            {children}
        </ColunasDoItem>
    );
}
