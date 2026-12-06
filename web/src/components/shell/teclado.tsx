import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { JanelaDeAtalhos } from "@/components/shell/janela-de-atalhos";
import { JanelaDeBusca } from "@/components/shell/janela-de-busca";
import { atalhosLigados, ehCampoDeTexto, guardarAtalhosLigados, lerTecla, proximaLinha } from "@/lib/atalhos";

type Teclado = {
    abrirBusca: () => void;
    abrirAtalhos: () => void;
};

const ContextoDoTeclado = createContext<Teclado>({ abrirBusca: () => {}, abrirAtalhos: () => {} });

// Quem abre a busca e a janela dos atalhos de fora do teclado: o Buscar da doca, a lupa da barra e o menu da pessoa
export function useTeclado() {
    return useContext(ContextoDoTeclado);
}

// As linhas da lista da tela (as gavetas da T-03, a T-04): quem marca com data-linha entra no J e no K
function andarPelasLinhas(acao: "DESCER" | "SUBIR") {
    const linhas = [...document.querySelectorAll<HTMLElement>("main [data-linha]")].filter(
        (linha) => linha.offsetParent !== null,
    );
    const atual = linhas.findIndex(
        (linha) => linha === document.activeElement || linha.contains(document.activeElement),
    );
    const proxima = linhas[proximaLinha(linhas.length, atual, acao)];
    proxima?.focus();
    proxima?.scrollIntoView({ block: "nearest" });
}

// Os atalhos de teclado (ui-ux.md §6.1; C-8 8.2) e as duas janelas que eles abrem. Os atalhos de uma tecla são só do
// computador na prática (o celular não tem teclado físico), mas nada os impede num tablet com teclado
export function ProvedorDoTeclado({ children }: { children: ReactNode }) {
    const navegar = useNavigate();
    const [busca, setBusca] = useState(false);
    const [atalhos, setAtalhos] = useState(false);
    const [ligados, setLigados] = useState(atalhosLigados);
    const gAntes = useRef(false);

    useEffect(() => {
        function aoTeclar(evento: KeyboardEvent) {
            // Com uma janela aberta, as teclas são dela (o Esc, as setas, o Enter); o Ctrl K ainda fecha e abre a busca
            const janelaAberta = document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
            const lida = lerTecla(
                {
                    key: evento.key,
                    ctrlKey: evento.ctrlKey,
                    metaKey: evento.metaKey,
                    altKey: evento.altKey,
                    noCampo: ehCampoDeTexto(evento.target) || janelaAberta,
                },
                { ligados, gAntes: gAntes.current },
            );
            gAntes.current = lida.gAntes;
            if (!lida.acao) return;
            evento.preventDefault();
            if (lida.acao === "BUSCA") setBusca((aberta) => !aberta);
            if (lida.acao === "AJUDA") setAtalhos(true);
            if (lida.acao === "IR_PENDENCIAS") void navegar("/pendencias");
            if (lida.acao === "IR_NCS") void navegar("/ncs");
            if (lida.acao === "DESCER" || lida.acao === "SUBIR") andarPelasLinhas(lida.acao);
        }
        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [ligados, navegar]);

    return (
        <ContextoDoTeclado.Provider value={{ abrirBusca: () => setBusca(true), abrirAtalhos: () => setAtalhos(true) }}>
            {children}
            <JanelaDeBusca aberta={busca} aoMudar={setBusca} />
            <JanelaDeAtalhos
                aberta={atalhos}
                aoMudar={setAtalhos}
                ligados={ligados}
                aoLigar={(novo) => {
                    guardarAtalhosLigados(novo);
                    setLigados(novo);
                }}
            />
        </ContextoDoTeclado.Provider>
    );
}
