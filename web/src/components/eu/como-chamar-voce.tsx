import { useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import {
    type BuscarEu200,
    cancelarPedidoDeApelido,
    getBuscarEuQueryKey,
    pedirApelido,
    voltarAoNome,
} from "@/api/gerado";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAcao } from "@/lib/acao";

// O tamanho do apelido no servidor (validacao/apelido.ts)
const APELIDO = 40;

// Como chamar você (RN-52, ui-ux.md §6.1 item 6): o apelido aprovado, o pedido pendente e o pedido novo. Voltar ao nome
// não pede aprovação (resposta 3 do c6-plano)
export function ComoChamarVoce({ eu }: { eu: BuscarEu200 }) {
    const cache = useQueryClient();
    const [apelido, setApelido] = useState("");
    const { recusa, executar } = useAcao(() => cache.invalidateQueries({ queryKey: getBuscarEuQueryKey() }));
    const [pendente, setPendente] = useState(false);

    async function agir(chamada: Parameters<typeof executar>[0], depois?: () => void) {
        setPendente(true);
        if (await executar(chamada)) depois?.();
        setPendente(false);
    }

    function pedir(evento: FormEvent) {
        evento.preventDefault();
        void agir(
            () => pedirApelido({ apelido: apelido.trim() }),
            () => setApelido(""),
        );
    }

    return (
        <div className="flex flex-col gap-4 p-4">
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} rotulos={{ apelido: "Apelido" }} />}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                    {eu.apelido ? (
                        <>
                            Chamam você de <strong className="font-semibold">{eu.apelido}</strong>.
                        </>
                    ) : (
                        "Chamam você pelo nome."
                    )}
                </p>
                {eu.apelido && (
                    <Button type="button" variant="outline" disabled={pendente} onClick={() => void agir(voltarAoNome)}>
                        Voltar ao nome
                    </Button>
                )}
            </div>

            {eu.apelidoPedido ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 text-sm">
                    <p>
                        Você pediu o apelido <strong className="font-semibold">{eu.apelidoPedido}</strong>. Um
                        administrador vai responder.
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pendente}
                        onClick={() => void agir(cancelarPedidoDeApelido)}
                    >
                        Cancelar o pedido
                    </Button>
                </div>
            ) : (
                <form className="flex flex-col gap-2" onSubmit={pedir}>
                    <Label htmlFor="apelido">{eu.apelido ? "Pedir outro apelido" : "Pedir um apelido"}</Label>
                    <div className="flex gap-2">
                        <Input
                            id="apelido"
                            value={apelido}
                            maxLength={APELIDO}
                            autoComplete="nickname"
                            onChange={(evento) => setApelido(evento.target.value)}
                        />
                        <Button type="submit" disabled={pendente || apelido.trim() === ""}>
                            Pedir
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Um administrador aprova antes de o apelido aparecer. Nos relatórios, fica o nome completo.
                    </p>
                </form>
            )}
        </div>
    );
}
