import { defineConfig } from "orval";

// O cliente da API, gerado do OpenAPI (QH-6, TRD §7.2): uma função e um hook do TanStack Query por rota, com o nome do
// operationId (QH-4). Para atualizar depois de mudar a API: na raiz, npm run openapi; aqui, npm run cliente
export default defineConfig({
    qualityhub: {
        input: { target: "./openapi.json" },
        output: {
            target: "./src/api/gerado.ts",
            client: "react-query",
            httpClient: "fetch",
            clean: true,
        },
    },
});
