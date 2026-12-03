import { useVerSaude } from "@/api/gerado";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NOME_DO_SISTEMA } from "@/lib/marca";

// A rota "/" da C0: por enquanto, só a prova de que o front fala com a API pelo cliente gerado (QH-5, QH-6). As telas
// vêm nas fases C
export function Inicio() {
    // O cliente do Orval não lança erro numa resposta 4xx/5xx: devolve o status junto com o corpo
    const saude = useVerSaude();

    return (
        <main className="mx-auto max-w-md p-6">
            <Card>
                <CardHeader>
                    <CardTitle>{NOME_DO_SISTEMA}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                    {saude.isPending && "Conferindo o servidor…"}
                    {saude.isError && "O servidor não respondeu."}
                    {saude.data && `Servidor: ${saude.data.data.status}`}
                </CardContent>
            </Card>
        </main>
    );
}
