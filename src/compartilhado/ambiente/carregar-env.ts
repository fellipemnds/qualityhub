import { existsSync } from "node:fs";

// Lê o .env, se ele existir, com o leitor do próprio Node (D1). No lugar do pacote dotenv, que é de desenvolvimento:
// a imagem de produção não o instala, e o import quebraria o app na subida. Em produção não há .env (as variáveis vêm
// do Compose); em desenvolvimento, ele existe. O que já está no ambiente vale mais que o arquivo (o Node não
// sobrescreve), e é isso que mantém o banco de teste dos testes mesmo com um .env no PC
export function carregarEnv(caminho = ".env") {
    if (existsSync(caminho)) {
        process.loadEnvFile(caminho);
    }
}
