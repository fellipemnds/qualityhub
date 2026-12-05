// O Postgres não grava o caractere nulo num texto nem num jsonb: ele chegava ao banco e dava 500 (B40). Procura em todo
// valor de texto, inclusive aninhado; o arquivo cru do anexo (Buffer) fica de fora, porque é binário de propósito
export function temCaractereNulo(valor: unknown): boolean {
    if (typeof valor === "string") return valor.includes("\u0000");
    if (valor === null || typeof valor !== "object" || Buffer.isBuffer(valor)) return false;
    return Object.values(valor).some(temCaractereNulo);
}
