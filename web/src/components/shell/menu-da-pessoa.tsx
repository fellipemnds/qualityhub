import { ChevronUp, Keyboard, LogOut, MonitorSmartphone, UserRound } from "lucide-react";
import { Link } from "react-router";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { useTeclado } from "@/components/shell/teclado";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { nomeDeChamada, rotuloDosPapeis } from "@/lib/pessoa";
import { useEu, useSair } from "@/lib/sessao";

// O Shell/Menu da pessoa (ui-ux.md §6.1, item 4): no fim da doca, abre para cima: quem é, Minha conta, os Atalhos de
// teclado e as duas saídas. A Tela inicial e a assinatura da empresa entram depois
export function MenuDaPessoa() {
    const eu = useEu();
    const { abrirAtalhos } = useTeclado();
    const { sair, sairDeTodos, pendente } = useSair();
    if (!eu) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="flex min-h-11 items-center gap-1 rounded-full px-1.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
                {/* O nome pelo conteúdo, não pelo aria-label: as iniciais do avatar são texto visível que o rótulo não traz */}
                <span className="sr-only">Menu de {nomeDeChamada(eu)}</span>
                <AvatarDaPessoa pessoa={eu} />
                <ChevronUp className="size-4 text-muted-foreground" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end" sideOffset={12} className="w-64">
                <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
                    <span className="font-semibold text-foreground">{nomeDeChamada(eu)}</span>
                    <span className="text-muted-foreground">
                        {eu.setor.nome} · {rotuloDosPapeis(eu.papeis)}
                    </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link to="/eu">
                        <UserRound aria-hidden />
                        Minha conta
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={abrirAtalhos}>
                    <Keyboard aria-hidden />
                    Atalhos de teclado
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={pendente} onSelect={() => void sair()}>
                    <LogOut aria-hidden />
                    Sair
                </DropdownMenuItem>
                <DropdownMenuItem disabled={pendente} onSelect={() => void sairDeTodos()}>
                    <MonitorSmartphone aria-hidden />
                    Sair de todos os aparelhos
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
