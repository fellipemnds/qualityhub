import type { HistoricoNC200ItensDaPaginaItem } from "@/api/gerado";
import { GRUPOS } from "@/lib/itens-da-nc";
import { nomeDeChamada } from "@/lib/pessoa";
import { ROTULO } from "@/lib/rotulos";

// O que a auditoria grava, como a tela conta (B7). Ação fora da lista aparece com o nome técnico: acrescente-a
const FEZ: Record<string, string> = {
    CRIAR_RASCUNHO: "criou o rascunho",
    EDITAR: "editou",
    EXCLUIR_RASCUNHO: "excluiu o rascunho",
    PUBLICAR: "publicou",
    SUBMETER: "enviou para aprovação",
    RETIRAR_DA_APROVACAO: "retirou da aprovação",
    APROVADO: "aprovou",
    REPROVADO: "reprovou",
    CANCELAR: "cancelou",
    REABRIR: "reabriu",
    FINALIZAR_EXECUCAO: "finalizou a execução",
    GERAR_VERIFICACAO: "gerou a verificação",
    CONCLUIR: "concluiu",
    ADICIONAR_COLABORADORES: "adicionou responsáveis",
    REMOVER_COLABORADORES: "removeu um responsável",
    DEFINIR_APROVADOR: "definiu o aprovador",
    ADICIONAR_ANEXO: "anexou um arquivo",
    REMOVER_ANEXO: "removeu um anexo",
    EXCLUIR_COMENTARIO: "excluiu um comentário",
};

const QUANDO = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
});

// Uma linha do histórico: quando, quem fez o quê, e em qual item (com o endereço dele; a própria NC não tem)
export function linhaDoHistorico(linha: HistoricoNC200ItensDaPaginaItem) {
    const grupo = GRUPOS.find((g) => g.tipo === linha.tipo);
    return {
        quando: QUANDO.format(new Date(linha.registradoEm)),
        frase: `${nomeDeChamada(linha.pessoa)} ${FEZ[linha.acao] ?? linha.acao}`,
        item: `${linha.codigo ?? "Rascunho"} · ${ROTULO.tipo[linha.tipo]}`,
        caminho: grupo ? `${grupo.caminho}/${linha.registroId}` : null,
    };
}
