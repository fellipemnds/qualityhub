import { ChevronRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useParams } from "react-router";
import {
    aprovarApelido,
    type BuscarUsuario200,
    recusarApelido,
    removerFotoDoUsuario,
    useBuscarUsuario,
    useConcederPapel,
    useEditarUsuario,
    useGerarConviteUsuario,
    useInativarUsuario,
    useListarEmAndamentoDoUsuario,
    useReativarUsuario,
    useRevogarPapel,
} from "@/api/gerado";
import { CaixaDoConvite } from "@/components/caixa-do-convite";
import { CampoSetor } from "@/components/campo-setor";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { EstadoBadge } from "@/components/estado-badge";
import { Esqueleto, TelaDaConsulta } from "@/components/estado-da-tela";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAcao } from "@/lib/acao";
import { caminhoDoItem } from "@/lib/itens-da-nc";
import { ROTULO } from "@/lib/rotulos";
import { InterruptoresDePapel, type Papel, useRecarregarUsuarios, VoltarParaALista } from "./comum";

// T-10 Pessoa, no painel (ui-ux.md §7.13): os dados, os papéis, o convite e a situação
export function Pessoa() {
    const { id = "" } = useParams();
    const pessoa = useBuscarUsuario(id);
    return (
        <>
            <VoltarParaALista />
            <TelaDaConsulta
                consulta={pessoa}
                esqueleto={<Esqueleto className="h-96" />}
                linkDoNaoEncontrado={
                    <Button variant="outline" asChild>
                        <Link to="/usuarios">Voltar para Usuários</Link>
                    </Button>
                }
            >
                {/* A key zera o painel ao trocar de pessoa */}
                {({ data }) => <PainelDaPessoa key={data.id} pessoa={data} />}
            </TelaDaConsulta>
        </>
    );
}

