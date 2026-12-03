import { ChevronRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
    type ListarSetores200Item,
    useCriarSetor,
    useDesativarSetor,
    useReativarSetor,
    useRenomearSetor,
} from "@/api/gerado";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { Esqueleto, EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAcao } from "@/lib/acao";
import { rotuloDosPapeis } from "@/lib/pessoa";
import { VoltarParaALista } from "@/paginas/usuarios/comum";
import { contagem, IconeDoSetor, type PessoaDoSetor, useRecarregarSetores, useSetoresComPessoas } from "./comum";

const Voltar = () => <VoltarParaALista para="/setores" rotulo="Setores" />;

// O painel de um setor: Dados, Pessoas e a zona de perigo (ui-ux.md §7.16)
export function Setor() {
    const { id } = useParams();
    const { setores, pessoasDoSetor } = useSetoresComPessoas();
    return (
        <>
            <Voltar />
            <TelaDaConsulta consulta={setores} esqueleto={<Esqueleto className="h-96" />}>
                {({ data }) => {
                    const setor = data.find((s) => String(s.id) === id);
                    if (!setor) {
                        return (
                            <EstadoDaTela
                                tipo="nao-encontrado"
                                acao={
                                    <Button variant="outline" asChild>
                                        <Link to="/setores">Voltar para Setores</Link>
                                    </Button>
                                }
                            />
                        );
                    }
                    return <PainelDoSetor key={setor.id} setor={setor} {...pessoasDoSetor(setor.id)} />;
                }}
            </TelaDaConsulta>
        </>
    );
}

function PainelDoSetor({
    setor,
    ativas,
    inativas,
}: {
    setor: ListarSetores200Item;
    ativas: PessoaDoSetor[];
    inativas: PessoaDoSetor[];
}) {
    const recarregar = useRecarregarSetores();
    const acao = useAcao(recarregar);
    const renomear = useRenomearSetor();
    const desativar = useDesativarSetor();
    const reativar = useReativarSetor();
    const [nome, setNome] = useState(setor.nome);
    const [salvo, setSalvo] = useState(false);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    const desativado = setor.desativadoEm !== null;
    const ocupado = renomear.isPending || desativar.isPending || reativar.isPending;

    function salvar(evento: FormEvent) {
        evento.preventDefault();
        setSalvo(false);
        void acao.executar(
            () => renomear.mutateAsync({ id: setor.id, data: { nome: nome.trim() } }),
            () => setSalvo(true),
        );
    }

    function pedirDesativar() {
        setConfirmacao({
            titulo: `Desativar ${setor.nome}?`,
            texto: "O setor some das escolhas de setor. O histórico fica. Dá para reativar depois.",
            botao: "Desativar setor",
            fazer: async () => {
                await acao.executar(() => desativar.mutateAsync({ id: setor.id }));
            },
        });
    }

    return (
        <div className="flex flex-col gap-8">
            <header className="flex items-center gap-4">
                <IconeDoSetor nome={setor.nome} className="size-14 text-lg" />
                <div className="min-w-0">
                    <h2 className="truncate text-2xl font-semibold">{setor.nome}</h2>
                    <p className="text-muted-foreground">
                        {desativado ? "Desativado · " : ""}
                        {contagem(ativas.length, inativas.length)}
                    </p>
                </div>
            </header>

            {acao.recusa && <ListaDoQueFalta status={acao.recusa.status} corpo={acao.recusa.corpo} />}

            <form onSubmit={salvar} className="flex flex-col gap-5" noValidate>
                <h3 className="text-lg font-semibold">Dados</h3>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="nome-setor">Nome</Label>
                    <Input
                        id="nome-setor"
                        value={nome}
                        onChange={(e) => {
                            setNome(e.target.value);
                            setSalvo(false);
                        }}
                    />
                </div>
                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={nome.trim() === setor.nome || ocupado}>
                        Salvar
                    </Button>
                    {salvo && (
                        <span role="status" className="text-sm text-muted-foreground">
                            Salvo.
                        </span>
                    )}
                </div>
            </form>

            <section className="flex flex-col gap-3" aria-labelledby="titulo-pessoas">
                <h3 id="titulo-pessoas" className="text-lg font-semibold">
                    Pessoas
                </h3>
                {ativas.length === 0 && inativas.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Ninguém neste setor.</p>
                ) : (
                    <>
                        <ListaDePessoas pessoas={ativas} />
                        {inativas.length > 0 && (
                            <>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Inativas · {inativas.length}, ficam como histórico
                                </p>
                                <ListaDePessoas pessoas={inativas} />
                            </>
                        )}
                    </>
                )}
                <p className="text-sm text-muted-foreground">O setor de uma pessoa muda no painel dela.</p>
            </section>

            <section className="flex flex-col items-start gap-3" aria-labelledby="titulo-situacao">
                {desativado ? (
                    <>
                        <h3 id="titulo-situacao" className="text-lg font-semibold">
                            Reativar o setor
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Desativado em {new Date(setor.desativadoEm ?? "").toLocaleDateString("pt-BR")}.
                        </p>
                        <Button
                            variant="outline"
                            disabled={ocupado}
                            onClick={() => void acao.executar(() => reativar.mutateAsync({ id: setor.id }))}
                        >
                            Reativar
                        </Button>
                    </>
                ) : (
                    <>
                        <h3 id="titulo-situacao" className="text-lg font-semibold">
                            Desativar o setor
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {ativas.length === 0
                                ? "Sem pessoas ativas: pode desativar."
                                : `Só desativa sem pessoas ativas: hoje ${ativas.length === 1 ? "é 1" : `são ${ativas.length}`}.`}
                        </p>
                        <Button variant="destructive" disabled={ocupado} onClick={pedirDesativar}>
                            Desativar setor
                        </Button>
                    </>
                )}
            </section>

            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </div>
    );
}

