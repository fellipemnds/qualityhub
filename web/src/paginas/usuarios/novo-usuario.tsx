import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useCriarUsuario } from "@/api/gerado";
import { CaixaDoConvite } from "@/components/caixa-do-convite";
import { CampoSetor } from "@/components/campo-setor";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InterruptoresDePapel, type Papel, useRecarregarUsuarios, VoltarParaALista } from "./comum";

// T-11 Novo usuário, no painel (ui-ux.md §7.13, item 4): nome, e-mail, setor e papéis; criada a pessoa, o convite
export function NovoUsuario() {
    const navegar = useNavigate();
    const criar = useCriarUsuario();
    const recarregar = useRecarregarUsuarios();
    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [setorId, setSetorId] = useState<number | null>(null);
    const [papeis, setPapeis] = useState<Papel[]>([]);
    const [erro, setErro] = useState<{ status: number; corpo: unknown } | null>(null);
    const [criado, setCriado] = useState<{ id: string; token: string } | null>(null);

    async function enviar(evento: FormEvent) {
        evento.preventDefault();
        setErro(null);
        try {
            const resposta = await criar.mutateAsync({
                // O setor vazio vai como 0: a API recusa e a lista diz "Setor: precisa ser pelo menos 1"
                data: { nome: nome.trim(), email: email.trim(), setorId: setorId ?? 0, papeis },
            });
            if (resposta.status === 201) {
                setCriado({ id: resposta.data.id, token: resposta.data.tokenConvite });
                await recarregar();
                return;
            }
            setErro({ status: resposta.status, corpo: resposta.data });
        } catch {
            setErro({ status: 0, corpo: null });
        }
    }

    if (criado) {
        return (
            <>
                <VoltarParaALista />
                <h2 className="text-2xl font-semibold">Pessoa criada</h2>
                <div className="mt-4">
                    <CaixaDoConvite nome={nome.trim()} token={criado.token} />
                </div>
                <div className="mt-4 flex gap-2">
                    <Button variant="outline" asChild>
                        <Link to={`/usuarios/${criado.id}`}>Ver a pessoa</Link>
                    </Button>
                    <Button variant="ghost" asChild>
                        <Link to="/usuarios">Pronto</Link>
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <VoltarParaALista />
            <h2 className="text-2xl font-semibold">Novo usuário</h2>
            <form onSubmit={enviar} className="mt-6 flex flex-col gap-5" noValidate>
                {erro && <ListaDoQueFalta status={erro.status} corpo={erro.corpo} />}
                <div className="flex flex-col gap-2">
                    <Label htmlFor="nome">Nome</Label>
                    <Input id="nome" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                        id="email"
                        type="email"
                        aria-describedby="email-ajuda"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <p id="email-ajuda" className="text-sm text-muted-foreground">
                        É o login da pessoa; depois não muda.
                    </p>
                </div>
                <CampoSetor valor={setorId} aoMudar={setSetorId} />
                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-sm font-medium">Papéis · escolha ao menos um</legend>
                    <InterruptoresDePapel
                        ligados={papeis}
                        aoMudar={(papel, ligado) =>
                            setPapeis((atuais) => (ligado ? [...atuais, papel] : atuais.filter((p) => p !== papel)))
                        }
                    />
                </fieldset>
                <div className="flex gap-2">
                    <Button type="submit" disabled={criar.isPending}>
                        Criar e gerar convite
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => void navegar("/usuarios")}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </>
    );
}
