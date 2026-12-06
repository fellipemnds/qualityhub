import { Plus, Search, Tag } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useMatch } from "react-router";
import { type ListarUsuariosSituacao, useListarUsuarios } from "@/api/gerado";
import { EstadoDaTela, TelaDaConsulta } from "@/components/estado-da-tela";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { rotuloDosPapeis } from "@/lib/pessoa";
import { cn } from "@/lib/utils";

const FILTROS: { rotulo: string; situacao?: ListarUsuariosSituacao }[] = [
    { rotulo: "Todos" },
    { rotulo: "Ativos", situacao: "ATIVO" },
    { rotulo: "Inativos", situacao: "INATIVO" },
];

// T-09 Usuários, com a T-10 e a T-11 no painel (ui-ux.md §7.13, decisão (l)): no computador, a lista à esquerda e o
// painel à direita; no celular, uma coisa por vez (a lista, ou a pessoa, ou o Novo usuário)
export function PaginaUsuarios() {
    const painelAberto = useMatch("/usuarios/:id") !== null;
    const [busca, setBusca] = useState("");
    const [situacao, setSituacao] = useState<ListarUsuariosSituacao | undefined>();
    // Até 100 de uma vez (o teto da API): a Nortetel tem dezenas de pessoas. O "Carregar mais" fica para depois
    const [soPedidos, setSoPedidos] = useState(false);
    const usuarios = useListarUsuarios({
        busca: busca || undefined,
        situacao,
        comPedidoDeApelido: soPedidos ? "true" : undefined,
        limit: 100,
    });
    // Os pedidos de apelido (RN-52) no topo da lista: quantos e o atalho que filtra
    const pedidos = useListarUsuarios({ comPedidoDeApelido: "true", limit: 100 });
    const quantosPedidos = pedidos.data?.status === 200 ? pedidos.data.data.itensDaPagina.length : 0;

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <section className={cn(painelAberto && "hidden md:block")} aria-label="Lista de usuários">
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-2xl font-semibold">Usuários</h1>
                    <Button asChild>
                        <Link to="/usuarios/novo">
                            <Plus aria-hidden />
                            Novo usuário
                        </Link>
                    </Button>
                </div>
                {(quantosPedidos > 0 || soPedidos) && (
                    <Button
                        variant={soPedidos ? "secondary" : "outline"}
                        className="mt-4 w-full justify-start"
                        aria-pressed={soPedidos}
                        onClick={() => setSoPedidos(!soPedidos)}
                    >
                        <Tag aria-hidden />
                        <span className="flex-1 text-left">
                            {quantosPedidos === 1 ? "1 pedido de apelido" : `${quantosPedidos} pedidos de apelido`}
                        </span>
                        {soPedidos ? "Ver todos" : "Ver"}
                    </Button>
                )}
                <div className="relative mt-4">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                    />
                    <Input
                        type="search"
                        placeholder="Nome ou e-mail"
                        aria-label="Buscar por nome ou e-mail"
                        className="pl-9"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                </div>
                <fieldset className="mt-3 flex gap-2">
                    <legend className="sr-only">Situação</legend>
                    {FILTROS.map((filtro) => (
                        <Button
                            key={filtro.rotulo}
                            size="sm"
                            variant={situacao === filtro.situacao ? "secondary" : "ghost"}
                            aria-pressed={situacao === filtro.situacao}
                            className="rounded-full"
                            onClick={() => setSituacao(filtro.situacao)}
                        >
                            {filtro.rotulo}
                        </Button>
                    ))}
                </fieldset>
                <div className="mt-4">
                    <TelaDaConsulta consulta={usuarios}>
                        {({ data }) =>
                            data.itensDaPagina.length === 0 ? (
                                <EstadoDaTela
                                    tipo="vazio"
                                    titulo={busca ? `Ninguém com “${busca}”.` : "Nenhuma pessoa aqui."}
                                />
                            ) : (
                                <ul className="flex flex-col gap-1">
                                    {data.itensDaPagina.map((usuario) => (
                                        <li key={usuario.id}>
                                            <NavLink
                                                to={`/usuarios/${usuario.id}`}
                                                className={({ isActive }) =>
                                                    cn(
                                                        "flex min-h-14 items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                                                        isActive && "bg-muted",
                                                    )
                                                }
                                            >
                                                <AvatarDaPessoa pessoa={usuario} />
                                                <span className="flex min-w-0 flex-1 flex-col">
                                                    <span className="truncate font-semibold">{usuario.nome}</span>
                                                    <span className="truncate text-sm text-muted-foreground">
                                                        {usuario.setor.nome} · {rotuloDosPapeis(usuario.papeis)}
                                                    </span>
                                                </span>
                                                {usuario.apelidoPedido && (
                                                    <span className="max-w-24 truncate text-xs text-muted-foreground">
                                                        Pede: {usuario.apelidoPedido}
                                                    </span>
                                                )}
                                                {usuario.desativadoEm && (
                                                    <span className="text-xs text-muted-foreground">Inativa</span>
                                                )}
                                            </NavLink>
                                        </li>
                                    ))}
                                </ul>
                            )
                        }
                    </TelaDaConsulta>
                </div>
            </section>
            <section className={cn(!painelAberto && "hidden md:block")} aria-label="Painel">
                <Outlet />
            </section>
        </div>
    );
}

// O painel sem ninguém escolhido (só no computador)
export function NenhumaPessoaEscolhida() {
    return <EstadoDaTela tipo="vazio" titulo="Escolha uma pessoa na lista." texto="Ou crie um novo usuário." />;
}
