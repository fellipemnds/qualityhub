import { ROTULO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

type Estado = keyof typeof ROTULO.estado;

// A cor diz o estado, e nunca sozinha (DESIGN.md regra 1): o ponto na cor, o rótulo no texto principal
const COR: Record<Estado, string> = {
    RASCUNHO: "bg-estado-rascunho",
    ABERTO: "bg-estado-aberta",
    EM_APROVACAO: "bg-estado-em-aprovacao",
    FECHADO: "bg-estado-fechada",
    CANCELADO: "bg-estado-rascunho",
};

// O Item/Estado (ui-ux.md §7.2): a caixinha cinza com o ponto na cor do estado
export function EstadoBadge({ estado, className }: { estado: Estado; className?: string }) {
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                className,
            )}
        >
            <span className={cn("size-2 rounded-full", COR[estado])} aria-hidden />
            {ROTULO.estado[estado]}
        </span>
    );
}
