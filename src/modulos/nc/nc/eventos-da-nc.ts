import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { ncRepository } from "./nc.repository.js";

// O que aconteceu na NC e nos filhos, pela auditoria (B7), do mais novo ao mais antigo: até limit + 1 linhas, para o
// paginar() saber se há próxima página. Só os filhos que existem: o rascunho excluído some com o registro, e a linha
// dele fica fora. O histórico e o feed leem por aqui
export async function eventosDaNC(cliente: ClientePrisma, ncId: string, pagina: { cursor?: string; limit: number }) {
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
    const linhas = await auditoriaRepository.listarDosRegistros(cliente, [...codigos.keys()], pagina);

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
