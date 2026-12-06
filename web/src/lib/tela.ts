import { useSyncExternalStore } from "react";

// O ponto de troca das telas de duas colunas (lg, 1024 px; DESIGN.md, C-10). Para o que o CSS não troca sozinho: um
// componente diferente de cada lado do ponto, e não o mesmo com outra forma
const LARGA = "(min-width: 1024px)";
// Abaixo do sm (640 px): o celular, onde a A3 vira uma etapa por tela (C-7)
const PEQUENA = "(max-width: 639px)";

function useConsulta(media: string) {
    return useSyncExternalStore(
        (avisar) => {
            const consulta = window.matchMedia(media);
            consulta.addEventListener("change", avisar);
            return () => consulta.removeEventListener("change", avisar);
        },
        () => window.matchMedia(media).matches,
    );
}

export const useTelaLarga = () => useConsulta(LARGA);
export const useTelaPequena = () => useConsulta(PEQUENA);
