import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { Prisma } from "../../../generated/prisma/client.js";
import type { Conteudo } from "./conteudo.schema.js";

const COMO_RESPOSTA = {
    id: true,
    naoConformidadeId: true,
    autor: { select: { id: true, nome: true } },
    conteudo: true,
    respostaAId: true,
    criadoEm: true,
    editadoEm: true,
} as const;

// O banco recusou por uma chave estrangeira (P2003): o comentário a que a linha aponta, ou que aponta para ela, mudou
// no meio (RN-33)
export const violouChaveEstrangeira = (erro: unknown) =>
    erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2003";

// O conteudo sai do banco como JsonValue; quem grava é o comentarSchema, então o formato é o do Conteudo
const comConteudo = <T extends { conteudo: unknown }>(linha: T) => ({ ...linha, conteudo: linha.conteudo as Conteudo });

export const comentarioRepository = {
    async criar(
        tx: ClientePrisma,
        dados: { naoConformidadeId: string; autorId: string; conteudo: Conteudo; respostaAId: string | null },
    ) {
        return comConteudo(await tx.comentario.create({ data: dados, select: COMO_RESPOSTA }));
    },

    // A trava do comentário antes de editar ou excluir (A7): FOR NO KEY UPDATE, nunca FOR UPDATE. O FOR UPDATE seguraria
    // a chave estrangeira, e a resposta que chega no meio da exclusão esperaria e daria 404, em vez de entrar e a
    // exclusão dar 409 (RN-33)
    async travar(tx: ClientePrisma, id: string) {
        await tx.$queryRaw`SELECT "id" FROM "Comentario" WHERE "id" = ${id} FOR NO KEY UPDATE`;
    },

    async atualizar(tx: ClientePrisma, id: string, conteudo: Conteudo) {
        return comConteudo(
            await tx.comentario.update({
                where: { id },
                data: { conteudo, editadoEm: new Date() },
                select: COMO_RESPOSTA,
            }),
        );
    },

    async excluir(tx: ClientePrisma, id: string) {
        await tx.comentario.delete({ where: { id } });
    },

    // Os raízes da NC, do mais novo ao mais antigo, até limit + 1, cada um com as respostas na ordem em que chegaram
    // (RN-34: um nível só, então a página nunca corta um fio ao meio). Um include só, sem uma consulta por raiz
    async listarRaizesDaNC(cliente: ClientePrisma, ncId: string, pagina: { cursor?: string; limit: number }) {
        const linhas = await cliente.comentario.findMany({
            where: { naoConformidadeId: ncId, respostaAId: null, id: { lt: pagina.cursor } },
            orderBy: { id: "desc" },
            take: pagina.limit + 1,
            select: { ...COMO_RESPOSTA, respostas: { select: COMO_RESPOSTA, orderBy: { id: "asc" } } },
        });
        return linhas.map((linha) => ({ ...comConteudo(linha), respostas: linha.respostas.map(comConteudo) }));
    },

    async buscarPorId(cliente: ClientePrisma, id: string) {
        const linha = await cliente.comentario.findUnique({ where: { id }, select: COMO_RESPOSTA });
        return linha === null ? null : comConteudo(linha);
    },
};
