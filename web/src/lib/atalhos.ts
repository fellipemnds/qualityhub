// Os atalhos de teclado (ui-ux.md §6.1, o conjunto curto; C-8 8.2): a leitura de uma tecla, sem o DOM, para o teste.
// Nenhum age dentro de um campo de texto; os de uma tecla só (?, J, K, G) podem ser desligados (WCAG 2.1.4). O Ctrl K
// e o Esc continuam: o Ctrl K não escreve nada, e o Esc é dos próprios diálogos
export type AcaoDoAtalho = "BUSCA" | "AJUDA" | "DESCER" | "SUBIR" | "IR_PENDENCIAS" | "IR_NCS";

export type Tecla = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; noCampo: boolean };

// gAntes: a tecla anterior foi o G (o G P e o G N são duas teclas em seguida)
export function lerTecla(tecla: Tecla, estado: { ligados: boolean; gAntes: boolean }) {
    const nada = { acao: null, gAntes: false };
    if ((tecla.ctrlKey || tecla.metaKey) && !tecla.altKey && tecla.key.toLowerCase() === "k") {
        return { acao: "BUSCA" as const, gAntes: false };
    }
    if (tecla.noCampo || !estado.ligados || tecla.ctrlKey || tecla.metaKey || tecla.altKey) return nada;

    const key = tecla.key.toLowerCase();
    if (estado.gAntes && key === "p") return { acao: "IR_PENDENCIAS" as const, gAntes: false };
    if (estado.gAntes && key === "n") return { acao: "IR_NCS" as const, gAntes: false };
    if (key === "g") return { acao: null, gAntes: true };
    if (tecla.key === "?") return { acao: "AJUDA" as const, gAntes: false };
    if (key === "j") return { acao: "DESCER" as const, gAntes: false };
    if (key === "k") return { acao: "SUBIR" as const, gAntes: false };
    return nada;
}

// O alvo é um campo onde a tecla escreve
export function ehCampoDeTexto(alvo: EventTarget | null): boolean {
    if (!(alvo instanceof HTMLElement)) return false;
    if (alvo.isContentEditable) return true;
    if (alvo instanceof HTMLTextAreaElement || alvo instanceof HTMLSelectElement) return true;
    if (alvo instanceof HTMLInputElement) {
        return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(alvo.type);
    }
    return false;
}

// J e K andam pelas linhas da lista da tela (as marcadas com data-linha); sem linha em foco, o J vai para a primeira
export function proximaLinha(total: number, atual: number, acao: "DESCER" | "SUBIR"): number {
    if (total === 0) return -1;
    if (atual < 0) return acao === "DESCER" ? 0 : total - 1;
    return acao === "DESCER" ? Math.min(total - 1, atual + 1) : Math.max(0, atual - 1);
}

const CHAVE = "qh.atalhos";

// A escolha fica no navegador (ui-ux.md §6.1, item 2 dos atalhos)
export function atalhosLigados(): boolean {
    return localStorage.getItem(CHAVE) !== "desligados";
}

export function guardarAtalhosLigados(ligados: boolean) {
    localStorage.setItem(CHAVE, ligados ? "ligados" : "desligados");
}
