import { afterAll, describe, expect, it } from "vitest";
import { app } from "./app.js";

describe("server.ts", () => {
    afterAll(async () => {
        await app.close();
        delete process.env.HOST;
        delete process.env.PORT;
    });

    it("escuta no HOST e na PORT do ambiente (no contêiner, HOST=0.0.0.0, D1)", async () => {
        // Prepara: valores diferentes do padrão (localhost:3333), para o teste só passar se o server.ts os ler. A porta
        // 0 deixa o sistema escolher uma livre: com 3333, um npm run dev aberto no PC derrubaria o teste
        process.env.HOST = "0.0.0.0";
        process.env.PORT = "0";

        // Chama: importar o server.ts é subir o servidor
        await import("./server.js");
        while (app.addresses().length === 0) {
            await new Promise((pronto) => setTimeout(pronto, 10));
        }

        // Confere
        const [endereco] = app.addresses();
        expect(endereco).toMatchObject({ address: "0.0.0.0" });
        expect(endereco).not.toMatchObject({ port: 3333 });
    });
});
