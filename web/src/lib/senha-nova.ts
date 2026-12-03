// A regra da senha nova na T-02 (ui-ux.md §7.8), a mesma do backend (definirSenhaSchema): 12 caracteres ou mais e no
// máximo 72 bytes (o bcrypt só usa os primeiros 72; letra com acento ocupa 2). A repetição só a tela confere.
// Devolve a mensagem do problema, ou null se está tudo certo
export function problemaDaSenhaNova(senha: string, repeticao: string): string | null {
    if (senha.length < 12) {
        return "A senha precisa de pelo menos 12 caracteres.";
    }
    if (new TextEncoder().encode(senha).length > 72) {
        return "Senha longa demais.";
    }
    if (senha !== repeticao) {
        return "As duas senhas não são iguais.";
    }
    return null;
}
