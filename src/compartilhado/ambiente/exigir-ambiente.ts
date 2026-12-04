// As variáveis sem as quais a produção sobe, mas funciona errado sem ninguém perceber. Faltou alguma, o servidor não
// sobe (TRD §10.4). A DATABASE_URL e o JWT_SECRET já são exigidas onde são lidas (cliente.ts e app.ts)
const OBRIGATORIAS_EM_PRODUCAO = [
    // Sem ela, o Fastify não confia no Caddy: todo pedido parece vir dele, e o limite do login vira só por e-mail (S2)
    "PROXY_CONFIAVEL",
    // Sem ela, os anexos vão para uma pasta dentro do contêiner, fora do volume: somem no próximo deploy (TRD §8.1)
    "ANEXO_PASTA",
];

export function exigirAmbienteDeProducao(ambiente: NodeJS.ProcessEnv) {
    if (ambiente.NODE_ENV !== "production") {
        return;
    }
    const faltando = OBRIGATORIAS_EM_PRODUCAO.filter((nome) => !ambiente[nome]);
    if (faltando.length > 0) {
        throw new Error(`Faltam variáveis de ambiente de produção: ${faltando.join(", ")}`);
    }
}
