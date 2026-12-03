import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { NOME_DO_SISTEMA } from "@/lib/marca";

// O molde da T-01 e da T-02 (ui-ux.md §7.7 e §7.8): o cartão no centro, com o logotipo provisório no topo. No celular,
// ocupa a largura toda. O fundo Prism e a assinatura da empresa ficam para depois (a lista de "conhecido")
export function TelaDeAcesso({
    titulo,
    subtitulo,
    children,
}: {
    titulo: string;
    subtitulo?: string;
    children: ReactNode;
}) {
    return (
        <main className="flex min-h-dvh items-start justify-center px-4 pt-20 sm:items-center sm:pt-0">
            <Card className="w-full max-w-sm">
                <CardContent className="flex flex-col gap-6">
                    <p className="font-semibold text-2xl tracking-[-0.02em]">{NOME_DO_SISTEMA}</p>
                    <div className="flex flex-col gap-1">
                        <h1 className="font-semibold text-base">{titulo}</h1>
                        {subtitulo && <p className="text-muted-foreground text-sm">{subtitulo}</p>}
                    </div>
                    {children}
                </CardContent>
            </Card>
        </main>
    );
}
