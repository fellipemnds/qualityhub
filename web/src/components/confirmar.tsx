import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type PedidoDeConfirmacao = { titulo: string; texto: string; botao: string; fazer: () => Promise<void> };

// A confirmação simples (ui-ux.md §8.2): aberta quando há um pedido; o Cancelar fecha sem fazer nada
export function Confirmar({ pedido, aoFechar }: { pedido: PedidoDeConfirmacao | null; aoFechar: () => void }) {
    return (
        <AlertDialog open={pedido !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{pedido?.titulo}</AlertDialogTitle>
                    <AlertDialogDescription>{pedido?.texto}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        variant="destructive"
                        onClick={() => {
                            const fazer = pedido?.fazer;
                            aoFechar();
                            void fazer?.();
                        }}
                    >
                        {pedido?.botao}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
