import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NOME_DO_SISTEMA } from "@/lib/marca";

// A rota "/" da C0: por enquanto, só a prova de que o front fala com a API (QH-5). As telas vêm nas fases C
export function Inicio() {
    const saude = useQuery({
        queryKey: ["saude"],
        queryFn: async () => {
            const resposta = await fetch("/api/saude");
            return (await resposta.json()) as { status: string };
        },
    });

    return (
        <main className="mx-auto max-w-md p-6">
            <Card>
                <CardHeader>
                    <CardTitle>{NOME_DO_SISTEMA}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                    {saude.isPending && "Conferindo o servidor…"}
                    {saude.isError && "O servidor não respondeu."}
                    {saude.data && `Servidor: ${saude.data.status}`}
                </CardContent>
            </Card>
        </main>
    );
}
