// O lugar de uma tela que ainda está sendo feita nesta semana (as NCs na sexta; os Usuários e os Setores hoje). Sai
// quando a tela de verdade chegar
export function EmBreve({ titulo }: { titulo: string }) {
    return (
        <>
            <h1 className="text-2xl font-semibold">{titulo}</h1>
            <p className="mt-2 text-muted-foreground">Esta tela está chegando.</p>
        </>
    );
}