function PainelDaPessoa({ pessoa }: { pessoa: BuscarUsuario200 }) {
    const recarregar = useRecarregarUsuarios();
    const editar = useEditarUsuario();
    const conceder = useConcederPapel();
    const revogar = useRevogarPapel();
    const gerarConvite = useGerarConviteUsuario();
    const inativar = useInativarUsuario();
    const reativar = useReativarUsuario();

    const [nome, setNome] = useState(pessoa.nome);
    const [setorId, setSetorId] = useState<number>(pessoa.setor.id);
    const [salvo, setSalvo] = useState(false);
    const [convite, setConvite] = useState<{ token: string; expiraEm: string } | null>(null);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    const inativa = pessoa.desativadoEm !== null;
    const ocupado =
        editar.isPending ||
        conceder.isPending ||
        revogar.isPending ||
        gerarConvite.isPending ||
        inativar.isPending ||
        reativar.isPending;
    const mudouOsDados = nome.trim() !== pessoa.nome || setorId !== pessoa.setor.id;

    const acao = useAcao(recarregar);
    async function executar(...args: Parameters<typeof acao.executar>) {
        setSalvo(false);
        await acao.executar(...args);
    }

    function salvar(evento: FormEvent) {
        evento.preventDefault();
        const dados: { nome?: string; setorId?: number } = {};
        if (nome.trim() !== pessoa.nome) dados.nome = nome.trim();
        if (setorId !== pessoa.setor.id) dados.setorId = setorId;
        void executar(
            () => editar.mutateAsync({ id: pessoa.id, data: dados }),
            () => setSalvo(true),
        );
    }

    function mudarPapel(papel: Papel, ligado: boolean) {
        if (ligado) {
            void executar(() => conceder.mutateAsync({ id: pessoa.id, data: { papel } }));
            return;
        }
        // Desligar pede confirmação (ui-ux.md §7.13): a pessoa perde o acesso na próxima tela que abrir
        setConfirmacao({
            titulo: `Tirar o papel ${ROTULO.papel[papel]}?`,
            texto: `${pessoa.nome} perde o que esse papel permite já na próxima tela que abrir.`,
            botao: "Tirar o papel",
            fazer: () => executar(() => revogar.mutateAsync({ id: pessoa.id, papel })),
        });
    }

    async function novoConvite() {
        setConvite(null);
        await executar(
            () => gerarConvite.mutateAsync({ id: pessoa.id }),
            (resposta) => {
                const { tokenConvite, expiraEm } = resposta.data as { tokenConvite: string; expiraEm: string };
                setConvite({ token: tokenConvite, expiraEm });
            },
        );
    }

    // O pedido de apelido (RN-52): o corpo leva o pedido que o ADMIN viu; se ele mudou no meio, 409, e o painel
    // recarrega para mostrar o pedido novo
    async function responderApelido(chamada: typeof aprovarApelido, apelido: string) {
        const deu = await acao.executar(() => chamada(pessoa.id, { apelido }));
        if (!deu) await recarregar();
    }

    function pedirRemoverFoto() {
        setConfirmacao({
            titulo: `Remover a foto de ${pessoa.nome}?`,
            texto: "No lugar dela, voltam as iniciais. A pessoa pode pôr outra foto depois.",
            botao: "Remover a foto",
            fazer: () => executar(() => removerFotoDoUsuario(pessoa.id)),
        });
    }

    function pedirInativar() {
        setConfirmacao({
            titulo: `Inativar ${pessoa.nome}?`,
            texto: "A pessoa sai do sistema na hora e não entra mais. O histórico dela fica. Dá para reativar depois.",
            botao: "Inativar",
            fazer: () => executar(() => inativar.mutateAsync({ id: pessoa.id })),
        });
    }

    return (
        <div className="flex flex-col gap-8">
            <header className="flex items-center gap-4">
                <AvatarDaPessoa pessoa={pessoa} className="size-14 text-lg" />
                <div className="min-w-0">
                    <h2 className="truncate text-2xl font-semibold">{pessoa.nome}</h2>
                    <p className="truncate text-muted-foreground">
                        {pessoa.email}
                        {inativa && " · Inativa"}
                    </p>
                    {pessoa.apelido && (
                        <p className="truncate text-sm text-muted-foreground">Apelido: {pessoa.apelido}</p>
                    )}
                </div>
                {pessoa.foto && (
                    <Button variant="ghost" size="sm" className="ml-auto" disabled={ocupado} onClick={pedirRemoverFoto}>
                        Remover a foto
                    </Button>
                )}
            </header>

            {pessoa.apelidoPedido && (
                <section
                    aria-label="Pedido de apelido"
                    className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3"
                >
                    <p className="min-w-0 flex-1 text-sm">
                        Pede o apelido <strong className="font-semibold">{pessoa.apelidoPedido}</strong>
                        {pessoa.apelido && ` (hoje: ${pessoa.apelido})`}.
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            disabled={ocupado}
                            onClick={() => void responderApelido(recusarApelido, pessoa.apelidoPedido ?? "")}
                        >
                            Recusar
                        </Button>
                        <Button
                            disabled={ocupado}
                            onClick={() => void responderApelido(aprovarApelido, pessoa.apelidoPedido ?? "")}
                        >
                            Aprovar
                        </Button>
                    </div>
                </section>
            )}

            {acao.recusa && <ListaDoQueFalta status={acao.recusa.status} corpo={acao.recusa.corpo} />}
            {convite && <CaixaDoConvite nome={pessoa.nome} token={convite.token} expiraEm={convite.expiraEm} />}

            <form onSubmit={salvar} className="flex flex-col gap-5" noValidate>
                <h3 className="text-lg font-semibold">Dados</h3>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="nome">Nome</Label>
                    <Input
                        id="nome"
                        value={nome}
                        onChange={(e) => {
                            setNome(e.target.value);
                            setSalvo(false);
                        }}
                    />
                </div>
                <CampoSetor
                    valor={setorId}
                    atual={pessoa.setor}
                    aoMudar={(novo) => {
                        setSetorId(novo);
                        setSalvo(false);
                    }}
                />
                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={!mudouOsDados || ocupado}>
                        Salvar
                    </Button>
                    {salvo && (
                        <span role="status" className="text-sm text-muted-foreground">
                            Salvo.
                        </span>
                    )}
                </div>
            </form>

            <section className="flex flex-col gap-3" aria-labelledby="titulo-papeis">
                <h3 id="titulo-papeis" className="text-lg font-semibold">
                    Papéis
                </h3>
                <InterruptoresDePapel ligados={pessoa.papeis} aoMudar={mudarPapel} desabilitado={ocupado} />
            </section>

            <EmAndamentoComEla id={pessoa.id} />

            <section className="flex flex-col gap-3" aria-labelledby="titulo-acesso">
                <h3 id="titulo-acesso" className="text-lg font-semibold">
                    Acesso
                </h3>
                {inativa ? (
                    <div className="flex flex-col items-start gap-2">
                        <p className="text-sm text-muted-foreground">
                            Inativa desde {new Date(pessoa.desativadoEm ?? "").toLocaleDateString("pt-BR")}.
                        </p>
                        <Button
                            variant="outline"
                            disabled={ocupado}
                            onClick={() => void executar(() => reativar.mutateAsync({ id: pessoa.id }))}
                        >
                            Reativar
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col items-start gap-2">
                        <p className="text-sm text-muted-foreground">
                            Esqueceu a senha ou não usou o convite? Gere um novo: o anterior deixa de valer.
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" disabled={ocupado} onClick={() => void novoConvite()}>
                                Gerar novo convite
                            </Button>
                            <Button variant="destructive" disabled={ocupado} onClick={pedirInativar}>
                                Inativar
                            </Button>
                        </div>
                    </div>
                )}
            </section>

            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </div>
    );
}

// Os itens abertos de que a pessoa é aprovadora: explicam a RN-43 antes de alguém tentar inativar (ui-ux.md §7.13)
function EmAndamentoComEla({ id }: { id: string }) {
    // shortcut: só a primeira página (50 itens), e o total diz "50 ou mais"; paginar se alguém passar disso
    const consulta = useListarEmAndamentoDoUsuario(id, { limit: 50 });
    if (consulta.data?.status !== 200) return null;
    const { itensDaPagina: itens, proximoCursor } = consulta.data.data;
    if (itens.length === 0) return null;
    const quantos = `${itens.length}${proximoCursor ? " ou mais" : ""}`;
    return (
        <section className="flex flex-col gap-3" aria-labelledby="titulo-em-andamento">
            <h3 id="titulo-em-andamento" className="text-lg font-semibold">
                Em andamento com ela
            </h3>
            <p className="text-sm text-muted-foreground">
                Aprovadora de {itens.length === 1 && !proximoCursor ? "1 item" : `${quantos} itens`}. Para inativar,
                troque antes o aprovador de cada um.
            </p>
            <ul className="divide-y rounded-lg border bg-card">
                {itens.map((item) => (
                    <li key={item.id}>
                        <Link
                            to={caminhoDoItem(item.tipo, item.id)}
                            className="flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <span className="min-w-0 flex-1 truncate">
                                {item.codigo ?? "Rascunho"}{" "}
                                <span className="text-muted-foreground">· {ROTULO.tipo[item.tipo]}</span>
                            </span>
                            <EstadoBadge estado={item.estado} />
                            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
