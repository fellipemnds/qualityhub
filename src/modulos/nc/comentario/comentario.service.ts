import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import { comentarioRepository, violouChaveEstrangeira } from "./comentario.repository.js";
import type { ComentarInput } from "./comentario.schema.js";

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
};
