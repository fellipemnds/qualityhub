import { useQueryClient } from "@tanstack/react-query";
import { type ListarUsuarios200ItensDaPaginaItem, useListarSetores, useListarUsuarios } from "@/api/gerado";
import { iniciais } from "@/lib/pessoa";
import { cn } from "@/lib/utils";

// Os setores (todos, ativos e desativados), com as contagens de pessoas que a API faz (decisão (m), 9.3)
export const useSetores = () => useListarSetores({ situacao: "TODOS" });

// As pessoas de um setor, ativas e inativas
export function usePessoasDoSetor(setorId: number) {
    // shortcut: até 100 pessoas por setor (a Nortetel tem dezenas no total); paginar se um setor passar disso
    const usuarios = useListarUsuarios({ setorId, limit: 100 });
    const pessoas = usuarios.data?.status === 200 ? usuarios.data.data.itensDaPagina : [];
    return {
        ativas: pessoas.filter((p) => p.desativadoEm === null),
        inativas: pessoas.filter((p) => p.desativadoEm !== null),
    };
}

export type PessoaDoSetor = ListarUsuarios200ItensDaPaginaItem;

export function contagem(ativas: number, inativas: number) {
    const partes = [ativas === 1 ? "1 pessoa ativa" : `${ativas} pessoas ativas`];
    if (inativas > 0) {
        partes.push(inativas === 1 ? "1 inativa" : `${inativas} inativas`);
    }
    return partes.join(" · ");
}

// O setor tem o ícone quadrado com as iniciais; a pessoa, redondo (ui-ux.md §7.16)
export function IconeDoSetor({ nome, className }: { nome: string; className?: string }) {
    return (
        <span
            aria-hidden
            className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold",
                className,
            )}
        >
            {iniciais(nome)}
        </span>
    );
}

// Mudou um setor: os setores e as pessoas (o nome do setor aparece nelas) buscam de novo
export function useRecarregarSetores() {
    const cache = useQueryClient();
    return () =>
        cache.invalidateQueries({
            predicate: (q) => /^\/api\/(setores|usuarios)/.test(String(q.queryKey[0])),
        });
}
