import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";

// O campo de senha com o botão de mostrar e esconder (o 👁 da T-01 e da T-02). O botão é um botão de verdade, com o
// nome dito ao leitor de tela, e alcançável pelo teclado
export function CampoSenha(props: Omit<ComponentProps<typeof Input>, "type">) {
    const [visivel, setVisivel] = useState(false);
    const Icone = visivel ? EyeOff : Eye;
    return (
        <div className="relative">
            <Input {...props} type={visivel ? "text" : "password"} className="pr-10" />
            <button
                type="button"
                onClick={() => setVisivel(!visivel)}
                aria-label={visivel ? "Esconder a senha" : "Mostrar a senha"}
                aria-pressed={visivel}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-2"
            >
                <Icone className="size-4" absoluteStrokeWidth strokeWidth={1.5} aria-hidden />
            </button>
        </div>
    );
}
