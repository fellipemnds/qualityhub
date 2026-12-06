import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { type BuscarEu200, getBuscarEuQueryKey, marcarAvisoDoApelidoVisto } from "@/api/gerado";
import { Button } from "@/components/ui/button";

// O aviso do apelido (RN-52, fluxo-app.md T-03): a resposta do ADMIN aparece uma vez, no topo das Pendências e da tela
// Eu, fora das gavetas e da contagem. O ✕ marca visto; até lá, ele volta a cada tela
export function AvisoDoApelido({ eu }: { eu: BuscarEu200 }) {
    const cache = useQueryClient();
    const aviso = eu.avisoDoApelido;
    if (!aviso) return null;

    const quem = aviso.por?.nome ?? "O administrador";
    const texto =
        aviso.resposta === "APROVADO"
            ? `${quem} aprovou o seu apelido${eu.apelido ? `: agora chamam você de ${eu.apelido}` : ""}.`
            : `${quem} recusou o seu pedido de apelido.`;

    async function fechar() {
        await marcarAvisoDoApelidoVisto().catch(() => undefined);
        await cache.invalidateQueries({ queryKey: getBuscarEuQueryKey() });
    }

    return (
        <div role="status" className="flex items-center gap-3 rounded-lg border bg-card px-4 py-2 text-sm">
            <p className="flex-1">{texto}</p>
            <Button type="button" variant="ghost" size="icon" aria-label="Fechar o aviso" onClick={() => void fechar()}>
                <X aria-hidden />
            </Button>
        </div>
    );
}
