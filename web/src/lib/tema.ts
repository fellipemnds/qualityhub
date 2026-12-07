// O tema segue o do aparelho (o "Sistema" do ui-ux.md §6.1; a escolha Claro · Escuro na conta vem depois). O .dark no
// <html> liga as variáveis do escuro do index.css
export function seguirTemaDoAparelho() {
    const escuro = window.matchMedia("(prefers-color-scheme: dark)");
    const aplicar = () => document.documentElement.classList.toggle("dark", escuro.matches);
    aplicar();
    escuro.addEventListener("change", aplicar);
    // O papel é sempre claro (o PDF dos relatórios, C-5 5.5): o escuro sai antes de imprimir e volta depois
    window.addEventListener("beforeprint", () => document.documentElement.classList.remove("dark"));
    window.addEventListener("afterprint", aplicar);
}
