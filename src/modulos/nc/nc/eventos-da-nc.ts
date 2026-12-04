import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { NaoEncontradoError } from "../../../compartilhado/errors/errors.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { ncRepository } from "./nc.repository.js";

// O que aconteceu na NC e nos filhos, pela auditoria (B7), do mais novo ao mais antigo: até limit + 1 linhas, para o
// paginar() saber se há próxima página. Só os filhos que existem: o rascunho excluído some com o registro, e a linha
// dele fica fora. O histórico e o feed leem por aqui
// Com o item (a NC ou um filho dela), só os eventos dele; um item de fora da NC responde como inexistente
export async function eventosDaNC(
    cliente: ClientePrisma,
    ncId: string,
    pagina: { cursor?: string; limit: number },
    item?: string,
) {
    const nc = await ncRepository.buscarComFilhos(cliente, ncId);
    const filhos = [
        ...nc.classificacoes,
        ...nc.contencoes,
        ...nc.investigacoes,
        ...nc.acoesCorretivas,
        ...nc.acoesCorretivas.flatMap((acao) => acao.verificacoes),
    ];
    const codigos = new Map<string, string | null>([
        [nc.id, nc.registro.codigo],
        ...filhos.map((f): [string, string | null] => [f.id, f.registro.codigo]),
    ]);
    if (item !== undefined && !codigos.has(item)) {
        throw new NaoEncontradoError("Item não encontrado nesta NC.");
    }
    const ids = item === undefined ? [...codigos.keys()] : [item];
    const linhas = await auditoriaRepository.listarDosRegistros(cliente, ids, pagina);

    return linhas.map((linha) => ({
        id: linha.id,
        registradoEm: linha.registradoEm,
        acao: linha.acao,
        tipo: linha.entidade as TipoRegistro,
        registroId: linha.entidadeId,
        codigo: codigos.get(linha.entidadeId) ?? null,
        pessoa: linha.usuario.nome,
    }));
}
