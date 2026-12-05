import { hojeEmSaoPaulo } from "../../compartilhado/datas/hoje-em-sao-paulo.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import type { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import { SemPermissaoError } from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { portoesPorTipo } from "../../compartilhado/registro/portoes.js";
import { telaInicial } from "../auth/tela-inicial.js";
import { EtapaNC } from "../nc/nc/calcular-etapa.js";
import { resumoDaNC } from "../nc/nc/resumo-da-nc.js";
import { pendenciaRepository } from "./pendencia.repository.js";
import type { TipoPendencia } from "./pendencia.schema.js";
import { situacaoDoPrazo } from "./situacao-do-prazo.js";

export const TETO_PENDENCIAS = 200;

// Os tipos que passam por aprovação: a Verificação conclui direto e nunca entra na triagem
const TIPOS_COM_APROVACAO = (Object.keys(portoesPorTipo) as TipoRegistro[]).filter(
    (tipo) => portoesPorTipo[tipo].length > 0,
);

type Item = Awaited<ReturnType<typeof pendenciaRepository.rascunhos>>[number];
const comTipo = (tipo: TipoPendencia, itens: Item[]) => itens.map((item) => ({ tipo, ...item, motivo: null }));

export const pendenciaService = {
    // As pendências da pessoa (esquema-backend §4.4), na ordem de urgência. Cada consulta lê um a mais que o teto: se
    // a soma passar dele, a lista sai cortada e diz isso
    async listar(ator: Ator) {
        if (!telaInicial(ator.papeis, null).telasIniciais.includes("PENDENCIAS")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para ver pendências.");
        }

        const leitura = TETO_PENDENCIAS + 1;
        const [aprovar, abertos, rascunhos, triagem, executar, verificar, ncsAbertas, acaoSeguinte, mencionado] =
            await Promise.all([
                pendenciaRepository.aprovar(prisma, ator.id, leitura),
                pendenciaRepository.abertosComUltimaDecisao(prisma, ator.id),
                pendenciaRepository.rascunhos(prisma, ator.id, leitura),
                // A triagem é de quem pode definir o aprovador (APROVADOR, GERENTE)
                temPapel(ator, "DEFINIR_APROVADOR")
                    ? pendenciaRepository.semAprovador(prisma, TIPOS_COM_APROVACAO, leitura)
                    : [],
                pendenciaRepository.executar(prisma, ator.id, leitura),
                pendenciaRepository.verificar(prisma, ator.id, leitura),
                pendenciaRepository.ncsAbertasComFilhos(prisma, ator.id),
                // A ação seguinte é dos responsáveis pela ação anterior que criam rascunho, ou de todas, para o gerente
                ator.papeis.includes("GERENTE")
                    ? pendenciaRepository.acaoSeguinte(prisma, null, leitura)
                    : temPapel(ator, "GERENCIAR_RASCUNHO")
                      ? pendenciaRepository.acaoSeguinte(prisma, ator.id, leitura)
                      : [],
                pendenciaRepository.mencionado(prisma, ator.id, leitura),
            ]);
        const hoje = hojeEmSaoPaulo();

        // Submeter para fechamento: a NC com a etapa "Pronta para fechamento", a mesma regra da lista de NCs (o grupo
        // dos filhos da guarda, §4.3)
        const prontas = ncsAbertas
            .filter((nc) => resumoDaNC(nc, hoje).etapa === EtapaNC.PRONTA_PARA_FECHAMENTO)
            .map((nc) => {
                const { id, tipo, codigo, estado, atualizadoEm, atribuicoes } = nc.registro;
                return {
                    registro: { id, tipo, codigo, estado },
                    nc: { id, codigo, titulo: nc.titulo },
                    prazo: null,
                    texto: nc.titulo,
                    atualizadoEm,
                    responsaveis: atribuicoes.map((a) => a.usuario),
                };
            });

        // Corrigir: a última decisão do item é uma reprovação
        const corrigir = abertos
            .filter((item) => item.ultimaDecisao?.decisao === "REPROVADO")
            .map(({ ultimaDecisao, ...item }) => ({
                tipo: "CORRIGIR" as const,
                ...item,
                motivo: ultimaDecisao?.motivo ?? null,
            }));

        const itens = [
            ...comTipo("APROVAR", aprovar),
            ...corrigir,
            ...comTipo("CRIAR_ACAO_SEGUINTE", acaoSeguinte),
            ...comTipo("CONTINUAR_RASCUNHO", rascunhos),
            ...comTipo("TRIAGEM", triagem),
            ...comTipo("EXECUTAR", executar),
            ...comTipo("VERIFICAR", verificar),
            ...comTipo("SUBMETER_FECHAMENTO", prontas),
            ...comTipo("MENCIONADO", mencionado),
        ].map((item) => ({ ...item, situacaoDoPrazo: situacaoDoPrazo(item.prazo, hoje) }));

        return { itens: itens.slice(0, TETO_PENDENCIAS), cortada: itens.length > TETO_PENDENCIAS };
    },
};
