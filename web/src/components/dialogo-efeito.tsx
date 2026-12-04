import { type FormEvent, useRef, useState } from "react";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type PedidoDeEfeito = {
    // "Concluir como Não eficaz?"
    titulo: string;
    // O que vai acontecer sozinho depois de confirmar
    texto: string;
    // O nome da ação no botão ("Finalizar execução", "Concluir"), nunca "OK"
    botao: string;
    // Vermelho só no que não se desfaz: o "Concluir como Não eficaz" (ui-ux.md §8.2, regra 4)
    destrutivo?: boolean;
    // O Finalizar execução pede em quantos dias a verificação vence
    pedeDias?: boolean;
    // Devolve se deu certo: deu, o diálogo fecha; não deu, fecha também, e o erro aparece no topo da página
    fazer: (dias?: number) => Promise<boolean>;
};

const DIAS_PADRAO = "30";

// O DialogoEfeito (ui-ux.md §8.2 e §10.2): a confirmação que explica um efeito automático, antes de finalizar a
// execução da ação (a verificação nasce) ou de concluir a verificação (o resultado decide o resto, J7). O foco começa
// nos dias, quando os pede; sem eles, no Voltar, como na confirmação simples
export function DialogoEfeito({ pedido, aoFechar }: { pedido: PedidoDeEfeito | null; aoFechar: () => void }) {
    const [dias, setDias] = useState(DIAS_PADRAO);
    const [enviando, setEnviando] = useState(false);
    const campo = useRef<HTMLInputElement>(null);
    const numero = Number(dias);
    const diasValidos = Number.isInteger(numero) && numero > 0;

    function fechar() {
        setDias(DIAS_PADRAO);
        aoFechar();
    }

    async function confirmar(evento: FormEvent) {
        evento.preventDefault();
        if (!pedido || (pedido.pedeDias && !diasValidos)) return;
        setEnviando(true);
        await pedido.fazer(pedido.pedeDias ? numero : undefined);
        setEnviando(false);
        fechar();
    }

    return (
        <AlertDialog open={pedido !== null} onOpenChange={(aberto) => !aberto && fechar()}>
            <AlertDialogContent
                onOpenAutoFocus={(evento) => {
                    if (!pedido?.pedeDias) return;
                    evento.preventDefault();
                    campo.current?.focus();
                }}
            >
                <form onSubmit={confirmar} className="flex flex-col gap-4">
                    <AlertDialogHeader>
                        <AlertDialogTitle>{pedido?.titulo}</AlertDialogTitle>
                        <AlertDialogDescription>{pedido?.texto}</AlertDialogDescription>
                    </AlertDialogHeader>
                    {pedido?.pedeDias && (
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="dias-para-verificar">Dias até a verificação</Label>
                            <Input
                                id="dias-para-verificar"
                                ref={campo}
                                type="number"
                                inputMode="numeric"
                                min={1}
                                step={1}
                                className="w-32"
                                value={dias}
                                onChange={(e) => setDias(e.target.value)}
                            />
                        </div>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel type="button">Voltar</AlertDialogCancel>
                        <Button
                            type="submit"
                            variant={pedido?.destrutivo ? "destructive" : "default"}
                            disabled={enviando || (pedido?.pedeDias && !diasValidos)}
                        >
                            {pedido?.botao}
                        </Button>
                    </AlertDialogFooter>
                </form>
            </AlertDialogContent>
        </AlertDialog>
    );
}
