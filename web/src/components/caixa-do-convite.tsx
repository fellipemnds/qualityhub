import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { linkDoConvite } from "@/lib/convite";

// O convite recém-gerado (ui-ux.md §7.13, item 4): o link, o Copiar e o aviso de que ele aparece só agora (no banco
// fica só o hash do token). O ADMIN manda o link por fora (J11)
export function CaixaDoConvite({ nome, token, expiraEm }: { nome: string; token: string; expiraEm?: string }) {
    const link = linkDoConvite(window.location.origin, token);
    const [copiado, setCopiado] = useState(false);
    const validade = expiraEm
        ? `vale até ${new Date(expiraEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`
        : "vale por 72 horas";

    async function copiar() {
        await navigator.clipboard.writeText(link);
        setCopiado(true);
    }

    return (
        <div className="rounded-lg border bg-card p-4" role="status">
            <p className="font-semibold">Convite de {nome}</p>
            <p className="mt-1 text-sm text-muted-foreground">
                Mande este link para a pessoa definir a senha. Ele aparece só agora, {validade} e serve uma vez.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Input readOnly value={link} aria-label="Link do convite" onFocus={(e) => e.currentTarget.select()} />
                <Button onClick={() => void copiar()} className="shrink-0">
                    {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
                    {copiado ? "Copiado" : "Copiar link"}
                </Button>
            </div>
        </div>
    );
}
