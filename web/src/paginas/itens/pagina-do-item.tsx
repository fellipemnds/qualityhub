import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, CircleAlert } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useBuscarPorIdNC, useListarAtribuicoes } from "@/api/gerado";
import { CapaDoItem } from "@/components/capa-do-item";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { DialogoMotivo, type PedidoDeMotivo } from "@/components/dialogo-motivo";
import { Campo } from "@/components/formulario";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { PainelAtribuicoes } from "@/components/painel-atribuicoes";
import { SecaoAnexos } from "@/components/secao-anexos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { type RespostaDaApi, useAcao } from "@/lib/acao";
import { type AcaoDoItem, acoesDisponiveis } from "@/lib/acoes-disponiveis";
import { diaNaTela, hojeEmSaoPaulo } from "@/lib/datas";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import type { CampoDoItem, ConfigDoItem, Valores } from "./config";

// O que a página usa de todo item filho, além dos campos do tipo
type ItemBase = {
    id: string;
    estado: keyof typeof ROTULO.estado;
    codigo: string | null;
    naoConformidadeId: string;
    ultimoMotivoReprovacao: string | null;
};

// T-07 Detalhe do item filho (fluxo-app.md): a mesma página para os tipos, pela tabela do config.ts. O caminho de
// volta para a NC, a capa com a barra de ações, o formulário (ou a leitura), as atribuições e os anexos. `extra` é o
// que só um tipo tem (as ações da investigação). shortcut: sem o atalho "Atividade deste item", que espera o feed
export function PaginaDoItem<Item extends ItemBase, Corpo>({
    item,
    config,
    extra,
}: {
    item: Item;
    config: ConfigDoItem<Item, Corpo>;
    extra?: ReactNode;
}) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const nc = useBuscarPorIdNC(item.naoConformidadeId);
    const atribuicoes = useListarAtribuicoes(item.id, { limit: 100 });
    const [valores, setValores] = useState(config.valores(item));
    const [sujo, setSujo] = useState(false);
    const [salvo, setSalvo] = useState(false);
    const [motivo, setMotivo] = useState<PedidoDeMotivo | null>(null);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    // Uma transição do item muda a NC (a etapa, os itens, o checklist), as atribuições e as pendências: recarrega tudo
    const { recusa, executar } = useAcao(() => cache.invalidateQueries());

    const minhas =
        atribuicoes.data?.status === 200
            ? (atribuicoes.data.data.itensDaPagina.find((p) => p.id === eu?.id)?.funcoes.map((f) => f.funcao) ?? [])
            : [];
    const acoes = acoesDisponiveis({
        tipo: config.tipo,
        estado: item.estado,
        papeis: eu?.papeis ?? [],
        colaborador: minhas.includes("COLABORADOR"),
        aprovador: minhas.includes("APROVADOR"),
    }).filter((a) => a !== "CANCELAR" || config.cancelar);
    const edita = acoes.includes("SALVAR");
    const codigo = item.codigo ?? "Rascunho";
    const ncNaTela = nc.data?.status === 200 ? nc.data.data : null;

    function mudar(campo: string, valor: string) {
        setValores((atuais) => ({ ...atuais, [campo]: valor }));
        setSujo(true);
        setSalvo(false);
    }

    async function salvar() {
        const deu = await executar(() => config.atualizar(item.id, config.corpo(valores)));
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
        const { cancelar } = config;
        switch (acao) {
            case "PUBLICAR":
                return void comOQueEstaNaTela(() => config.publicar(item.id));
            case "SUBMETER":
                return void comOQueEstaNaTela(() => config.submeter(item.id));
            case "APROVAR":
                return void executar(() => config.decidir(item.id, { decisao: "APROVADO" }));
            case "RETIRAR":
                return void executar(() => config.retirar(item.id));
            case "REPROVAR":
                return setMotivo({
                    titulo: `Reprovar ${config.nome}?`,
                    texto: "Volta para aberto, para quem preenche corrigir. O seu motivo aparece no topo até o próximo envio.",
                    botao: "Reprovar",
                    fazer: comMotivo((m) => config.decidir(item.id, { decisao: "REPROVADO", motivo: m })),
                });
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
                return setConfirmacao({
                    titulo: "Excluir o rascunho?",
                    texto: "Não dá para desfazer.",
                    botao: "Excluir rascunho",
                    fazer: async () => {
                        await executar(
                            () => config.excluirRascunho(item.id),
                            () => void navegar(`/ncs/${item.naoConformidadeId}`, { replace: true }),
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
                to={`/ncs/${item.naoConformidadeId}`}
                className="inline-flex w-fit max-w-full items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ChevronLeft className="size-4 shrink-0" aria-hidden />
                <span className="truncate">
                    {ncNaTela ? `${ncNaTela.codigo ?? "NC"} · ${ncNaTela.titulo ?? ""}` : "A NC"}
                </span>
            </Link>

            <CapaDoItem
                codigo={codigo}
                titulo={ROTULO.tipo[config.tipo]}
                estado={item.estado}
                acoes={acoes}
                aoFazer={fazer}
            />

            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}

            {item.estado === "ABERTO" && item.ultimoMotivoReprovacao && (
                <div className="flex gap-3 rounded-lg border px-4 py-3 text-sm">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <p>
                        <span className="font-semibold">Reprovado: </span>
                        {item.ultimoMotivoReprovacao}
                    </p>
                </div>
            )}

            <section aria-labelledby="titulo-dados" className="rounded-xl border bg-card p-5 sm:p-6">
                <h2 id="titulo-dados" className="text-lg font-semibold">
                    Dados
                </h2>
                {edita ? (
                    <form onSubmit={enviar} className="mt-6 flex flex-col gap-5" noValidate>
                        {config.campos.map((campo) => (
                            <CampoEditavel
                                key={campo.id}
                                campo={campo}
                                valor={valores[campo.id] ?? ""}
                                aoMudar={(v) => mudar(campo.id, v)}
                            />
                        ))}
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
                    <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                        {config.campos.map((campo) => (
                            <div key={campo.id} className="contents">
                                <dt className="text-sm text-muted-foreground">{campo.rotulo}</dt>
                                <dd className="text-sm break-words whitespace-pre-line">
                                    {naLeitura(campo, valores[campo.id] ?? "")}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </section>

            {extra}
            <PainelAtribuicoes registroId={item.id} estado={item.estado} />
            <SecaoAnexos registroId={item.id} edita={edita} />

            <DialogoMotivo pedido={motivo} aoFechar={() => setMotivo(null)} />
            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </article>
    );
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
    return (
        <Campo id={campo.id} rotulo={campo.rotulo} ajuda={campo.ajuda}>
            {campo.tipo === "texto-longo" ? (
                <Textarea id={campo.id} rows={4} value={valor} onChange={(e) => aoMudar(e.target.value)} />
            ) : campo.tipo === "data" ? (
                <Input
                    id={campo.id}
                    type="date"
                    className="w-fit"
                    max={hojeEmSaoPaulo()}
                    value={valor}
                    onChange={(e) => aoMudar(e.target.value)}
                />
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
