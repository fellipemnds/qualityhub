import type { ClientePrisma } from "../prisma/tipos.js";
import { registroRepository } from "../registro/registro.repository.js";
import { atribuicaoRepository } from "./atribuicao.repository.js";

// O filho nasce com o aprovador da NC, se ela já tiver um (B13, RN-46): sem isso, o colaborador fica travado na hora
// de enviar, e só APROVADOR/GERENTE pode destravar. Quem pode definir aprovador continua podendo trocá-lo depois.
// Menos quando ele já é responsável pelo filho (quem trabalha no item não o aprova, Q22) ou o criou (quem cria nunca
// aprova, RN-27: o filho gerado pelo PARCIALMENTE_EFICAZ tem o criador fora dos responsáveis).
// Chamar depois de gravar os colaboradores do filho
export async function herdarAprovadorDaNC(
    tx: ClientePrisma,
    naoConformidadeId: string,
    filhoId: string,
    atribuidoPorId: string,
) {
    const aprovadorDaNC = await atribuicaoRepository.buscarAprovador(tx, naoConformidadeId);
    if (aprovadorDaNC === null) return;
    const filho = await registroRepository.buscarPorId(tx, filhoId);
    const criou = filho?.criadoPorId === aprovadorDaNC.usuarioId;
    if (!criou && !(await atribuicaoRepository.ehColaborador(tx, filhoId, aprovadorDaNC.usuarioId))) {
        await atribuicaoRepository.inserirAtribuicao(tx, filhoId, aprovadorDaNC.usuarioId, atribuidoPorId, "APROVADOR");
    }
}
