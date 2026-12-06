import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { atribuicaoRepository } from "../../compartilhado/atribuicao/atribuicao.repository.js";
import { auditoriaRepository } from "../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import type { Papel } from "../../compartilhado/entidades/papeis.js";
import type { RespostaApelido } from "../../compartilhado/entidades/resposta-apelido.js";
import {
    NaoEncontradoError,
    SemPermissaoError,
    TransicaoInvalidaError,
    ValidacaoError,
} from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import {
    LIMITE_PADRAO_PAGINACAO,
    type PaginacaoCursorInput,
    paginar,
} from "../../compartilhado/registro/paginacao-cursor.js";
import { emitirConvite } from "../auth/emitir-convite.js";
import { tokenAcessoRepository } from "../auth/token-acesso.repository.js";
import { removerFotoNaTransacao } from "../foto/remover-foto.js";
import { conferirSetor } from "../setor/conferir-setor.js";
import { setorRepository } from "../setor/setor.repository.js";
import { usuarioRepository } from "./usuario.repository.js";
import type {
    CriarUsuarioInput,
    EditarUsuarioInput,
    PessoaFiltrosListagemInput,
    UsuarioFiltrosListagemInput,
} from "./usuario.schema.js";
import { usuarioPapelRepository } from "./usuario-papel.repository.js";

// Os papéis saem como lista de nomes, não como as linhas da tabela UsuarioPapel
function comPapeis<T>({ papeisRecebidos, ...usuario }: T & { papeisRecebidos: { papel: Papel }[] }) {
    return { ...usuario, papeis: papeisRecebidos.map(({ papel }) => papel) };
}

// Gerir usuários é só do ADMIN, e a permissão vem antes de qualquer busca: quem não pode não aprende nem se o
// usuário existe (como a L5)
function exigirGerenciarUsuarios(ator: Ator) {
    if (!temPapel(ator, "GERENCIAR_USUARIOS")) {
        throw new SemPermissaoError("Você não possui os privilégios necessários para esta ação.");
    }
}

async function buscarParaAdminOuFalhar(tx: ClientePrisma, id: string) {
    const usuario = await usuarioRepository.buscarParaAdmin(tx, id);
    if (usuario === null) {
        throw new NaoEncontradoError("Usuário não encontrado.");
    }

    return usuario;
}

// As travas da RN-43, para quem perde papéis (revogar um ou inativar, que tira todos): ninguém sai deixando item em
// aberto sem quem decida, nem o sistema sem ADMIN ativo. Recebe os papéis que saem; só o APROVADOR e o ADMIN travam
async function conferirSaida(tx: ClientePrisma, id: string, papeisQueSaem: Papel[]) {
    if (papeisQueSaem.includes("APROVADOR")) {
        const itens = (await atribuicaoRepository.listarItensAbertosDoAprovador(tx, id)).map(
            ({ registro }) => registro,
        );
        if (itens.length > 0) {
            throw new TransicaoInvalidaError(
                "Esta pessoa ainda é aprovadora dos itens da lista: reatribua o aprovador deles antes.",
                itens,
            );
        }
    }

    if (papeisQueSaem.includes("ADMIN")) {
        await usuarioRepository.travarSaidaDeAdmin(tx);
        const outrosAdmins = await usuarioRepository.contarOutrosAdminsAtivos(tx, id);
        if (outrosAdmins === 0) {
            throw new TransicaoInvalidaError(
                "Esta pessoa é o último ADMIN ativo: conceda o papel ADMIN a outra pessoa antes.",
            );
        }
    }
}

// Na trilha, quem gerou e para quem, e o id do convite (o definir senha grava o mesmo id): nunca o token em claro
async function registrarConvite(
    tx: ClientePrisma,
    ator: Ator,
    usuarioId: string,
    convite: { id: string; expiraEm: Date },
) {
    await auditoriaRepository.registrar(tx, {
        entidade: EntidadeAuditada.USUARIO,
        entidadeId: usuarioId,
        acao: "GERAR_CONVITE",
        usuarioId: ator.id,
        antes: undefined,
        depois: { conviteId: convite.id, expiraEm: convite.expiraEm },
    });
}

// O ADMIN responde ao pedido que viu (o valor vem no corpo): se a pessoa trocou ou cancelou o pedido no meio, 409, e nada
// muda (plano C-6 §2.5). Na trilha, o apelido de antes e o de depois
async function responderApelido(ator: Ator, id: string, pedidoVisto: string, resposta: RespostaApelido) {
    exigirGerenciarUsuarios(ator);

    return prisma.$transaction(async (tx) => {
        const antes = await buscarParaAdminOuFalhar(tx, id);
        if (!(await usuarioRepository.responderApelido(tx, id, pedidoVisto, resposta))) {
            throw new TransicaoInvalidaError("O pedido mudou ou foi cancelado: abra a pessoa de novo.");
        }
        const depois = await buscarParaAdminOuFalhar(tx, id);

        await auditoriaRepository.registrar(tx, {
            entidade: EntidadeAuditada.USUARIO,
            entidadeId: id,
            acao: resposta === "APROVADO" ? "APROVAR_APELIDO" : "RECUSAR_APELIDO",
            usuarioId: ator.id,
            antes: { apelido: antes.apelido, apelidoPedido: pedidoVisto },
            depois: { apelido: depois.apelido },
        });

        return comPapeis(depois);
    });
}

