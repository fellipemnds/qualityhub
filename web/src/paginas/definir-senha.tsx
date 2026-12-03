import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { useDefinirSenha } from "@/api/gerado";
import { Aviso } from "@/components/acesso/aviso";
import { CampoSenha } from "@/components/acesso/campo-senha";
import { TelaDeAcesso } from "@/components/acesso/tela-de-acesso";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { problemaDaSenhaNova } from "@/lib/senha-nova";

const LINK_NAO_VALE = "Este link não vale mais. Peça um novo convite ao administrador.";

// O token vem depois do # do link do convite (#token=...): o que vem depois do # não vai para o servidor nem para os
// logs de quem estiver no caminho
function tokenDoLink() {
    return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

// T-02 Definir senha (ui-ux.md §7.8). Não mostra o nome nem o e-mail: só quem tem o link chega aqui
export function DefinirSenha() {
    const navegar = useNavigate();
    const [token] = useState(tokenDoLink);
    const [senha, setSenha] = useState("");
    const [repeticao, setRepeticao] = useState("");
    const [erro, setErro] = useState<string | null>(token ? null : LINK_NAO_VALE);
    const definir = useDefinirSenha();

    async function enviar(evento: FormEvent) {
        evento.preventDefault();
        const problema = problemaDaSenhaNova(senha, repeticao);
        if (problema) {
            setErro(problema);
            return;
        }
        setErro(null);
        try {
            const resposta = await definir.mutateAsync({ data: { token, senha } });
            if (resposta.status === 204) {
                // Tira o token do endereço antes de sair: ele não serve mais e não deve ficar no histórico
                window.history.replaceState(null, "", window.location.pathname);
                await navegar("/login", { replace: true, state: { aviso: "Senha definida. Entre com o seu e-mail." } });
                return;
            }
            setErro(resposta.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo." : LINK_NAO_VALE);
        } catch {
            setErro("O servidor não respondeu. Confira a internet e tente de novo.");
        }
    }

    return (
        <TelaDeAcesso titulo="Crie a sua senha" subtitulo="Ela vale para entrar no sistema daqui em diante.">
            <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
                {erro && <Aviso tipo="erro">{erro}</Aviso>}
                <div className="flex flex-col gap-2">
                    <Label htmlFor="senha">Nova senha</Label>
                    <CampoSenha
                        id="senha"
                        autoComplete="new-password"
                        aria-describedby="regra-senha"
                        autoFocus
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                    />
                    <p id="regra-senha" className="text-muted-foreground text-xs">
                        Mínimo de 12 caracteres
                    </p>
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="repeticao">Repita a senha</Label>
                    <CampoSenha
                        id="repeticao"
                        autoComplete="new-password"
                        value={repeticao}
                        onChange={(e) => setRepeticao(e.target.value)}
                    />
                </div>
                <Button type="submit" disabled={definir.isPending || !token}>
                    {definir.isPending ? "Definindo…" : "Definir senha"}
                </Button>
            </form>
        </TelaDeAcesso>
    );
}
