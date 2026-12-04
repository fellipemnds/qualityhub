// O Brilho iridescente (DESIGN.md regra 2 e §2.5): só na T-03, parado, no canto superior esquerdo, e some antes do meio
// da tela. Manchas das cores luz/* na ordem de um holograma (rosa, âmbar, verde, ciano, azul, violeta), em gradientes de
// CSS, sem shader. No claro, 32% (28% no computador); no escuro, soma como luz (screen), 60% (50% no computador).
// Nenhum ancestral posicionado: o absolute conta da página, então a mancha nasce no canto da tela e rola com ela
const MANCHAS = [
    ["#FF5E7E", "8% 18%"],
    ["#FFB547", "22% 8%"],
    ["#7CF29A", "36% 22%"],
    ["#4FD8F0", "50% 10%"],
    ["#5B7CFF", "64% 24%"],
    ["#C86BFF", "78% 12%"],
] as const;

const FUNDO = MANCHAS.map(([cor, onde]) => `radial-gradient(circle at ${onde}, ${cor} 0, transparent 34%)`).join(", ");

export function BrilhoIridescente() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 -z-10 h-72 w-full opacity-32 blur-3xl md:h-[30rem] md:w-[60%] md:opacity-28 dark:opacity-60 dark:mix-blend-screen md:dark:opacity-50"
            style={{ backgroundImage: FUNDO }}
        />
    );
}
