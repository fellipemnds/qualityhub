import { Dialog as DialogPrimitive } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

// A Tecla (ui-ux.md §6.1, o átomo novo da janela do ?): cada tecla numa caixinha
function Tecla({ children }: { children: string }) {
    return (
        <kbd className="inline-flex min-w-6 items-center justify-center rounded border bg-muted px-1.5 py-0.5 font-sans text-xs font-medium">
            {children}
        </kbd>
    );
}

const GRUPOS: { titulo: string; atalhos: { teclas: string[]; texto: string }[] }[] = [
    {
        titulo: "Ir para",
        atalhos: [
            { teclas: ["G", "P"], texto: "Pendências" },
            { teclas: ["G", "N"], texto: "NCs" },
        ],
    },
    {
        titulo: "Nas listas",
        atalhos: [
            { teclas: ["J"], texto: "Desce para a próxima linha" },
            { teclas: ["K"], texto: "Sobe para a linha anterior" },
            { teclas: ["Enter"], texto: "Abre a linha" },
        ],
    },
    {
        titulo: "Em qualquer tela",
        atalhos: [
            { teclas: ["Ctrl", "K"], texto: "Abre a busca" },
            { teclas: ["?"], texto: "Abre esta janela" },
            { teclas: ["Esc"], texto: "Fecha a janela ou o painel" },
        ],
    },
];

// A janela do ? (ui-ux.md §6.1, item 4 dos atalhos): os três grupos, o interruptor dos atalhos de uma tecla e o Fechar.
// Abre também pelo menu da pessoa, para quem desligou o ? ainda chegar aqui
export function JanelaDeAtalhos({
    aberta,
    aoMudar,
    ligados,
    aoLigar,
}: {
    aberta: boolean;
    aoMudar: (aberta: boolean) => void;
    ligados: boolean;
    aoLigar: (ligados: boolean) => void;
}) {
    return (
        <DialogPrimitive.Root open={aberta} onOpenChange={aoMudar}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none" />
                <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-xl bg-popover p-5 text-popover-foreground ring-1 ring-foreground/10 outline-none">
                    <div>
                        <DialogPrimitive.Title className="text-lg font-semibold">
                            Atalhos de teclado
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="text-sm text-muted-foreground">
                            Nenhum atalho age dentro de um campo de texto.
                        </DialogPrimitive.Description>
                    </div>
                    {GRUPOS.map((grupo) => (
                        <section key={grupo.titulo} aria-label={grupo.titulo}>
                            <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{grupo.titulo}</h3>
                            <ul className="flex flex-col gap-2">
                                {grupo.atalhos.map((atalho) => (
                                    <li key={atalho.texto} className="flex items-center justify-between gap-3 text-sm">
                                        <span>{atalho.texto}</span>
                                        <span className="flex items-center gap-1">
                                            {atalho.teclas.map((tecla, i) => (
                                                <span key={tecla} className="flex items-center gap-1">
                                                    {i > 0 && (
                                                        <span className="text-xs text-muted-foreground">
                                                            {atalho.teclas[0] === "G" ? "e" : "+"}
                                                        </span>
                                                    )}
                                                    <Tecla>{tecla}</Tecla>
                                                </span>
                                            ))}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                    <div className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                        <label htmlFor="atalhos-de-uma-tecla">
                            Atalhos de uma tecla (?, J, K, G)
                            <span className="block text-xs text-muted-foreground">
                                O Ctrl K e o Esc continuam. A escolha fica neste navegador.
                            </span>
                        </label>
                        <Switch id="atalhos-de-uma-tecla" checked={ligados} onCheckedChange={aoLigar} />
                    </div>
                    <DialogPrimitive.Close asChild>
                        <Button variant="outline" className="self-end">
                            Fechar
                        </Button>
                    </DialogPrimitive.Close>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
