import { useSyncExternalStore } from "react";

// O ponto de troca das telas de duas colunas (lg, 1024 px; DESIGN.md, C-10). Para o que o CSS não troca sozinho: um
// componente diferente de cada lado do ponto, e não o mesmo com outra forma
const LARGA = "(min-width: 1024px)";

const assinar = (avisar: () => void) => {
    const consulta = window.matchMedia(LARGA);
    consulta.addEventListener("change", avisar);
    return () => consulta.removeEventListener("change", avisar);
};

export const useTelaLarga = () => useSyncExternalStore(assinar, () => window.matchMedia(LARGA).matches);
