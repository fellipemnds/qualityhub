import { type FormEvent, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useLogin } from "@/api/gerado";
import { Aviso } from "@/components/acesso/aviso";
import { CampoSenha } from "@/components/acesso/campo-senha";
import { TelaDeAcesso } from "@/components/acesso/tela-de-acesso";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// As mensagens da T-01 (ui-ux.md §7.7). A API não diz se foi o e-mail ou a senha: a tela também não
const MENSAGEM_DO_STATUS: Record<number, string> = {
    401: "E-mail ou senha incorretos.",
    429: "Muitas tentativas. Espere um minuto e tente de novo.",
};

// T-01 Login. Depois de entrar, volta para onde a pessoa estava (o ?de=, posto pela rota protegida), ou para o início
export function Login() {
    const navegar = useNavigate();
    const [parametros] = useSearchParams();
    const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [manterConectado, setManterConectado] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const entrar = useLogin();

    async function enviar(evento: FormEvent) {
        evento.preventDefault();
        setErro(null);
        try {
            // O cliente gerado não lança erro num 4xx: o status vem na resposta
            const resposta = await entrar.mutateAsync({ data: { email, senha, manterConectado } });
            if (resposta.status === 204) {
                const destino = parametros.get("de");
                // Só caminho interno: um ?de=https://outro-site não leva ninguém para fora
                await navegar(destino?.startsWith("/") && !destino.startsWith("//") ? destino : "/", { replace: true });
                return;
            }
            setErro(MENSAGEM_DO_STATUS[resposta.status] ?? "Não deu para entrar agora. Tente de novo.");
        } catch {
            setErro("O servidor não respondeu. Confira a internet e tente de novo.");
        }
        // O e-mail fica; só a senha é limpa (QH-9, aceite 2)
        setSenha("");
    }

    return (
        <TelaDeAcesso titulo="Entrar">
            <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
                {erro && <Aviso tipo="erro">{erro}</Aviso>}
                {!erro && aviso && <Aviso tipo="sucesso">{aviso}</Aviso>}
                <div className="flex flex-col gap-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="username"
                        required
                        autoFocus
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="senha">Senha</Label>
                    <CampoSenha
                        id="senha"
                        autoComplete="current-password"
                        required
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Checkbox
                        id="manter"
                        checked={manterConectado}
                        onCheckedChange={(marcado) => setManterConectado(marcado === true)}
                    />
                    <Label htmlFor="manter">Manter conectado</Label>
                </div>
                <Button type="submit" disabled={entrar.isPending || !email || !senha}>
                    {entrar.isPending ? "Entrando…" : "Entrar"}
                </Button>
                <p className="text-muted-foreground text-sm">
                    Esqueceu a senha? Peça um novo convite ao administrador.
                </p>
            </form>
        </TelaDeAcesso>
    );
}
