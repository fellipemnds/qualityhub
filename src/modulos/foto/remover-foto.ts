import { auditoriaRepository } from "../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../compartilhado/auditoria/entidades-auditadas.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import { usuarioRepository } from "../usuario/usuario.repository.js";

// Tira a foto da pessoa dentro da transação de quem chama (a própria pessoa, o ADMIN ou o inativar) e devolve a chave
// do arquivo, para quem chama apagar DEPOIS do commit: se o apagar falhar, sobra um arquivo sem dono (a limpeza da 9.1
// o leva), nunca um registro sem arquivo. Sem foto, null e nada na auditoria. Quem chama já travou a pessoa
export async function removerFotoNaTransacao(tx: ClientePrisma, usuarioId: string, autorId: string) {
    const atual = await usuarioRepository.buscarFoto(tx, usuarioId);
    if (atual?.foto == null) return null;

    await usuarioRepository.gravarFoto(tx, usuarioId, null);
    await auditoriaRepository.registrar(tx, {
        entidade: EntidadeAuditada.USUARIO,
        entidadeId: usuarioId,
        acao: "REMOVER_FOTO",
        usuarioId: autorId,
        antes: undefined,
        depois: undefined,
    });
    return atual.foto;
}
