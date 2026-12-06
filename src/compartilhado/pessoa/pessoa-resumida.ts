import { z } from "zod";

// A pessoa como aparece ao lado do que fez ou do que tem (6.7, RN-52 e RN-53): o nome completo, o apelido aprovado e a
// foto (a chave, como versão do endereço). Um select e um schema num lugar só, para os 7 lugares da API não divergirem.
// Os relatórios e a T-09 ficam só com o nome (RN-52)
export const SELECT_PESSOA_RESUMIDA = { id: true, nome: true, apelido: true, foto: true } as const;

export const pessoaResumidaSchema = z.object({
    id: z.uuid(),
    nome: z.string(),
    apelido: z.string().nullable(),
    foto: z.string().nullable(),
});
