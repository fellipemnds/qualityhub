import {
    CircleCheck,
    ClipboardCheck,
    Clock,
    Flag,
    PencilLine,
    RotateCcw,
    Search,
    Shield,
    Tag,
    TriangleAlert,
    Wrench,
} from "lucide-react";
import { ROTULO } from "@/lib/rotulos";

type Etapa = keyof typeof ROTULO.etapa;

// Um ícone por etapa (ui-ux.md §7.2), sem barra de progresso: a etapa é a primeira regra que vale, não uma sequência
const ICONE: Record<Etapa, typeof Tag> = {
    RASCUNHO: PencilLine,
    AGUARDANDO_APROVACAO_FECHAMENTO: Clock,
    AGUARDANDO_CLASSIFICACAO: Tag,
    EM_INVESTIGACAO: Search,
    AGUARDANDO_CONTENCAO: Shield,
    PRONTA_PARA_FECHAMENTO: Flag,
    FECHADA_ACAO_EM_EXECUCAO: Wrench,
    FECHADA_EM_VERIFICACAO: ClipboardCheck,
    CONCLUIDA: CircleCheck,
};

// O Item/Etapa
export function EtapaNC({ etapa }: { etapa: Etapa }) {
    const Icone = ICONE[etapa];
    return (
        <span className="inline-flex items-center gap-1.5 text-sm">
            <Icone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {ROTULO.etapa[etapa]}
        </span>
    );
}

export type Indicadores = { contencaoEmAndamento: boolean; prazoVencido: boolean; reaberta: boolean };

// Os indicadores paralelos (fluxo-app.md §4), junto da etapa. O prazo vencido é a exceção da regra 1 do DESIGN.md: o
// texto também vai na cor, com o ⚠
export function IndicadoresDaNC({ indicadores }: { indicadores: Indicadores }) {
    const { prazoVencido, contencaoEmAndamento, reaberta } = indicadores;
    if (!prazoVencido && !contencaoEmAndamento && !reaberta) {
        return null;
    }
    return (
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {prazoVencido && (
                <span className="inline-flex items-center gap-1 font-medium text-estado-vencida">
                    <TriangleAlert className="size-3.5" aria-hidden />
                    Prazo vencido
                </span>
            )}
            {contencaoEmAndamento && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Shield className="size-3.5" aria-hidden />
                    Contenção em andamento
                </span>
            )}
            {reaberta && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <RotateCcw className="size-3.5" aria-hidden />
                    Reaberta
                </span>
            )}
        </span>
    );
}
