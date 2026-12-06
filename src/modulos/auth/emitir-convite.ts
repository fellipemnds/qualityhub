import crypto from "node:crypto";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import { usuarioRepository } from "../usuario/usuario.repository.js";
import { tokenAcessoRepository } from "./token-acesso.repository.js";

const HORA_MS = 60 * 60 * 1000;
// O primeiro acesso dá tempo de a pessoa ver o link; a redefinição, de quem já tem senha, vaza por menos tempo
// (plano-implementacao.md, C6; revisão de segurança de 2026-10-09)
const VALIDADE_DO_PRIMEIRO_ACESSO_MS = 72 * HORA_MS;
const VALIDADE_DA_REDEFINICAO_MS = 24 * HORA_MS;

// O único lugar que emite convite (F5): revoga os pendentes da pessoa e cria o novo, que sai em claro uma vez só (no
// banco, só o hash). Quem chama já travou a linha do usuário na mesma transação (o UPDATE condicional): dois convites ao
// mesmo tempo esperam um pelo outro, e o segundo já enxerga e revoga o do primeiro
export async function emitirConvite(tx: ClientePrisma, usuarioId: string) {
    await tokenAcessoRepository.revogarPendentes(tx, usuarioId);
    const validade = (await usuarioRepository.temSenha(tx, usuarioId))
        ? VALIDADE_DA_REDEFINICAO_MS
        : VALIDADE_DO_PRIMEIRO_ACESSO_MS;

    const token = crypto.randomBytes(32).toString("hex");
    const convite = await tokenAcessoRepository.criar(tx, {
        usuarioId,
        tipo: "CONVITE",
        tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
        expiraEm: new Date(Date.now() + validade),
    });

    return { token, convite };
}
