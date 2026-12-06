import { type ReactNode, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { NOME_DO_SISTEMA } from "@/lib/marca";
import { montarPrism } from "@/lib/prism";

// O fundo das telas de acesso (decisão (r), ui-ux.md §7.7): o Prism na tela inteira, atrás do cartão. Decorativo; sem
// WebGL2, o canvas fica vazio e sobra o fundo liso
function FundoPrism() {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => (canvas.current ? (montarPrism(canvas.current) ?? undefined) : undefined), []);
    return <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}

// O molde da T-01 e da T-02 (ui-ux.md §7.7 e §7.8): o cartão no centro, com o logotipo provisório no topo. No celular,
// ocupa a largura toda, com o Prism atrás (C-8, 8.5). A assinatura da empresa espera o vetor do logotipo (C-5, 5.5)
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
        <main className="relative isolate flex min-h-dvh items-start justify-center px-4 pt-20 sm:items-center sm:pt-0">
            <FundoPrism />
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
