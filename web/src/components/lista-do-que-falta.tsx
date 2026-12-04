import { CircleAlert } from "lucide-react";
import { explicarErro } from "@/lib/erros";

// O erro de uma ação (salvar, enviar, aprovar), no topo do formulário ou ao lado do botão: o título e, embaixo, o que
// falta, em português (o 400 da validação e o 409 das guardas; fluxo-app.md §8). O leitor de tela lê na hora (alert)
export function ListaDoQueFalta({
    status,
    corpo,
    rotulos,
}: {
    status: number;
    corpo: unknown;
    rotulos?: Record<string, string>;
}) {
    const { titulo, itens } = explicarErro(status, corpo, rotulos);
    return (
        <div role="alert" className="flex gap-3 rounded-md border border-destructive px-3 py-2 text-sm">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <div>
                <p>{titulo}</p>
                {itens.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                        {itens.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
