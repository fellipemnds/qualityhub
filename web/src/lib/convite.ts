// O link do convite que o ADMIN manda por fora (J11; sem e-mail no MVP): a T-02 com o token depois do #, que não vai
// para o servidor nem para os logs. O mesmo formato do criar-admin (src/modulos/usuario/criar-admin-terminal.ts)
export function linkDoConvite(origem: string, token: string): string {
    return `${origem.replace(/\/+$/, "")}/definir-senha#token=${encodeURIComponent(token)}`;
}
