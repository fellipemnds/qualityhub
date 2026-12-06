import { SELECT_PESSOA_RESUMIDA } from "../../../compartilhado/pessoa/pessoa-resumida.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { daNC } from "../../../compartilhado/registro/registro.repository.js";
import { Prisma } from "../../../generated/prisma/client.js";
import type { Conteudo, mencoesDoConteudo } from "./conteudo.schema.js";

const COMO_RESPOSTA = {
    id: true,
    naoConformidadeId: true,
    autor: { select: SELECT_PESSOA_RESUMIDA },
    conteudo: true,
    respostaAId: true,
    criadoEm: true,
    editadoEm: true,
    // As menções resolvidas: o nó do conteúdo guarda só o id (4.5). O anexo excluído some daqui (a cascata), e a tela o
    // mostra como removido
    mencoesDeUsuario: { select: { usuario: { select: SELECT_PESSOA_RESUMIDA } } },
    mencoesDeRegistro: { select: { registro: { select: { id: true, tipo: true, codigo: true } } } },
    mencoesDeAnexo: { select: { anexo: { select: { id: true, nomeOriginal: true } } } },
} as const satisfies Prisma.ComentarioSelect;

type Mencoes = ReturnType<typeof mencoesDoConteudo>;

// As menções a criar. Na edição, as que ficam já existem, e o skipDuplicates as deixa como estão: a da pessoa
// mantida guarda o vistaEm (RN-35, só a nova vira pendência). Quem se menciona já nasce visto
const criarMencoes = (autorId: string, { pessoas, itens, anexos }: Mencoes) => ({
    mencoesDeUsuario: {
        createMany: {
            data: pessoas.map((usuarioId) => ({ usuarioId, vistaEm: usuarioId === autorId ? new Date() : null })),
            skipDuplicates: true,
        },
    },
    mencoesDeRegistro: { createMany: { data: itens.map((registroId) => ({ registroId })), skipDuplicates: true } },
    mencoesDeAnexo: { createMany: { data: anexos.map((anexoId) => ({ anexoId })), skipDuplicates: true } },
});

// O banco recusou por uma chave estrangeira (P2003): o comentário a que a linha aponta, ou que aponta para ela, mudou
// no meio (RN-33)
export const violouChaveEstrangeira = (erro: unknown) =>
    erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2003";

type Linha = Prisma.ComentarioGetPayload<{ select: typeof COMO_RESPOSTA }>;

// O conteudo sai do banco como JsonValue; quem grava é o comentarSchema, então o formato é o do Conteudo
const paraResposta = ({ mencoesDeUsuario, mencoesDeRegistro, mencoesDeAnexo, ...linha }: Linha) => ({
    ...linha,
    conteudo: linha.conteudo as Conteudo,
    mencoes: {
        pessoas: mencoesDeUsuario.map((m) => m.usuario),
        itens: mencoesDeRegistro.map((m) => m.registro),
        anexos: mencoesDeAnexo.map((m) => ({ id: m.anexo.id, nome: m.anexo.nomeOriginal })),
    },
});

// O teto de respostas por raiz no feed (L4): o resto, a tela pede ao abrir o fio
export const RESPOSTAS_NO_FEED = 20;

