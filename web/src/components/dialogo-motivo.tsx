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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type PedidoDeMotivo = {
    // "Cancelar a NC-2026-0042?"
    titulo: string;
    // O efeito, numa frase
    texto: string;
    // O nome da ação no botão ("Cancelar a NC", "Reprovar"), nunca "OK"
    botao: string;
    // Vermelho só no que não se desfaz (ui-ux.md §8.2, regra 4)
    destrutivo?: boolean;
    // Devolve se deu certo: deu, o diálogo fecha; não deu, fica aberto com o motivo (o erro aparece na tela)
    fazer: (motivo: string) => Promise<boolean>;
};

// O DialogoMotivo (ui-ux.md §8.2): reprovar, cancelar e reabrir pedem o motivo, obrigatório e até 5.000 caracteres
// (motivo.schema.ts). O foco começa no campo, nunca no botão
export function DialogoMotivo({ pedido, aoFechar }: { pedido: PedidoDeMotivo | null; aoFechar: () => void }) {
    const [motivo, setMotivo] = useState("");
    const [enviando, setEnviando] = useState(false);
    const campo = useRef<HTMLTextAreaElement>(null);
    const vazio = motivo.trim() === "";

    async function confirmar(evento: FormEvent) {
        evento.preventDefault();
        if (!pedido || vazio) return;
        setEnviando(true);
        const deu = await pedido.fazer(motivo.trim());
        setEnviando(false);
        if (deu) {
            setMotivo("");
            aoFechar();
        }
    }

    return (
        <AlertDialog
            open={pedido !== null}
            onOpenChange={(aberto) => {
                if (!aberto) {
                    setMotivo("");
                    aoFechar();
                }
            }}
        >
            <AlertDialogContent
                // O AlertDialog põe o foco no Voltar; aqui ele começa no Motivo (ui-ux.md §8.2, regra 5)
                onOpenAutoFocus={(evento) => {
                    evento.preventDefault();
                    campo.current?.focus();
                }}
            >
                <form onSubmit={confirmar} className="flex flex-col gap-4">
                    <AlertDialogHeader>
                        <AlertDialogTitle>{pedido?.titulo}</AlertDialogTitle>
                        <AlertDialogDescription>{pedido?.texto}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="motivo">Motivo</Label>
                        <Textarea
                            id="motivo"
                            ref={campo}
                            rows={4}
                            maxLength={5000}
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel type="button">Voltar</AlertDialogCancel>
                        <Button
                            type="submit"
                            variant={pedido?.destrutivo ? "destructive" : "default"}
                            disabled={vazio || enviando}
                        >
                            {pedido?.botao}
                        </Button>
                    </AlertDialogFooter>
                </form>
            </AlertDialogContent>
        </AlertDialog>
    );
}
