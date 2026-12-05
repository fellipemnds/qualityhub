import type { ClientePrisma } from "../prisma/tipos.js";
import { registroRepository } from "../registro/registro.repository.js";
import { atribuicaoRepository } from "./atribuicao.repository.js";

// O filho nasce com o aprovador da NC, se ela já tiver um (B13, RN-46): sem isso, o colaborador fica travado na hora
// de enviar, e só APROVADOR/GERENTE pode destravar. Quem pode definir aprovador continua podendo trocá-lo depois.
// Chamar depois de gravar os colaboradores do filho
export async function herdarAprovadorDaNC(
    tx: ClientePrisma,
    naoConformidadeId: string,
    filhoId: string,
    atribuidoPorId: string,
) {
    return herdarAprovadorDe(tx, naoConformidadeId, filhoId, atribuidoPorId);
}

// O aprovador de outro item (a NC, ou a ação anterior na ação seguinte) passa para o filho. Menos quando ele está
// inativo, já é responsável pelo filho (quem trabalha no item não o aprova, Q22) ou o criou (quem cria nunca aprova,
// RN-27). Devolve se passou. Chamar depois de gravar os colaboradores do filho
export async function herdarAprovadorDe(tx: ClientePrisma, origemId: string, filhoId: string, atribuidoPorId: string) {
    const aprovador = await atribuicaoRepository.buscarAprovadorAtivo(tx, origemId);
    if (aprovador === null) return false;
    const filho = await registroRepository.buscarPorId(tx, filhoId);
    if (filho?.criadoPorId === aprovador.usuarioId) return false;
    if (await atribuicaoRepository.ehColaborador(tx, filhoId, aprovador.usuarioId)) return false;
    await atribuicaoRepository.inserirAtribuicao(tx, filhoId, aprovador.usuarioId, atribuidoPorId, "APROVADOR");
    return true;
}
