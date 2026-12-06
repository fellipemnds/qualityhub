import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { iniciais, urlDaFoto } from "@/lib/pessoa";
import { cn } from "@/lib/utils";

type PessoaDoAvatar = { id?: string; nome: string; foto?: string | null };

// O Avatar · Pessoa do DESIGN.md: a foto (RN-53) e, sem ela ou se ela não carregar, as iniciais do nome completo.
// O alt fica vazio e as iniciais, fora do leitor de tela: o avatar está sempre ao lado do nome escrito, ou dentro de algo
// que já o diz (o botão "Menu de <nome>" não pode ter um texto, as iniciais, que o nome dele não traz; axe, C-8 8.3)
export function AvatarDaPessoa({ pessoa, className }: { pessoa: PessoaDoAvatar; className?: string }) {
    const foto = pessoa.id ? urlDaFoto({ id: pessoa.id, foto: pessoa.foto }) : undefined;
    return (
        <Avatar className={cn("size-8", className)}>
            {foto && <AvatarImage src={foto} alt="" />}
            <AvatarFallback aria-hidden className="bg-muted text-xs font-semibold text-foreground">
                {iniciais(pessoa.nome)}
            </AvatarFallback>
        </Avatar>
    );
}
