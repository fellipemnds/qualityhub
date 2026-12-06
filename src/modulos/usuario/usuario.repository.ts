import type { Papel } from "../../compartilhado/entidades/papeis.js";
import type { RespostaApelido } from "../../compartilhado/entidades/resposta-apelido.js";
import type { TelaInicial } from "../../compartilhado/entidades/tela-inicial.js";
import { catalogo } from "../../compartilhado/permissoes/catalogo.js";
import { SELECT_PESSOA_RESUMIDA } from "../../compartilhado/pessoa/pessoa-resumida.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import type { Prisma } from "../../generated/prisma/client.js";

// O que o ADMIN vê de cada usuário (lista e detalhe): sem a senha nem as datas internas da sessão
const camposParaAdmin = {
    id: true,
    nome: true,
    email: true,
    criadoEm: true,
    desativadoEm: true,
    setor: { select: { id: true, nome: true } },
    papeisRecebidos: { select: { papel: true }, orderBy: { papel: "asc" } },
    apelido: true,
    apelidoPedido: true,
    foto: true,
} satisfies Prisma.UsuarioSelect;

const desativadoEmPorSituacao = { ATIVO: null, INATIVO: { not: null } } as const;

export const usuarioRepository = {
    // Uma página com um item a mais, para o paginar() saber se há próxima
    async listar(
        tx: ClientePrisma,
        filtros: {
            busca?: string;
            situacao?: "ATIVO" | "INATIVO";
            setorId?: number;
            comPedidoDeApelido?: boolean;
            cursor?: string;
            limit: number;
        },
    ) {
        const contem = { contains: filtros.busca, mode: "insensitive" } as const;

        return tx.usuario.findMany({
            where: {
                OR: filtros.busca === undefined ? undefined : [{ nome: contem }, { email: contem }],
                // O pedido de quem saiu não espera resposta: o filtro dos pedidos traz só os ativos
                desativadoEm: filtros.comPedidoDeApelido
                    ? null
                    : filtros.situacao && desativadoEmPorSituacao[filtros.situacao],
                apelidoPedido: filtros.comPedidoDeApelido ? { not: null } : undefined,
                setorId: filtros.setorId,
                id: { gt: filtros.cursor },
            },
            select: camposParaAdmin,
            orderBy: { id: "asc" },
            take: filtros.limit + 1,
        });
    },

    // Só os ativos: quem saiu não aparece para ninguém escolher
    async listarPessoas(
        tx: ClientePrisma,
        filtros: { busca?: string; papel?: Papel; mencionavel?: boolean; cursor?: string; limit: number },
    ) {
        return tx.usuario.findMany({
            where: {
                desativadoEm: null,
                // O apelido também acha a pessoa (6.7): "Bel" acha a Isabel
                OR:
                    filtros.busca === undefined
                        ? undefined
                        : [
                              { nome: { contains: filtros.busca, mode: "insensitive" } },
                              { apelido: { contains: filtros.busca, mode: "insensitive" } },
                          ],
                AND: [
                    { papeisRecebidos: filtros.papel === undefined ? undefined : { some: { papel: filtros.papel } } },
                    {
                        papeisRecebidos: filtros.mencionavel
                            ? { some: { papel: { in: catalogo.COMENTAR } } }
                            : undefined,
                    },
                ],
                id: { gt: filtros.cursor },
            },
            select: { ...SELECT_PESSOA_RESUMIDA, setor: { select: { id: true, nome: true } } },
            orderBy: { id: "asc" },
            take: filtros.limit + 1,
        });
    },

    async buscarParaAdmin(tx: ClientePrisma, id: string) {
        return tx.usuario.findUnique({ where: { id }, select: camposParaAdmin });
    },

    async atualizar(tx: ClientePrisma, id: string, dados: { nome?: string; setorId?: number }) {
        return tx.usuario.update({ where: { id }, data: dados, select: camposParaAdmin });
    },

    async buscarPorEmail(tx: ClientePrisma, email: string) {
        return tx.usuario.findUnique({
            where: { email },
            include: { papeisRecebidos: true },
        });
    },

    // Trava a linha da pessoa até o fim da transação, para quem muda os papéis ou a situação dela (A7, B33): quem a
    // escolhe para um item (travarParaEscolha) espera, e lê o que mudou. FOR NO KEY UPDATE, a trava do UPDATE: o FOR
    // UPDATE seguraria também a chave estrangeira da auditoria que aponta para a pessoa, e dois ADMINs agindo um no
    // outro se travavam (deadlock)
    async travar(tx: ClientePrisma, id: string) {
        await tx.$queryRaw`SELECT "id" FROM "Usuario" WHERE "id" = ${id} FOR NO KEY UPDATE`;
    },

    // A trava de quem escolhe pessoas para um item (aprovador, colaboradores): compartilhada, então duas escolhas da mesma
    // pessoa não esperam uma pela outra, mas esperam quem muda a pessoa (travar), e vice-versa (A7, B33)
    async travarParaEscolha(tx: ClientePrisma, ids: string[]) {
        await tx.$queryRaw`SELECT "id" FROM "Usuario" WHERE "id" = ANY(${ids}) FOR SHARE`;
    },

    // Uma trava só para "tirar um ADMIN" (revogar o papel ou inativar), até o fim da transação (A7, B32). Cada lado mexe
    // numa pessoa diferente, então a trava da linha da pessoa não basta: com esta, quem chega depois espera e conta os
    // outros ADMINs de novo. O número só identifica a trava no PostgreSQL
    async travarSaidaDeAdmin(tx: ClientePrisma) {
        await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(7001)`;
    },

    async buscarPorId(tx: ClientePrisma, id: string) {
        return tx.usuario.findUnique({
            where: { id },
            include: { papeisRecebidos: true },
        });
    },

    async criar(tx: ClientePrisma, dados: { nome: string; email: string; setorId: number }) {
        return tx.usuario.create({ data: dados });
    },

    // Só o que a pessoa pode ver de si mesma: sem a senha, sem as datas internas
    async buscarPerfil(tx: ClientePrisma, id: string) {
        return tx.usuario.findUnique({
            where: { id },
            select: {
                id: true,
                nome: true,
                email: true,
                telaInicial: true,
                setor: { select: { id: true, nome: true } },
                papeisRecebidos: { select: { papel: true } },
                apelido: true,
                apelidoPedido: true,
                apelidoResposta: true,
                apelidoRespostaVistaEm: true,
                foto: true,
            },
        });
    },

    // A chave da foto, ou null se a pessoa não existe (a foto: plano C-6 §3)
    async buscarFoto(tx: ClientePrisma, id: string) {
        return tx.usuario.findUnique({ where: { id }, select: { foto: true } });
    },

    async gravarFoto(tx: ClientePrisma, id: string, foto: string | null) {
        await tx.usuario.update({ where: { id }, data: { foto } });
    },

    // Um pedido novo troca o anterior e apaga o aviso de uma resposta antiga, visto ou não (P3)
    async pedirApelido(tx: ClientePrisma, id: string, apelido: string) {
        await tx.usuario.update({
            where: { id },
            data: { apelidoPedido: apelido, apelidoResposta: null, apelidoRespostaVistaEm: null },
        });
    },

    // Os três abaixo gravam só se há o que mudar, num UPDATE só: o count diz se mudou (e se vai para a auditoria)
    async cancelarPedidoDeApelido(tx: ClientePrisma, id: string) {
        const { count } = await tx.usuario.updateMany({
            where: { id, apelidoPedido: { not: null } },
            data: { apelidoPedido: null },
        });
        return count > 0;
    },

    async removerApelido(tx: ClientePrisma, id: string) {
        const { count } = await tx.usuario.updateMany({
            where: { id, apelido: { not: null } },
            data: { apelido: null },
        });
        return count > 0;
    },

    async marcarAvisoDoApelidoVisto(tx: ClientePrisma, id: string) {
        await tx.usuario.updateMany({
            where: { id, apelidoResposta: { not: null }, apelidoRespostaVistaEm: null },
            data: { apelidoRespostaVistaEm: new Date() },
        });
    },

    // A resposta do ADMIN vale só para o pedido que ele viu: o UPDATE condicional confere e trava a linha no mesmo comando
    // (como o B19). Se a pessoa trocou ou cancelou o pedido no meio, nada muda e o count é 0 (plano C-6 §2.5)
    async responderApelido(tx: ClientePrisma, id: string, pedidoVisto: string, resposta: RespostaApelido) {
        const { count } = await tx.usuario.updateMany({
            where: { id, apelidoPedido: pedidoVisto },
            data: {
                apelido: resposta === "APROVADO" ? pedidoVisto : undefined,
                apelidoPedido: null,
                apelidoResposta: resposta,
                apelidoRespostaVistaEm: null,
            },
        });
        return count > 0;
    },

    async alterarTelaInicial(tx: ClientePrisma, id: string, telaInicial: TelaInicial | null) {
        return tx.usuario.update({
            where: { id },
            data: { telaInicial },
        });
    },

    // Soma 1 à versão das sessões: todo token com a versão de antes deixa de valer (B27). O +1 é feito pelo banco, de uma
    // vez: duas derrubadas ao mesmo tempo somam 2, e nenhuma se perde
    async encerrarSessoes(tx: ClientePrisma, id: string) {
        return tx.usuario.update({
            where: { id },
            data: { versaoSessao: { increment: 1 } },
        });
    },

    // Se a pessoa já definiu uma senha: o convite dela é uma redefinição, e vale menos (9.2)
    async temSenha(tx: ClientePrisma, id: string) {
        const usuario = await tx.usuario.findUnique({ where: { id }, select: { senhaHash: true } });
        return usuario?.senhaHash != null;
    },

    // Grava a senha e derruba as sessões (soma 1 à versão), só se a pessoa estiver ativa: o UPDATE condicional é a trava
    // da linha do usuário, e vem antes da do convite (F5). Devolve se gravou
    async definirSenha(tx: ClientePrisma, id: string, senhaHash: string) {
        const { count } = await tx.usuario.updateMany({
            where: { id, desativadoEm: null },
            data: { senhaHash, versaoSessao: { increment: 1 } },
        });
        return count > 0;
    },

    // Trava a linha do usuário, só se ele estiver ativo: o UPDATE condicional é a trava (F5), e o count diz se pegou.
    // Sempre o usuário primeiro, e nunca SELECT ... FOR UPDATE (com ele, dois ADMINs agindo um no outro se travam)
    async travarAtivo(tx: ClientePrisma, id: string) {
        const { count } = await tx.usuario.updateMany({
            where: { id, desativadoEm: null },
            data: { atualizadoEm: new Date() },
        });
        return count > 0;
    },

    // Inativar também derruba as sessões abertas: o autenticar recusa o inativo, e a versão nova garante que um token
    // antigo não volte a valer se a pessoa for reativada. Só se ainda estiver ativo: o UPDATE condicional é a trava, e
    // dois inativar ao mesmo tempo gravam uma vez só (F5)
    async inativar(tx: ClientePrisma, id: string) {
        const { count } = await tx.usuario.updateMany({
            where: { id, desativadoEm: null },
            data: { desativadoEm: new Date(), versaoSessao: { increment: 1 } },
        });
        return count > 0;
    },

    async reativar(tx: ClientePrisma, id: string) {
        return tx.usuario.update({ where: { id }, data: { desativadoEm: null }, select: camposParaAdmin });
    },

    async contarOutrosAdminsAtivos(tx: ClientePrisma, usuarioId: string) {
        return tx.usuario.count({
            where: {
                id: { not: usuarioId },
                desativadoEm: null,
                papeisRecebidos: {
                    some: { papel: "ADMIN" },
                },
            },
        });
    },

    // Esta função derruba as sessões e, como todo UPDATE, trava a linha até o fim da transação, e é para isso
    // que ela é chamada antes de ler a pessoa.
    async encerrarSessoesPorEmail(tx: ClientePrisma, email: string) {
        return tx.usuario.updateMany({
            where: { email },
            data: { versaoSessao: { increment: 1 } },
        });
    },
};
