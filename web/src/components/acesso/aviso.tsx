// A mensagem no topo do formulário: o erro (lido na hora pelo leitor de tela) ou o aviso de sucesso
export function Aviso({ tipo, children }: { tipo: "erro" | "sucesso"; children: string }) {
    return (
        <p
            role={tipo === "erro" ? "alert" : "status"}
            className={
                tipo === "erro"
                    ? "rounded-md border border-destructive px-3 py-2 text-sm"
                    : "rounded-md bg-muted px-3 py-2 text-sm"
            }
        >
            {children}
        </p>
    );
}
