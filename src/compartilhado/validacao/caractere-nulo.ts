// O Postgres não grava o caractere nulo num texto nem num jsonb: ele chegava ao banco e dava 500 (B40). Procura em todo
// valor de texto, inclusive aninhado; o arquivo cru do anexo (Buffer) fica de fora, porque é binário de propósito. Com
// uma pilha própria, e não por recursão: um corpo aninhado fundo estourava a pilha do JS e dava 500 sem login (B42)
export function temCaractereNulo(valor: unknown): boolean {
    const pendentes: unknown[] = [valor];
    while (pendentes.length > 0) {
        const atual = pendentes.pop();
        if (typeof atual === "string") {
            if (atual.includes("\u0000")) return true;
        } else if (atual !== null && typeof atual === "object" && !Buffer.isBuffer(atual)) {
            // Um a um, sem o espalhar: uma lista de centenas de milhares de itens estoura o limite de argumentos
            for (const filho of Object.values(atual)) pendentes.push(filho);
        }
    }
    return false;
}
