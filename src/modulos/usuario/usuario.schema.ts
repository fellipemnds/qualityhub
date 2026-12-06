import { z } from "zod";
import { EstadoRegistro } from "../../compartilhado/entidades/estados.js";
import { Papel } from "../../compartilhado/entidades/papeis.js";
import { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import { pessoaResumidaSchema } from "../../compartilhado/pessoa/pessoa-resumida.js";
import { paginacaoCursorSchema } from "../../compartilhado/registro/paginacao-cursor.js";
import { EMAIL, TEXTO_CURTO } from "../../compartilhado/validacao/tetos.js";

export const criarUsuarioSchema = z
    .object({
        nome: z.string().min(1).max(TEXTO_CURTO),
        email: z.email().max(EMAIL),
        papeis: z.array(z.enum(Papel)).min(1).max(Object.keys(Papel).length),
        setorId: z.number().int().positive(),
    })
    .strict();

// O ADMIN corrige o nome e o setor. O e-mail fica de fora: é o login da pessoa
export const editarUsuarioSchema = z
    .object({
        nome: z.string().min(1).max(TEXTO_CURTO).optional(),
        setorId: z.number().int().positive().optional(),
    })
    .strict();

// As pessoas que os papéis de negócio escolhem (painel de atribuições, @ do feed). A busca é só no nome: no e-mail,
// quem não é ADMIN descobriria o e-mail dos outros tentando letra por letra (E3)
export const pessoaFiltrosListagemSchema = z
    .object({
        busca: z.string().trim().max(TEXTO_CURTO).optional(),
        papel: z.enum(Papel).optional(),
        // Só quem o @ do comentário pode mencionar: quem comenta (spec C-4, D-6). O visualizador fica de fora: ele não
        // tem a tela de Pendências, e a menção nunca chegaria (Matthew, 2026-12-05)
        mencionavel: z.stringbool().optional(),
    })
    .extend(paginacaoCursorSchema.shape);

// Só o que identifica a pessoa na tela: e-mail e papéis ficam com o ADMIN (E3)
export const pessoaRespostaSchema = pessoaResumidaSchema.extend({
    setor: z.object({ id: z.number().int(), nome: z.string() }),
});

export const papelSchema = z.object({ papel: z.enum(Papel) }).strict();

export const papelDoUsuarioParamsSchema = z.object({
    id: z.uuid(),
    papel: z.enum(Papel),
});

export const buscarUsuarioIdSchema = z.object({
    id: z.uuid(),
});

// O que sai ao criar: o id e o convite, nada do usuário gravado. O token do convite é uma credencial (quem o tiver
// define a senha): sai só aqui, uma vez, para o ADMIN mandar o link; no banco fica só o hash dele
// O convite gerado de novo: o token (uma vez só) e até quando vale. A data ordena dois convites seguidos: o que vale é o
// de expiração mais tarde
export const conviteRespostaSchema = z.object({
    tokenConvite: z.string(),
    expiraEm: z.date(),
});

export const usuarioCriadoRespostaSchema = z.object({
    id: z.uuid(),
    tokenConvite: z.string(),
});

// A busca procura no nome e no e-mail, sem diferenciar maiúscula, e vazia acha todos (o campo da tela pode ir em branco);
// sem situação, vêm ativos e inativos
export const usuarioFiltrosListagemSchema = z
    .object({
        busca: z.string().trim().max(TEXTO_CURTO).optional(),
        situacao: z.enum(["ATIVO", "INATIVO"]).optional(),
        // As pessoas de um setor, no painel da T-12 (decisão (m))
        setorId: z.coerce.number().int().positive().optional(),
        // Só as pessoas ativas com um pedido de apelido à espera (a T-09, "2 pedidos de apelido")
        comPedidoDeApelido: z.stringbool().optional(),
    })
    .extend(paginacaoCursorSchema.shape);

// O que o ADMIN vê de cada usuário, na lista e no detalhe: a lista do que pode sair. Nunca a senha nem as datas da
// sessão, mesmo que a consulta passe a trazê-las
export const usuarioRespostaSchema = z.object({
    id: z.uuid(),
    nome: z.string(),
    email: z.string(),
    setor: z.object({ id: z.number().int(), nome: z.string() }),
    papeis: z.array(z.enum(Papel)),
    criadoEm: z.date(),
    desativadoEm: z.date().nullable(),
    // O apelido aprovado, o pedido à espera ("Pede: Bel", na T-09) e a foto (a chave, como versão: plano C-6 §2.3)
    apelido: z.string().nullable(),
    apelidoPedido: z.string().nullable(),
    foto: z.string().nullable(),
});

export type CriarUsuarioInput = z.infer<typeof criarUsuarioSchema>;
export type PessoaFiltrosListagemInput = z.infer<typeof pessoaFiltrosListagemSchema>;
export type PapelInput = z.infer<typeof papelSchema>;
export type EditarUsuarioInput = z.infer<typeof editarUsuarioSchema>;
export type UsuarioFiltrosListagemInput = z.infer<typeof usuarioFiltrosListagemSchema>;

// Um item do "Em andamento com ela" (T-09): o que a pessoa aprova e ainda está aberto, a mesma lista que a RN-43 mostra
// ao recusar a saída dela
export const itemEmAndamentoSchema = z.object({
    id: z.uuid(),
    codigo: z.string().nullable(),
    tipo: z.enum(TipoRegistro),
    estado: z.enum(EstadoRegistro),
});