function ListaDePessoas({ pessoas }: { pessoas: PessoaDoSetor[] }) {
    return (
        <ul className="divide-y rounded-lg border bg-card">
            {pessoas.map((pessoa) => (
                <li key={pessoa.id}>
                    <Link
                        to={`/usuarios/${pessoa.id}`}
                        className="flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        <AvatarDaPessoa nome={pessoa.nome} />
                        <span className="min-w-0 flex-1 truncate">
                            {pessoa.nome}{" "}
                            <span className="text-muted-foreground">· {rotuloDosPapeis(pessoa.papeis)}</span>
                        </span>
                        <span className="flex items-center text-sm text-muted-foreground">
                            Ver pessoa
                            <ChevronRight className="size-4" aria-hidden />
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

// O Novo setor: o painel vazio, com o Criar setor e o Cancelar; o nome repetido volta com o texto da API
export function NovoSetor() {
    const navegar = useNavigate();
    const recarregar = useRecarregarSetores();
    const acao = useAcao(recarregar);
    const criar = useCriarSetor();
    const [nome, setNome] = useState("");

    function enviar(evento: FormEvent) {
        evento.preventDefault();
        void acao.executar(
            () => criar.mutateAsync({ data: { nome: nome.trim() } }),
            (resposta) => void navegar(`/setores/${(resposta.data as { id: number }).id}`),
        );
    }

    return (
        <>
            <Voltar />
            <h2 className="text-2xl font-semibold">Novo setor</h2>
            <form onSubmit={enviar} className="mt-6 flex flex-col gap-5" noValidate>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="nome-setor">Nome</Label>
                    <Input id="nome-setor" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
                    {acao.recusa && <ListaDoQueFalta status={acao.recusa.status} corpo={acao.recusa.corpo} />}
                </div>
                <div className="flex gap-2">
                    <Button type="submit" disabled={criar.isPending}>
                        Criar setor
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => void navegar("/setores")}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </>
    );
}
