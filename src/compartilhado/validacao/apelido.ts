import { z } from "zod";

// O teto do apelido (RN-52): um nome de chamada, não uma frase
export const APELIDO = 40;

// O valor do apelido (M7, plano C-6 §2.4), no pedido da pessoa e no corpo da resposta do ADMIN. Recusa o caractere de
// controle (a quebra de linha, por exemplo) e a formatação invisível (o U+202E inverte o texto: o ADMIN aprovaria uma
// coisa e todo mundo veria outra)
export const apelidoSchema = z
    .object({
        apelido: z
            .string()
            .trim()
            .min(1)
            .max(APELIDO)
            .refine((apelido) => !/[\p{Cc}\p{Cf}]/u.test(apelido), "O apelido tem um caractere que não aparece."),
    })
    .strict();

export type ApelidoInput = z.infer<typeof apelidoSchema>;
