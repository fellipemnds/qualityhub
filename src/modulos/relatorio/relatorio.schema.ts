import z from "zod";
import { diaDeCalendario } from "../../compartilhado/datas/dia-de-calendario.js";
import { ClassificacaoNC } from "../../compartilhado/entidades/classificacao-nc.js";
import { EstadoRegistro } from "../../compartilhado/entidades/estados.js";
import { OrigemNC } from "../../compartilhado/entidades/origem-nc.js";
import { ResultadoVerificacao } from "../../compartilhado/entidades/resultado-verificacao.js";
import { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";

// O período de todo relatório, em dias de calendário com as duas pontas (spec C-5 §1). Fica em texto: o cálculo é por dia
// O piso de 1900 deixa a conta dos anos (e o período anterior) sempre com 4 dígitos no ano
const diaDoPeriodo = z.iso.date().refine((dia) => dia >= "1900-01-01", "A data precisa ser de 1900 em diante.");
export const periodoQuerySchema = z.object({ de: diaDoPeriodo.optional(), ate: diaDoPeriodo.optional() });
export type PeriodoQuery = z.infer<typeof periodoQuerySchema>;
const periodoSchema = z.object({ de: z.iso.date(), ate: z.iso.date() });

const ncsPorSetorEOrigemSchema = z.object({
    total: z.number().int(),
    porSetor: z.array(
        z.object({ setorId: z.number().int().nullable(), setor: z.string().nullable(), quantidade: z.number().int() }),
    ),
    porOrigem: z.array(z.object({ origem: z.enum(OrigemNC).nullable(), quantidade: z.number().int() })),
});

// RF-19 (1): as NCs detectadas no período, publicadas e não canceladas (o rascunho fica de fora, RN-10), por setor e
// por origem, e o mesmo no período anterior. O inicioDoHistorico é o dia da primeira (o atalho "Tudo" da régua)
export const ncsAbertasRespostaSchema = ncsPorSetorEOrigemSchema.extend({
    periodo: periodoSchema,
    inicioDoHistorico: z.iso.date().nullable(),
    anterior: ncsPorSetorEOrigemSchema.extend({ periodo: periodoSchema }),
});

const mediaSchema = { fechadas: z.number().int(), mediaDias: z.number().nullable() };

const porClassificacaoSchema = z.array(z.object({ classificacao: z.enum(ClassificacaoNC).nullable(), ...mediaSchema }));

// RF-19 (2): as NCs fechadas no período (o dia da aprovação do fechamento, em São Paulo) e a média de dias desde a
// detecção, no total, por classificação e mês a mês, também por classificação (todo mês do período, sem média quando não houve fechamento)
export const tempoFechamentoRespostaSchema = z.object({
    periodo: periodoSchema,
    inicioDoHistorico: z.iso.date().nullable(),
    ...mediaSchema,
    porClassificacao: porClassificacaoSchema,
    porMes: z.array(
        z.object({ mes: z.string().regex(/^\d{4}-\d{2}$/), ...mediaSchema, porClassificacao: porClassificacaoSchema }),
    ),
    anterior: z.object({ periodo: periodoSchema, ...mediaSchema }),
});

const eficaciaSchema = {
    verificacoes: z.number().int(),
    percentualEficaz: z.number().nullable(),
    ncsReabertas: z.number().int(),
};

// RF-19 (4): as verificações concluídas no período, por resultado, com a % de eficazes, e as NCs reabertas no período
export const eficaciaRespostaSchema = z.object({
    periodo: periodoSchema,
    inicioDoHistorico: z.iso.date().nullable(),
    ...eficaciaSchema,
    porResultado: z.array(z.object({ resultado: z.enum(ResultadoVerificacao), quantidade: z.number().int() })),
    anterior: z.object({ periodo: periodoSchema, ...eficaciaSchema }),
});

// RF-19 (3): as ações corretivas e as verificações com o prazo vencido, e com quem estão. Com teto, como as pendências:
// o cortada diz que a lista passou dele
export const atrasadosRespostaSchema = z.object({
    itens: z.array(
        z.object({
            registro: z.object({
                id: z.uuid(),
                tipo: z.enum(TipoRegistro),
                codigo: z.string().nullable(),
                estado: z.enum(EstadoRegistro),
            }),
            nc: z.object({ id: z.uuid(), codigo: z.string().nullable(), titulo: z.string().nullable() }),
            prazo: diaDeCalendario(),
            diasDeAtraso: z.number().int(),
            responsaveis: z.array(z.object({ id: z.uuid(), nome: z.string() })),
        }),
    ),
    cortada: z.boolean(),
});
