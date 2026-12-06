import z from "zod";
import { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { TEXTO_CURTO } from "../../../compartilhado/validacao/tetos.js";

// A busca (esquema §6): alimenta o # do comentário e a busca da doca e do Ctrl K (C-8). Procura no código e no texto
// principal de cada tipo; o tipo limita os itens. Sem q, os itens mais novos
export const buscaQuerySchema = z.object({
    q: z.string().trim().max(TEXTO_CURTO).optional(),
    tipo: z.enum(TipoRegistro).optional(),
});

export type BuscaQuery = z.infer<typeof buscaQuerySchema>;

export const buscaRespostaSchema = z.object({
    itens: z.array(
        z.object({
            id: z.uuid(),
            tipo: z.enum(TipoRegistro),
            codigo: z.string().nullable(),
            // O texto principal do item (o título da NC, a descrição da ação), para a sugestão dizer do que se trata
            texto: z.string().nullable(),
            estado: z.enum(EstadoRegistro),
            nc: z.object({ id: z.uuid(), codigo: z.string().nullable() }),
        }),
    ),
    // Quantos itens a busca acha de cada tipo, sem o filtro do tipo: as pílulas da janela de busca. Tipo sem item não vem
    contagens: z.partialRecord(z.enum(TipoRegistro), z.number().int()),
});
