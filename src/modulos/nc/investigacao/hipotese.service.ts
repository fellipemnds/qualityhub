import { atribuicaoRepository } from "../../../compartilhado/atribuicao/atribuicao.repository.js";
import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import { ESTADOS_EDITAVEIS } from "../../../compartilhado/registro/estados-editaveis.js";
import { registroRepository } from "../../../compartilhado/registro/registro.repository.js";
import { hipoteseRepository } from "./hipotese.repository.js";
import type { HipoteseRascunhoInput } from "./hipotese.schema.js";

// Mudar uma hipótese é editar a investigação (L1): as mesmas conferências do atualizarInvestigacao (404, estado, papel e
// colaborador) e a mesma gravação no registro dela, que muda o atualizadoEm (B24) e recusa com 409 se o estado mudou no
// meio (B19): uma hipótese criada durante o envio espera e é recusada
async function editarAInvestigacao(tx: ClientePrisma, investigacaoId: string, ator: Ator) {
    const registro = await buscarRegistroDoTipoOuFalhar(tx, investigacaoId, "INVESTIGACAO");

    if (!ESTADOS_EDITAVEIS.includes(registro.estado)) {
        throw new TransicaoInvalidaError('O item precisa estar no status "Rascunho" ou "Aberto".');
    }

    const papel = temPapel(ator, "GERENCIAR_RASCUNHO");
    const atribuicao = await atribuicaoRepository.ehColaborador(tx, investigacaoId, ator.id);

    if (!papel || !atribuicao) {
        throw new SemPermissaoError("Você não tem permissões suficientes para editar esta investigação.");
    }

    await registroRepository.atualizar(tx, investigacaoId, registro.estado, {});
}

// Na trilha da investigação, como edição dela: o antes e o depois são a hipótese (vazio ao criar e ao apagar: o null
// do JavaScript não entra num campo Json do Prisma)
async function auditar(tx: ClientePrisma, investigacaoId: string, ator: Ator, antes: unknown, depois: unknown) {
    await auditoriaRepository.registrar(tx, {
        entidade: EntidadeAuditada.INVESTIGACAO,
        entidadeId: investigacaoId,
        acao: "EDITAR",
        usuarioId: ator.id,
        antes,
        depois,
    });
}

async function buscarOuFalhar(tx: ClientePrisma, id: string) {
    const hipotese = await hipoteseRepository.buscarPorId(tx, id);

    if (hipotese === null) {
        throw new NaoEncontradoError("Hipótese não encontrada.");
    }

    return hipotese;
}

export const hipoteseService = {
    async criar(investigacaoId: string, ator: Ator, dados: HipoteseRascunhoInput) {
        return prisma.$transaction(async (tx) => {
            await editarAInvestigacao(tx, investigacaoId, ator);
            const hipotese = await hipoteseRepository.criar(tx, investigacaoId, dados);
            await auditar(tx, investigacaoId, ator, undefined, hipotese);

            return hipotese;
        });
    },

    async atualizar(id: string, ator: Ator, dados: HipoteseRascunhoInput) {
        return prisma.$transaction(async (tx) => {
            const antes = await buscarOuFalhar(tx, id);
            await editarAInvestigacao(tx, antes.investigacaoId, ator);
            const depois = await hipoteseRepository.atualizar(tx, id, dados);
            await auditar(tx, antes.investigacaoId, ator, antes, depois);

            return depois;
        });
    },

    async excluir(id: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            const antes = await buscarOuFalhar(tx, id);
            await editarAInvestigacao(tx, antes.investigacaoId, ator);
            await hipoteseRepository.excluir(tx, id);
            await auditar(tx, antes.investigacaoId, ator, antes, undefined);
        });
    },
};
