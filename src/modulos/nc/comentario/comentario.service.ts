import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import { comentarioRepository, violouChaveEstrangeira } from "./comentario.repository.js";
import type { ComentarInput, EditarComentarioInput } from "./comentario.schema.js";

// Trava e lê o comentário, na transação de quem vai editar ou excluir
async function travarOuFalhar(tx: ClientePrisma, id: string) {
    await comentarioRepository.travar(tx, id);
    const comentario = await comentarioRepository.buscarPorId(tx, id);

    if (comentario === null) {
        throw new NaoEncontradoError("Comentário não encontrado.");
    }

    return comentario;
}

// O autor mexe no próprio comentário enquanto puder comentar: quem ficou só visualizador perde a edição (RN-31)
const ehAutorQueComenta = (ator: Ator, autorId: string) => ator.id === autorId && temPapel(ator, "COMENTAR");

export const comentarioService = {
    // Comentar não trava nem toca a NC (B19): não é transição nem edição dela, e tocar o atualizadoEm daria 409 a quem
    // a envia para aprovação ao mesmo tempo
    async comentar(ncId: string, ator: Ator, { conteudo, respostaAId }: ComentarInput) {
        const nc = await buscarRegistroDoTipoOuFalhar(prisma, ncId, "NAO_CONFORMIDADE");

        // O rascunho ainda não existe para os outros (spec D-4)
        if (nc.estado === "RASCUNHO") {
            throw new TransicaoInvalidaError("Publique a NC antes de comentar.");
        }

        if (!temPapel(ator, "COMENTAR")) {
            throw new SemPermissaoError("Você não tem permissão para comentar.");
        }

        let raizId: string | null = null;
        if (respostaAId !== undefined) {
            const alvo = await comentarioRepository.buscarPorId(prisma, respostaAId);
            if (alvo === null || alvo.naoConformidadeId !== ncId) {
                throw new NaoEncontradoError("Comentário não encontrado.");
            }
            raizId = alvo.respostaAId ?? alvo.id;
        }

        // O raiz pode ser excluído entre a leitura e a gravação: a chave estrangeira recusa, e a resposta fica sem alvo
        return comentarioRepository
            .criar(prisma, { naoConformidadeId: ncId, autorId: ator.id, conteudo, respostaAId: raizId })
            .catch((erro) => {
                throw violouChaveEstrangeira(erro) ? new NaoEncontradoError("Comentário não encontrado.") : erro;
            });
    },

    // Sem conferir o estado da NC: o comentário continua editável depois do fechamento (RN-37)
    async editar(id: string, ator: Ator, { conteudo }: EditarComentarioInput) {
        return prisma.$transaction(async (tx) => {
            const comentario = await travarOuFalhar(tx, id);

            if (!ehAutorQueComenta(ator, comentario.autor.id)) {
                throw new SemPermissaoError("Só quem escreveu o comentário pode editá-lo.");
            }

            return comentarioRepository.atualizar(tx, id, conteudo);
        });
    },

    async excluir(id: string, ator: Ator) {
        await prisma.$transaction(async (tx) => {
            const comentario = await travarOuFalhar(tx, id);

            if (!ehAutorQueComenta(ator, comentario.autor.id) && !ator.papeis.includes("GERENTE")) {
                throw new SemPermissaoError("Só quem escreveu o comentário ou o gerente pode excluí-lo.");
            }

            // As respostas prendem o raiz pela chave estrangeira (RESTRICT): a que chegou no meio também
            await comentarioRepository.excluir(tx, id).catch((erro) => {
                throw violouChaveEstrangeira(erro)
                    ? new TransicaoInvalidaError("Um comentário com respostas não pode ser excluído.")
                    : erro;
            });
            // Na trilha da NC, como o anexo: o feed mostra a exclusão, e o texto fica só aqui
            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.NAO_CONFORMIDADE,
                entidadeId: comentario.naoConformidadeId,
                acao: "EXCLUIR_COMENTARIO",
                usuarioId: ator.id,
                antes: comentario,
            });
        });
    },
};
