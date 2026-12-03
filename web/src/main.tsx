import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./index.css";
import { ExigirSessao } from "@/components/exigir-sessao";
import { seguirTemaDoAparelho } from "@/lib/tema";
import { DefinirSenha } from "@/paginas/definir-senha";
import { Inicio } from "@/paginas/inicio";
import { Login } from "@/paginas/login";

seguirTemaDoAparelho();

const clienteDeConsultas = new QueryClient();

const rotas = createBrowserRouter([
    {
        path: "/",
        element: (
            <ExigirSessao>
                <Inicio />
            </ExigirSessao>
        ),
    },
    { path: "/login", element: <Login /> },
    { path: "/definir-senha", element: <DefinirSenha /> },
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
