import z from "zod";
import { TEXTO_CURTO } from "../../compartilhado/validacao/tetos.js";

// O envio é o arquivo cru, um por requisição (decisão de Matthew, 2026-12-04, no lugar do multipart do TRD §8.2): o
// corpo é o arquivo, e o nome original vem na URL
export const enviarAnexoQuerySchema = z.object({ nome: z.string().trim().min(1).max(TEXTO_CURTO) }).strict();

export type EnviarAnexoQuery = z.infer<typeof enviarAnexoQuerySchema>;

// A chave (o nome no disco) não sai: é detalhe do armazenamento
export const anexoRespostaSchema = z.object({
    id: z.uuid(),
    registroId: z.uuid(),
    nomeOriginal: z.string(),
    // Um dos quatro do TipoDeAnexo: só eles passam no envio
    tipoMime: z.string(),
    tamanhoBytes: z.number().int(),
    enviadoEm: z.date(),
    enviadoPor: z.object({ id: z.uuid(), nome: z.string() }),
});
