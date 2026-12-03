// Grava o OpenAPI da API em web/openapi.json, para o Orval gerar o cliente do front (QH-6, TRD §7.2). Monta o app sem
// subir o servidor: npm run openapi (depois, no web/: npm run cliente)
import { writeFileSync } from "node:fs";
import { app } from "../src/app.js";

await app.ready();
writeFileSync("web/openapi.json", `${JSON.stringify(app.swagger(), null, 2)}\n`);
await app.close();
console.log("web/openapi.json atualizado");
