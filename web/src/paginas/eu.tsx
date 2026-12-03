import { ChevronRight, LogOut, MonitorSmartphone } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { ICONE_DA_TELA } from "@/components/shell/icones";
import { Button } from "@/components/ui/button";
import { destinosDoPapel } from "@/lib/destinos";
import { rotuloDosPapeis } from "@/lib/pessoa";
import { useEu, useSair } from "@/lib/sessao";

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <section className="mt-8">
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{titulo}</h2>
            <div className="divide-y rounded-lg border bg-card">{children}</div>
        </section>
    );
}

// T-13 Eu, mínima para a entrega (ui-ux.md §6.1, item 6): quem é, a Gestão que não coube na barra do celular e a
// sessão. A foto, o apelido, a Tela inicial e o Tema entram depois
export function Eu() {
    const eu = useEu();
    const { sair, sairDeTodos, pendente } = useSair();
    if (!eu) {
        return null;
    }
    // A Gestão: os destinos que não estão na barra do celular (ela mostra os dois primeiros). No computador, a doca
    // já mostra todos, então a seção só aparece no celular
    const gestao = destinosDoPapel(eu.papeis).slice(2);

    return (
        <>
            <h1 className="text-2xl font-semibold">{eu.nome}</h1>
            <div className="mt-4 flex items-center gap-4">
                <AvatarDaPessoa nome={eu.nome} className="size-14 text-base" />
                <dl className="text-sm">
                    <dt className="sr-only">E-mail</dt>
                    <dd>{eu.email}</dd>
                    <dt className="sr-only">Setor e papéis</dt>
                    <dd className="text-muted-foreground">
                        {eu.setor.nome} · {rotuloDosPapeis(eu.papeis)}
                    </dd>
                </dl>
            </div>

            {gestao.length > 0 && (
                <div className="md:hidden">
                    <Secao titulo="Gestão">
                        {gestao.map((destino) => {
                            const Icone = ICONE_DA_TELA[destino.tela];
                            return (
                                <Link
                                    key={destino.tela}
                                    to={destino.caminho}
                                    className="flex min-h-12 items-center gap-3 px-4 focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    <Icone className="size-4 text-muted-foreground" aria-hidden />
                                    <span className="flex-1">{destino.rotulo}</span>
                                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                                </Link>
                            );
                        })}
                    </Secao>
                </div>
            )}

            <Secao titulo="Sessão">
                <div className="flex flex-col gap-2 p-4 sm:flex-row">
                    <Button variant="outline" disabled={pendente} onClick={() => void sair()}>
                        <LogOut aria-hidden />
                        Sair
                    </Button>
                    <Button variant="outline" disabled={pendente} onClick={() => void sairDeTodos()}>
                        <MonitorSmartphone aria-hidden />
                        Sair de todos os aparelhos
                    </Button>
                </div>
            </Secao>
        </>
    );
}
