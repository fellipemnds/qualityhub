import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router";
import type { BuscarEu200PapeisItem } from "@/api/gerado";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ROTULO } from "@/lib/rotulos";

export type Papel = BuscarEu200PapeisItem;
export const PAPEIS = Object.keys(ROTULO.papel) as Papel[];

// A frase de cada papel ao lado do interruptor (ui-ux.md §7.13)
const O_QUE_FAZ: Record<Papel, string> = {
    VISUALIZADOR: "Vê as NCs, sem editar",
    EDITOR: "Registra NCs e trata os itens",
    APROVADOR: "Classifica, aprova e verifica",
    GERENTE: "Faz o do editor, cancela, reabre, troca aprovadores e vê os relatórios",
    ADMIN: "Cuida das pessoas e dos setores",
};

export function InterruptoresDePapel({
    ligados,
    aoMudar,
    desabilitado,
}: {
    ligados: Papel[];
    aoMudar: (papel: Papel, ligado: boolean) => void;
    desabilitado?: boolean;
}) {
    return (
        <div className="divide-y rounded-lg border bg-card">
            {PAPEIS.map((papel) => (
                <div key={papel} className="flex min-h-12 items-center gap-3 px-4 py-2">
                    <Label htmlFor={`papel-${papel}`} className="flex flex-1 flex-col items-start gap-0.5 font-normal">
                        <span className="font-semibold">{ROTULO.papel[papel]}</span>
                        <span className="text-muted-foreground">{O_QUE_FAZ[papel]}</span>
                    </Label>
                    <Switch
                        id={`papel-${papel}`}
                        checked={ligados.includes(papel)}
                        disabled={desabilitado}
                        onCheckedChange={(ligado) => aoMudar(papel, ligado)}
                    />
                </div>
            ))}
        </div>
    );
}

// Depois de qualquer mudança numa pessoa: a lista e o painel buscam de novo
export function useRecarregarUsuarios() {
    const cache = useQueryClient();
    return () => cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/usuarios") });
}

// No celular, o painel é uma tela: a seta de volta para a lista (ui-ux.md §6.1, item 3)
export function VoltarParaALista({ para = "/usuarios", rotulo = "Usuários" }: { para?: string; rotulo?: string }) {
    return (
        <Link
            to={para}
            className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground md:hidden"
        >
            <ChevronLeft className="size-4" aria-hidden />
            {rotulo}
        </Link>
    );
}
