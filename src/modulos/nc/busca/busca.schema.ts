import z from "zod";
import { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { TEXTO_CURTO } from "../../../compartilhado/validacao/tetos.js";

// A busca por código (esquema §6): alimenta o # do comentário. Sem q, os itens mais novos
export const buscaQuerySchema = z.object({ q: z.string().trim().max(TEXTO_CURTO).optional() });

export type BuscaQuery = z.infer<typeof buscaQuerySchema>;

export const buscaRespostaSchema = z.object({
    itens: z.array(
        z.object({
            id: z.uuid(),
            tipo: z.enum(TipoRegistro),
            codigo: z.string().nullable(),
            // O texto principal do item (o título da NC, a descrição da ação), para a sugestão dizer do que se trata
            texto: z.string().nullable(),
        }),
    ),
});
