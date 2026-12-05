import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import "./index.css";
import { ExigirSessao } from "@/components/exigir-sessao";
import { ExigirTela } from "@/components/exigir-tela";
import { Casca, type HandleDaRota } from "@/components/shell/casca";
import { seguirTemaDoAparelho } from "@/lib/tema";
import { DefinirSenha } from "@/paginas/definir-senha";
import { Eu } from "@/paginas/eu";
import {
    PaginaAcaoCorretiva,
    PaginaClassificacao,
    PaginaContencao,
    PaginaInvestigacao,
    PaginaVerificacao,
} from "@/paginas/itens/paginas";
import { Login } from "@/paginas/login";
import { DetalheNC } from "@/paginas/ncs/detalhe-nc";
import { NovaNC } from "@/paginas/ncs/nova-nc";
import { PaginaNCs } from "@/paginas/ncs/pagina-ncs";
import { Pendencias } from "@/paginas/pendencias";
import { Raiz } from "@/paginas/raiz";
import { Relatorios } from "@/paginas/relatorios/pagina-relatorios";
import { NenhumSetorEscolhido, PaginaSetores } from "@/paginas/setores/pagina-setores";
import { NovoSetor, Setor } from "@/paginas/setores/setor";
import { NovoUsuario } from "@/paginas/usuarios/novo-usuario";
import { NenhumaPessoaEscolhida, PaginaUsuarios } from "@/paginas/usuarios/pagina-usuarios";
import { Pessoa } from "@/paginas/usuarios/pessoa";

seguirTemaDoAparelho();

const clienteDeConsultas = new QueryClient();

// As telas com a lateral (T-06 e T-07) usam a largura do Figma; as outras, a coluna de leitura (Casca)
const LARGA: HandleDaRota = { larga: true };

const rotas = createBrowserRouter([
    // As telas logadas: a sessão primeiro (sem ela, a T-01), depois a casca (a doca e a barra) e, em cada tela, o papel
    {
        element: (
            <ExigirSessao>
                <Casca />
            </ExigirSessao>
        ),
        children: [
            { path: "/", element: <Raiz /> },
            { path: "/eu", element: <Eu /> },
            {
                path: "/pendencias",
                element: (
                    <ExigirTela tela="PENDENCIAS">
                        <Pendencias />
                    </ExigirTela>
                ),
            },
            {
                path: "/relatorios",
                element: (
                    <ExigirTela tela="RELATORIOS">
                        <Relatorios />
                    </ExigirTela>
                ),
            },
            {
                path: "/ncs",
                handle: LARGA,
                element: (
                    <ExigirTela tela="NCS">
                        <PaginaNCs />
                    </ExigirTela>
                ),
            },
            {
                path: "/ncs/:id",
                handle: LARGA,
                element: (
                    <ExigirTela tela="NCS">
                        <DetalheNC />
                    </ExigirTela>
                ),
            },
            {
                path: "/ncs/nova",
                element: (
                    <ExigirTela tela="NCS">
                        <NovaNC />
                    </ExigirTela>
                ),
            },
            // As páginas dos itens da NC (T-07)
            ...(
                [
                    ["/classificacoes", <PaginaClassificacao key="cl" />],
                    ["/contencoes", <PaginaContencao key="ct" />],
                    ["/investigacoes", <PaginaInvestigacao key="iv" />],
                    ["/acoes-corretivas", <PaginaAcaoCorretiva key="ac" />],
                    ["/verificacoes", <PaginaVerificacao key="ve" />],
                ] as const
            ).map(([caminho, pagina]) => ({
                path: `${caminho}/:id`,
                handle: LARGA,
                element: <ExigirTela tela="NCS">{pagina}</ExigirTela>,
            })),
            {
                path: "/usuarios",
                element: (
                    <ExigirTela tela="USUARIOS">
                        <PaginaUsuarios />
                    </ExigirTela>
                ),
                children: [
                    { index: true, element: <NenhumaPessoaEscolhida /> },
                    { path: "novo", element: <NovoUsuario /> },
                    { path: ":id", element: <Pessoa /> },
                ],
            },
            {
                path: "/setores",
                element: (
                    <ExigirTela tela="SETORES">
                        <PaginaSetores />
                    </ExigirTela>
                ),
                children: [
                    { index: true, element: <NenhumSetorEscolhido /> },
                    { path: "novo", element: <NovoSetor /> },
                    { path: ":id", element: <Setor /> },
                ],
            },
        ],
    },
    { path: "/login", element: <Login /> },
    { path: "/definir-senha", element: <DefinirSenha /> },
    // Endereço que não existe: para o "/", que leva à tela inicial (ou à T-01, sem sessão)
    { path: "*", element: <Navigate to="/" replace /> },
]);

const raiz = document.getElementById("root");
if (!raiz) {
    throw new Error("Falta o #root no index.html");
}
createRoot(raiz).render(
    <StrictMode>
        <QueryClientProvider client={clienteDeConsultas}>
            <RouterProvider router={rotas} />
        </QueryClientProvider>
    </StrictMode>,
);
