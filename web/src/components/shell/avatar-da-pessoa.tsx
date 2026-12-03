import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { iniciais } from "@/lib/pessoa";
import { cn } from "@/lib/utils";

// O Avatar · Pessoa do DESIGN.md: as iniciais do nome (a foto entra com a RN-53, depois)
export function AvatarDaPessoa({ nome, className }: { nome: string; className?: string }) {
    return (
        <Avatar className={cn("size-8", className)}>
            <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">{iniciais(nome)}</AvatarFallback>
        </Avatar>
    );
}