export const comentarioRepository = {
    async criar(
        tx: ClientePrisma,
        dados: { naoConformidadeId: string; autorId: string; conteudo: Conteudo; respostaAId: string | null },
        mencoes: Mencoes,
    ) {
        return paraResposta(
            await tx.comentario.create({
                data: { ...dados, ...criarMencoes(dados.autorId, mencoes) },
                select: COMO_RESPOSTA,
            }),
        );
    },

    // A trava do comentário antes de editar ou excluir (A7): FOR NO KEY UPDATE, nunca FOR UPDATE. O FOR UPDATE seguraria
    // a chave estrangeira, e a resposta que chega no meio da exclusão esperaria e daria 404, em vez de entrar e a
    // exclusão dar 409 (RN-33)
    async travar(tx: ClientePrisma, id: string) {
        await tx.$queryRaw`SELECT "id" FROM "Comentario" WHERE "id" = ${id} FOR NO KEY UPDATE`;
    },

    // Abrir o feed marca como vistas as menções à pessoa nesta NC: a pendência "Mencionado" sai
    async marcarMencoesVistas(cliente: ClientePrisma, ncId: string, usuarioId: string) {
        await cliente.mencaoUsuario.updateMany({
            where: { usuarioId, vistaEm: null, comentario: { naoConformidadeId: ncId } },
            data: { vistaEm: new Date() },
        });
    },

    async atualizar(tx: ClientePrisma, id: string, autorId: string, conteudo: Conteudo, mencoes: Mencoes) {
        // As que saíram do conteudo, antes de criar as novas
        await tx.mencaoUsuario.deleteMany({ where: { comentarioId: id, usuarioId: { notIn: mencoes.pessoas } } });
        await tx.mencaoRegistro.deleteMany({ where: { comentarioId: id, registroId: { notIn: mencoes.itens } } });
        await tx.mencaoAnexo.deleteMany({ where: { comentarioId: id, anexoId: { notIn: mencoes.anexos } } });
        return paraResposta(
            await tx.comentario.update({
                where: { id },
                data: { conteudo, editadoEm: new Date(), ...criarMencoes(autorId, mencoes) },
                select: COMO_RESPOSTA,
            }),
        );
    },

    // O que a D-6 confere em quem é mencionado: se existe, se está ativo e os papéis
    async pessoasParaMencao(tx: ClientePrisma, ids: string[]) {
        return tx.usuario.findMany({
            where: { id: { in: ids } },
            select: { id: true, nome: true, desativadoEm: true, papeisRecebidos: { select: { papel: true } } },
        });
    },

    // O item mencionado com #: só o publicado, que tem código (RN-11)
    async registrosParaMencao(tx: ClientePrisma, ids: string[]) {
        return tx.registro.findMany({ where: { id: { in: ids } }, select: { id: true, estado: true, codigo: true } });
    },

    // Os anexos que ainda existem, travados contra a exclusão até a transação acabar (A7)
    async travarAnexosQueExistem(tx: ClientePrisma, ids: string[]) {
        if (ids.length === 0) return [];
        const linhas = await tx.$queryRaw<
            { id: string }[]
        >`SELECT "id" FROM "Anexo" WHERE "id" = ANY(${ids}) FOR KEY SHARE`;
        return linhas.map((linha) => linha.id);
    },

    // Trava os anexos mencionados até o fim da transação (A7): quem exclui um deles espera a menção gravar, em vez de a
    // chave estrangeira recusar a menção no meio. Devolve quantos são da NC ou dos filhos dela (D-7)
    async travarAnexosDaNC(tx: ClientePrisma, ncId: string, ids: string[]) {
        await tx.$queryRaw`SELECT "id" FROM "Anexo" WHERE "id" = ANY(${ids}) FOR KEY SHARE`;
        return tx.anexo.count({ where: { id: { in: ids }, registro: daNC(ncId) } });
    },

    async excluir(tx: ClientePrisma, id: string) {
        await tx.comentario.delete({ where: { id } });
    },

    // Os raízes da NC, do mais novo ao mais antigo, até limit + 1, cada um com as primeiras respostas na ordem em que
    // chegaram e o total delas (RN-34: um nível só, então a página nunca corta um fio ao meio; L4: o teto). Um include
    // só, sem uma consulta por raiz; o resto do fio vem pelo listarRespostas
    async listarRaizesDaNC(cliente: ClientePrisma, ncId: string, pagina: { cursor?: string; limit: number }) {
        const linhas = await cliente.comentario.findMany({
            where: { naoConformidadeId: ncId, respostaAId: null, id: { lt: pagina.cursor } },
            orderBy: { id: "desc" },
            take: pagina.limit + 1,
            select: {
                ...COMO_RESPOSTA,
                respostas: { select: COMO_RESPOSTA, orderBy: { id: "asc" }, take: RESPOSTAS_NO_FEED },
                _count: { select: { respostas: true } },
            },
        });
        return linhas.map(({ respostas, _count, ...linha }) => ({
            ...paraResposta(linha),
            respostas: respostas.map(paraResposta),
            totalDeRespostas: _count.respostas,
        }));
    },

    // As respostas de um raiz depois do cursor, na ordem em que chegaram, até limit + 1
    async listarRespostas(cliente: ClientePrisma, raizId: string, pagina: { cursor?: string; limit: number }) {
        const linhas = await cliente.comentario.findMany({
            where: { respostaAId: raizId, id: { gt: pagina.cursor } },
            orderBy: { id: "asc" },
            take: pagina.limit + 1,
            select: COMO_RESPOSTA,
        });
        return linhas.map(paraResposta);
    },

    async buscarPorId(cliente: ClientePrisma, id: string) {
        const linha = await cliente.comentario.findUnique({ where: { id }, select: COMO_RESPOSTA });
        return linha === null ? null : paraResposta(linha);
    },
};
