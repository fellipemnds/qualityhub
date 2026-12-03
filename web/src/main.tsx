import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./index.css";
import { seguirTemaDoAparelho } from "@/lib/tema";
import { Inicio } from "@/paginas/inicio";

seguirTemaDoAparelho();

const clienteDeConsultas = new QueryClient();

const rotas = createBrowserRouter([{ path: "/", element: <Inicio /> }]);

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