export const usuarioService = {
    // O ADMIN aprova o próprio pedido também (pergunta 8): ele já muda o próprio nome completo
    async aprovarApelido(ator: Ator, id: string, pedidoVisto: string) {
        return responderApelido(ator, id, pedidoVisto, "APROVADO");
    },

    // Recusar não pede motivo (pergunta 5); o apelido de antes fica
    async recusarApelido(ator: Ator, id: string, pedidoVisto: string) {
        return responderApelido(ator, id, pedidoVisto, "RECUSADO");
    },

    async listarUsuarios(ator: Ator, filtros: UsuarioFiltrosListagemInput) {
        exigirGerenciarUsuarios(ator);

        const limit = filtros.limit ?? LIMITE_PADRAO_PAGINACAO;
        const usuarios = await usuarioRepository.listar(prisma, { ...filtros, limit });

        return paginar(usuarios.map(comPapeis), limit);
    },

    // Aberta aos papéis de negócio (VISUALIZAR), não ao ADMIN: quem só administra contas não mexe em NC
    async listarPessoas(ator: Ator, filtros: PessoaFiltrosListagemInput) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = filtros.limit ?? LIMITE_PADRAO_PAGINACAO;
        const pessoas = await usuarioRepository.listarPessoas(prisma, { ...filtros, limit });

        return paginar(pessoas, limit);
    },

    async buscarUsuario(ator: Ator, id: string) {
        exigirGerenciarUsuarios(ator);

        return comPapeis(await buscarParaAdminOuFalhar(prisma, id));
    },

    // Os itens abertos de que a pessoa é aprovadora: explicam a RN-43 antes de alguém tentar inativá-la (9.3)
    async emAndamento(ator: Ator, id: string, { cursor, limit }: PaginacaoCursorInput) {
        exigirGerenciarUsuarios(ator);
        await buscarParaAdminOuFalhar(prisma, id);

        const pagina = { cursor, limit: limit ?? LIMITE_PADRAO_PAGINACAO };
        const linhas = await atribuicaoRepository.listarItensAbertosDoAprovador(prisma, id, pagina);
        return paginar(
            linhas.map(({ registro }) => registro),
            pagina.limit,
        );
    },

    // Conceder o que a pessoa já tem não é erro: responde como ela está, sem nada na auditoria (como os colaboradores)
    async concederPapel(ator: Ator, id: string, papel: Papel) {
        exigirGerenciarUsuarios(ator);

        return prisma.$transaction(async (tx) => {
            const antes = await buscarParaAdminOuFalhar(tx, id);
            if (antes.papeisRecebidos.some((recebido) => recebido.papel === papel)) {
                return comPapeis(antes);
            }

            await usuarioPapelRepository.concederPapel(tx, { usuarioId: id, papel, concedidoPorId: ator.id });
            const depois = await buscarParaAdminOuFalhar(tx, id);

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: id,
                acao: "CONCEDER_PAPEL",
                usuarioId: ator.id,
                antes: { papeis: comPapeis(antes).papeis },
                depois: { papeis: comPapeis(depois).papeis },
            });

            return comPapeis(depois);
        });
    },

    // Revogar o que a pessoa não tem também não é erro. O papel deixa de valer na próxima requisição dela (B7)
    async revogarPapel(ator: Ator, id: string, papel: Papel) {
        exigirGerenciarUsuarios(ator);

        return prisma.$transaction(async (tx) => {
            // Trava a pessoa antes de ler: quem a designa para um item no meio espera e vê o papel já revogado (B33)
            await usuarioRepository.travar(tx, id);
            const antes = await buscarParaAdminOuFalhar(tx, id);
            if (!antes.papeisRecebidos.some((recebido) => recebido.papel === papel)) {
                return comPapeis(antes);
            }

            await conferirSaida(tx, id, [papel]);

            await usuarioPapelRepository.revogarPapel(tx, id, papel);
            const depois = await buscarParaAdminOuFalhar(tx, id);

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: id,
                acao: "REVOGAR_PAPEL",
                usuarioId: ator.id,
                antes: { papeis: comPapeis(antes).papeis },
                depois: { papeis: comPapeis(depois).papeis },
            });

            return comPapeis(depois);
        });
    },

    // Um link novo para definir a senha: o anterior se perdeu, expirou, ou a pessoa esqueceu a senha. Revoga os
    // pendentes e derruba as sessões (se o link vazou e alguém entrou por ele, sai). Inativo não recebe convite (F5)
    async gerarConvite(ator: Ator, id: string) {
        exigirGerenciarUsuarios(ator);

        return prisma.$transaction(async (tx) => {
            if (!(await usuarioRepository.travarAtivo(tx, id))) {
                await buscarParaAdminOuFalhar(tx, id);
                throw new TransicaoInvalidaError("Esta pessoa está inativa: reative antes de gerar um convite.");
            }

            const { token, convite } = await emitirConvite(tx, id);
            await usuarioRepository.encerrarSessoes(tx, id);
            await registrarConvite(tx, ator, id, convite);

            return { tokenConvite: token, expiraEm: convite.expiraEm };
        });
    },

    // Inativar quem já está inativo não é erro, e não mexe na data: responde como a pessoa está
    async inativarUsuario(ator: Ator, id: string) {
        exigirGerenciarUsuarios(ator);

        // Inativar tira a foto (pergunta 4: quem saiu não precisa dela); o arquivo sai depois do commit
        let fotoRemovida = null as string | null;
        const usuario = await prisma.$transaction(async (tx) => {
            // Trava a pessoa antes de ler, como no revogar (B33)
            await usuarioRepository.travar(tx, id);
            const antes = await buscarParaAdminOuFalhar(tx, id);
            if (antes.desativadoEm !== null) {
                return comPapeis(antes);
            }

            await conferirSaida(tx, id, comPapeis(antes).papeis);

            // Dois inativar ao mesmo tempo não chegam aqui juntos: o segundo espera a trava da pessoa e sai pelo "já
            // inativa" lá em cima (B33)
            await usuarioRepository.inativar(tx, id);
            // Um convite pendente não pode voltar a valer se a pessoa for reativada (F5)
            await tokenAcessoRepository.revogarPendentes(tx, id);
            fotoRemovida = await removerFotoNaTransacao(tx, id, ator.id);
            const depois = await buscarParaAdminOuFalhar(tx, id);

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: id,
                acao: "INATIVAR_USUARIO",
                usuarioId: ator.id,
                antes: { desativadoEm: antes.desativadoEm },
                depois: { desativadoEm: depois.desativadoEm },
            });

            return comPapeis(depois);
        });
        if (fotoRemovida !== null) await armazenamento.apagar(fotoRemovida);

        return usuario;
    },

    // Reativar (E2): a pessoa volta a entrar e a aparecer nas opções; as sessões de antes continuam derrubadas
    async reativarUsuario(ator: Ator, id: string) {
        exigirGerenciarUsuarios(ator);

        return prisma.$transaction(async (tx) => {
            const antes = await buscarParaAdminOuFalhar(tx, id);
            if (antes.desativadoEm === null) {
                return comPapeis(antes);
            }
            // A pessoa voltaria para um setor que saiu das opções (RN-44): muda-se o setor dela antes. A trava do setor
            // faz um desativar no meio esperar (B35)
            if ((await setorRepository.travarParaEscolha(tx, antes.setor.id))?.desativadoEm != null) {
                throw new TransicaoInvalidaError(
                    "O setor desta pessoa está desativado: mude o setor dela antes de reativar.",
                );
            }

            const depois = await usuarioRepository.reativar(tx, id);

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: id,
                acao: "REATIVAR_USUARIO",
                usuarioId: ator.id,
                antes: { desativadoEm: antes.desativadoEm },
                depois: { desativadoEm: depois.desativadoEm },
            });

            return comPapeis(depois);
        });
    },

    // Vale também para o usuário inativo: corrigir o cadastro de quem saiu não traz risco (Matthew, 2026-10-08)
    async editarUsuario(ator: Ator, id: string, dados: EditarUsuarioInput) {
        exigirGerenciarUsuarios(ator);

        return prisma.$transaction(async (tx) => {
            const antes = await buscarParaAdminOuFalhar(tx, id);
            await conferirSetor(tx, dados.setorId, antes.setor.id);

            const depois = await usuarioRepository.atualizar(tx, id, dados);

            // Na trilha, só o que a edição muda: o usuário inteiro levaria a senha junto
            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: id,
                acao: "EDITAR",
                usuarioId: ator.id,
                antes: { nome: antes.nome, setorId: antes.setor.id },
                depois: { nome: depois.nome, setorId: depois.setor.id },
            });

            return comPapeis(depois);
        });
    },

    async criarUsuario(ator: Ator, dados: CriarUsuarioInput) {
        return prisma.$transaction(async (tx) => {
            exigirGerenciarUsuarios(ator);

            const usuarioExistente = await usuarioRepository.buscarPorEmail(tx, dados.email);

            if (usuarioExistente !== null) {
                throw new ValidacaoError("Este usuário já está cadastrado");
            }

            await conferirSetor(tx, dados.setorId);

            const { papeis, ...dadosUsuario } = dados;

            const usuario = await usuarioRepository.criar(tx, dadosUsuario);

            for (const papel of papeis) {
                await usuarioPapelRepository.concederPapel(tx, {
                    usuarioId: usuario.id,
                    papel,
                    concedidoPorId: ator.id,
                });
            }

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.USUARIO,
                entidadeId: usuario.id,
                acao: "CRIAR_USUARIO",
                usuarioId: ator.id,
                antes: undefined,
                depois: usuario,
            });

            // O usuário acabou de nascer nesta transação: ninguém mais tem o id dele para disputar a trava
            const { token, convite } = await emitirConvite(tx, usuario.id);
            await registrarConvite(tx, ator, usuario.id, convite);

            return { usuario, token };
        });
    },
};
