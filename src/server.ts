import { app } from "./app.js";

// Onde o servidor escuta. Padrão: só a própria máquina (desenvolvimento). No contêiner de produção, HOST=0.0.0.0,
// senão o Caddy, em outro contêiner, não o alcança (D1)
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3333);

app.listen({ host, port }, (erro, endereco) => {
    if (erro) {
        app.log.error(erro);
        process.exit(1);
    }
    console.log(`Servidor rodando em: ${endereco}`);
});
