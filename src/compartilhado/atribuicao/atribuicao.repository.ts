import type { FuncaoAtribuicao } from "../entidades/funcoes-atribuicao.js";
import { SELECT_PESSOA_RESUMIDA } from "../pessoa/pessoa-resumida.js";
import type { ClientePrisma } from "../prisma/tipos.js";

export const atribuicaoRepository = {
    // As pessoas do item, cada uma com as funções dela nele (T09): uma linha por pessoa, paginada pelo id dela
    async listarPessoasDoRegistro(
        cliente: ClientePrisma,
        registroId: string,
        cursor: string | undefined,
        limit: number,
    ) {
        return cliente.usuario.findMany({
            where: { atribuicoesRecebidas: { some: { registroId } }, id: { gt: cursor } },
            select: {
                ...SELECT_PESSOA_RESUMIDA,
                desativadoEm: true,
                atribuicoesRecebidas: {
                    where: { registroId },
                    select: { funcao: true, atribuidoEm: true },
                    orderBy: { funcao: "asc" },
                },
            },
            orderBy: { id: "asc" },
            take: limit + 1,
        });
    },

    async ehColaborador(cliente: ClientePrisma, registroId: string, usuarioId: string) {
        const atribuicao = await cliente.atribuicao.findFirst({
            where: {
                registroId,
                usuarioId,
                funcao: "COLABORADOR",
            },
        });
        return atribuicao !== null;
    },

    async ehAprovador(cliente: ClientePrisma, registroId: string, usuarioId: string) {
        const atribuicao = await cliente.atribuicao.findFirst({
            where: {
                registroId,
                usuarioId,
                funcao: "APROVADOR",
            },
        });
        return atribuicao !== null;
    },

    async existeAprovador(cliente: ClientePrisma, registroId: string) {
        const atribuicao = await cliente.atribuicao.findFirst({
            where: {
                registroId,
                funcao: "APROVADOR",
            },
        });

        return atribuicao !== null;
    },

    async inserirAtribuicao(
        tx: ClientePrisma,
        registroId: string,
        usuarioId: string,
        atribuidoPorId: string,
        funcao: FuncaoAtribuicao,
    ) {
        const atribuicao = await tx.atribuicao.create({
            data: {
                registroId,
                atribuidoPorId,
                usuarioId,
                funcao,
            },
        });

        return atribuicao;
    },

    // Só os ativos: quem foi inativado não recebe atribuição nova, nem copiada de outro item (B28)
    async listarColaboradoresAtivos(cliente: ClientePrisma, registroId: string) {
        return cliente.atribuicao.findMany({
            where: { registroId, funcao: "COLABORADOR", usuario: { desativadoEm: null } },
        });
    },

    async contarColaboradores(cliente: ClientePrisma, registroId: string) {
        return cliente.atribuicao.count({
            where: { registroId, funcao: "COLABORADOR" },
        });
    },

    async removerAtribuicao(tx: ClientePrisma, registroId: string, usuarioId: string, funcao: FuncaoAtribuicao) {
        return tx.atribuicao.delete({
            where: {
                registroId_usuarioId_funcao: { registroId, usuarioId, funcao },
            },
        });
    },

    async buscarAprovador(cliente: ClientePrisma, registroId: string) {
        return cliente.atribuicao.findFirst({
            where: {
                registroId,
                funcao: "APROVADOR",
            },
        });
    },

    // O aprovador que ainda está na empresa: o inativado não passa adiante para um item novo (B28)
    async buscarAprovadorAtivo(cliente: ClientePrisma, registroId: string) {
        return cliente.atribuicao.findFirst({
            where: { registroId, funcao: "APROVADOR", usuario: { desativadoEm: null } },
        });
    },

    // Sem a página, todos (a trava da RN-43 precisa de todos); com ela, pela ordem do id (o "Em andamento com ela", 9.3)
    async listarItensAbertosDoAprovador(
        cliente: ClientePrisma,
        usuarioId: string,
        pagina?: { cursor?: string; limit: number },
    ) {
        return cliente.atribuicao.findMany({
            where: {
                usuarioId,
                funcao: "APROVADOR",
                registroId: { gt: pagina?.cursor },
                registro: {
                    estado: { in: ["RASCUNHO", "ABERTO", "EM_APROVACAO"] },
                },
            },
            orderBy: { registroId: "asc" },
            take: pagina && pagina.limit + 1,
            select: {
                registro: {
                    select: { id: true, codigo: true, tipo: true, estado: true },
                },
            },
        });
    },
};
