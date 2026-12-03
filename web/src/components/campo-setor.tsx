import { useListarSetores } from "@/api/gerado";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// O campo do setor (da pessoa, da NC): só os ativos (RN-44), mais o atual, se ele foi desativado (para a tela não perder
// o valor)
export function CampoSetor({
    valor,
    aoMudar,
    atual,
}: {
    valor: number | null;
    aoMudar: (id: number) => void;
    atual?: { id: number; nome: string };
}) {
    const setores = useListarSetores({ situacao: "ATIVO" });
    const ativos = setores.data?.status === 200 ? setores.data.data : [];
    const opcoes = atual && !ativos.some((s) => s.id === atual.id) ? [atual, ...ativos] : ativos;
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor="setor">Setor</Label>
            <Select value={valor === null ? "" : String(valor)} onValueChange={(v) => aoMudar(Number(v))}>
                <SelectTrigger id="setor" className="w-full">
                    <SelectValue placeholder={setores.isPending ? "Carregando…" : "Escolha o setor"} />
                </SelectTrigger>
                <SelectContent>
                    {opcoes.map((setor) => (
                        <SelectItem key={setor.id} value={String(setor.id)}>
                            {setor.nome}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
