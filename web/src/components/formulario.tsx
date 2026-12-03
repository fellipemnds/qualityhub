import type { ReactNode } from "react";
import type { CriarRascunhoNCBodyOrigem } from "@/api/gerado";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROTULO } from "@/lib/rotulos";

// As peças dos formulários de item (a Nova NC, os Dados da NC): o grupo com nome, o campo com o rótulo e a regra como
// ajuda fixa embaixo (ui-ux.md §7.6), nunca só no placeholder
export function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <fieldset className="flex flex-col gap-5">
            <legend className="mb-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {titulo}
            </legend>
            {children}
        </fieldset>
    );
}

export function Campo({
    id,
    rotulo,
    ajuda,
    children,
}: {
    id: string;
    rotulo: string;
    ajuda?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{rotulo}</Label>
            {children}
            {ajuda && (
                <p id={`${id}-ajuda`} className="text-sm text-muted-foreground">
                    {ajuda}
                </p>
            )}
        </div>
    );
}

export type Origem = CriarRascunhoNCBodyOrigem;
const ORIGENS = Object.keys(ROTULO.origem) as Origem[];

export function CampoOrigem({ valor, aoMudar }: { valor: Origem | null; aoMudar: (origem: Origem) => void }) {
    return (
        <Campo id="origem" rotulo="Origem">
            <Select value={valor ?? ""} onValueChange={(v) => aoMudar(v as Origem)}>
                <SelectTrigger id="origem" className="w-full">
                    <SelectValue placeholder="Escolha a origem" />
                </SelectTrigger>
                <SelectContent>
                    {ORIGENS.map((origem) => (
                        <SelectItem key={origem} value={origem}>
                            {ROTULO.origem[origem]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Campo>
    );
}
