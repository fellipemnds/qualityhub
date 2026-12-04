import { Info } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// O botão do próximo passo quando ainda falta algo (B6, Figma 503:63847 e 510:67998): parece desabilitado, com o ⓘ,
// mas continua no Tab (aria-disabled, não disabled) para quem usa teclado chegar ao porquê. O clique e o foco abrem o
// "Para enviar, falta:" (o clique só abre: o foco que vem antes dele já abriu); o Esc e a saída fecham. O leitor de tela lê a mesma lista pela descrição do botão, aberta ou não. `acima` abre o
// balão para cima e a partir da esquerda (a barra presa ao pé, no celular, onde o botão é o primeiro)
export function BotaoBloqueado({
    rotulo,
    titulo,
    falta,
    acima = false,
}: {
    rotulo: string;
    titulo: string;
    falta: string[];
    acima?: boolean;
}) {
    const id = useId();
    const [aberto, setAberto] = useState(false);
    return (
        <span className="relative inline-flex">
            <Button
                type="button"
                variant="ghost"
                aria-disabled="true"
                aria-describedby={id}
                className="w-full text-muted-foreground hover:text-muted-foreground"
                onClick={() => setAberto(true)}
                onFocus={() => setAberto(true)}
                onBlur={() => setAberto(false)}
                onKeyDown={(e) => e.key === "Escape" && setAberto(false)}
            >
                {rotulo}
                <Info aria-hidden />
            </Button>
            <div
                id={id}
                role="tooltip"
                hidden={!aberto}
                className={cn(
                    "absolute z-50 w-72 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-3 text-left text-sm text-popover-foreground shadow-md",
                    acima ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2",
                )}
            >
                <p className="font-medium">{titulo}</p>
                <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                    {falta.map((f) => (
                        <li key={f}>{f}</li>
                    ))}
                </ul>
            </div>
        </span>
    );
}
