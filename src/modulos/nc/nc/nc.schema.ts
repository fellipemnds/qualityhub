import { z } from "zod";
import { diaDeCalendario } from "../../../compartilhado/datas/dia-de-calendario.js";
import { hojeEmSaoPaulo } from "../../../compartilhado/datas/hoje-em-sao-paulo.js";
import { ClassificacaoNC } from "../../../compartilhado/entidades/classificacao-nc.js";
import { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import { OrigemNC } from "../../../compartilhado/entidades/origem-nc.js";
import { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { pessoaResumidaSchema } from "../../../compartilhado/pessoa/pessoa-resumida.js";
import { paginacaoCursorSchema } from "../../../compartilhado/registro/paginacao-cursor.js";
import { TEXTO_CURTO, TEXTO_LONGO } from "../../../compartilhado/validacao/tetos.js";
import { GrupoFechamento, RequisitoFechamento } from "./avaliar-fechamento.js";
import { EtapaNC } from "./calcular-etapa.js";

// Compara dias, não instantes (TRD §6, B11): o dia guardado é lido em UTC (meia-noite UTC do dia), e o "hoje" é o de São
// Paulo. Os dois no formato "AAAA-MM-DD", que ordena como texto
const naoNoFuturo = (data: Date) => data.toISOString().slice(0, 10) <= hojeEmSaoPaulo();
const MENSAGEM_FUTURO = "Data de detecção não pode ser no futuro";

// A base é a forma guardada no banco (datas já como Date); o rascunho é a entrada da API, com os dias em "AAAA-MM-DD"
export const ncBaseSchema = z.object({
    titulo: z.string().min(5).max(200),
    descricao: z.string().min(20).max(TEXTO_LONGO),
    requisitoViolado: z.string().min(1).max(TEXTO_CURTO),
    processoAfetado: z.string().min(1).max(TEXTO_CURTO),
    setorId: z.number().int().positive(),
    detectadoEm: z.date().refine(naoNoFuturo, MENSAGEM_FUTURO).nullish(),
    origem: z.enum(OrigemNC),
    cliente: z.string().max(TEXTO_CURTO).nullish(),
    riscosRevisados: z.string().min(1).max(TEXTO_LONGO).nullish(),
    mudancasSGQ: z.string().min(1).max(TEXTO_LONGO).nullish(),
});

export const ncRascunhoSchema = ncBaseSchema
    .partial()
    .extend({
        detectadoEm: diaDeCalendario().refine(naoNoFuturo, MENSAGEM_FUTURO).nullish(),
    })
    .strict();
// Na publicação e no fechamento a data é obrigatória: z.date() sem coerce recusa o null (B14)
export const ncPublicacaoSchema = ncBaseSchema.extend({
    detectadoEm: z.date().refine(naoNoFuturo, MENSAGEM_FUTURO),
});
export const ncFechamentoSchema = ncPublicacaoSchema.extend({
    riscosRevisados: z.string().min(1).max(TEXTO_LONGO),
    mudancasSGQ: z.string().min(1).max(TEXTO_LONGO),
});

export const ncFiltrosListagemSchema = z
    .object({
        estado: z.enum(EstadoRegistro).optional(),
        origem: z.enum(OrigemNC).optional(),
        de: diaDeCalendario().optional(),
        ate: diaDeCalendario().optional(),
        minhas: z.stringbool().optional(),
        classificacao: z.enum(ClassificacaoNC).optional(),
        // A etapa calculada (fluxo-app.md §4), no banco pela mesma regra (ONDE_DA_ETAPA, com a trava no teste)
        etapa: z.enum(EtapaNC).optional(),
        // Os filtros da T-04 (B4): a busca olha o título e o código; o vencido é a regra do indicador prazoVencido
        busca: z.string().trim().min(1).max(TEXTO_CURTO).optional(),
        setorId: z.coerce.number().int().positive().optional(),
        semAprovador: z.stringbool().optional(),
        vencido: z.stringbool().optional(),
        // Publicada e ainda não terminada (Aberta ou Em aprovação): a coluna Suas NCs da T-03 (3.5)
        emAndamento: z.stringbool().optional(),
        // Publicada e não cancelada (Aberta, Em aprovação ou Fechada): o recorte dos relatórios (C-5 5.4)
        publicada: z.stringbool().optional(),
    })
    .extend(paginacaoCursorSchema.shape);

// As contagens da T-04 (3.2): os filtros da lista, menos a visão (minhas, vencido) e a paginação, que a resposta varia
export const ncFiltrosContagemSchema = ncFiltrosListagemSchema.omit({
    minhas: true,
    vencido: true,
    cursor: true,
    limit: true,
});

// O agrupar por etapa (3.4): os filtros da lista com a visão, sem a paginação; uma contagem por etapa
export const ncFiltrosContagemPorEtapaSchema = ncFiltrosListagemSchema.omit({ cursor: true, limit: true });

export const ncContagensPorEtapaRespostaSchema = z.record(z.enum(EtapaNC), z.number().int());

export const ncContagensRespostaSchema = z.object({
    // As abas, com os filtros de agora: o "Mostrando X de Y" usa a da aba aberta
    visoes: z.object({ todas: z.number().int(), minhas: z.number().int(), vencidas: z.number().int() }),
    // A frase do topo, sem os filtros: "38 abertas · 3 com prazo vencido"
    abertas: z.number().int(),
    comPrazoVencido: z.number().int(),
});

export type NCBaseInput = z.infer<typeof ncBaseSchema>;
export type NCRascunhoInput = z.infer<typeof ncRascunhoSchema>;
export type NCPublicacaoInput = z.infer<typeof ncPublicacaoSchema>;
export type NCFechamentoInput = z.infer<typeof ncFechamentoSchema>;
export type NCFiltrosListagemInput = z.infer<typeof ncFiltrosListagemSchema>;
export type NCFiltrosContagemInput = z.infer<typeof ncFiltrosContagemSchema>;
export type NCFiltrosContagemPorEtapaInput = z.infer<typeof ncFiltrosContagemPorEtapaSchema>;

export const ncRespostaSchema = z.object({
    id: z.uuid(),
    criadoPorId: z.uuid(),
    tipo: z.enum(TipoRegistro),
    estado: z.enum(EstadoRegistro),
    codigo: z.string().nullable(),
    criadoEm: z.date(),
    atualizadoEm: z.date(),
    titulo: z.string().nullable(),
    descricao: z.string().nullable(),
    requisitoViolado: z.string().nullable(),
    processoAfetado: z.string().nullable(),
    cliente: z.string().nullable(),
    riscosRevisados: z.string().nullable(),
    mudancasSGQ: z.string().nullable(),
    setorId: z.number().int().nullable(),
    origem: z.enum(OrigemNC).nullable(),
    detectadoEm: diaDeCalendario().nullable(),
});

// A etapa e os indicadores (fluxo-app.md §4, calcularEtapa): na lista e no detalhe (T08)
const etapaEIndicadores = {
    etapa: z.enum(EtapaNC),
    indicadores: z.object({
        contencaoEmAndamento: z.boolean(),
        prazoVencido: z.boolean(),
        reaberta: z.boolean(),
    }),
};

// Na lista, também o setor com o nome (B39: só o ADMIN lista todos os setores) e os responsáveis, a coluna "Com quem"
export const ncItemDaListaSchema = ncRespostaSchema.extend({
    ...etapaEIndicadores,
    setor: z.object({ id: z.number().int(), nome: z.string() }).nullable(),
    responsaveis: z.array(pessoaResumidaSchema),
});

const filhoBasico = {
    id: z.uuid(),
    codigo: z.string().nullable(),
    estado: z.enum(EstadoRegistro),
    criadoEm: z.date(),
};

// O detalhe traz também o motivo da última reprovação (L7) e os filhos, com o que a T-06 mostra de cada um (T08)
export const ncDetalheRespostaSchema = ncRespostaSchema.extend({
    ultimoMotivoReprovacao: z.string().nullable(),
    ...etapaEIndicadores,
    filhos: z.object({
        classificacoes: z.array(z.object({ ...filhoBasico, valor: z.enum(ClassificacaoNC).nullable() })),
        contencoes: z.array(z.object({ ...filhoBasico, descricao: z.string().nullable() })),
        investigacoes: z.array(z.object({ ...filhoBasico, realProblema: z.string().nullable() })),
        acoesCorretivas: z.array(
            z.object({
                ...filhoBasico,
                descricao: z.string().nullable(),
                prazo: diaDeCalendario().nullable(),
                investigacaoId: z.uuid(),
                planoAprovado: z.boolean(),
            }),
        ),
        verificacoes: z.array(
            z.object({
                ...filhoBasico,
                prazo: diaDeCalendario().nullable(),
                acaoCorretivaId: z.uuid(),
                codigoDaAcao: z.string().nullable(),
            }),
        ),
    }),
});

// A lista da guarda de fechamento (RN-21), um item por requisito, atendido ou não, na ordem do avaliarFechamentoNC
export const checklistFechamentoRespostaSchema = z.array(
    z.object({
        requisito: z.enum(RequisitoFechamento),
        grupo: z.enum(GrupoFechamento),
        atendido: z.boolean(),
        mensagem: z.string(),
        pendentes: z.array(z.object({ id: z.uuid(), codigo: z.string().nullable() })),
    }),
);

// Uma linha do histórico da NC (B7): um registro da auditoria da NC ou de um filho. O código é o de hoje (o rascunho
// não tem), e a pessoa vai pelo nome. A rota devolve em páginas, do mais novo ao mais antigo
export const historicoNCItemSchema = z.object({
    id: z.uuid(),
    registradoEm: z.date(),
    acao: z.string(),
    tipo: z.enum(TipoRegistro),
    registroId: z.uuid(),
    codigo: z.string().nullable(),
    pessoa: pessoaResumidaSchema,
});
