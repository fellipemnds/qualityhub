import z from "zod";
import { diaDeCalendario } from "../../compartilhado/datas/dia-de-calendario.js";
import { EstadoRegistro } from "../../compartilhado/entidades/estados.js";
import { OrigemNC } from "../../compartilhado/entidades/origem-nc.js";
import { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";

// RF-19 (1): as NCs abertas (aberta ou em aprovação; o rascunho fica de fora, RN-10), por setor e por origem
export const ncsAbertasRespostaSchema = z.object({
    total: z.number().int(),
    porSetor: z.array(
        z.object({ setorId: z.number().int().nullable(), setor: z.string().nullable(), quantidade: z.number().int() }),
    ),
    porOrigem: z.array(z.object({ origem: z.enum(OrigemNC).nullable(), quantidade: z.number().int() })),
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
