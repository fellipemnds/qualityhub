import { useQueryClient } from "@tanstack/react-query";
import { type ListarUsuarios200ItensDaPaginaItem, useListarSetores, useListarUsuarios } from "@/api/gerado";
import { iniciais } from "@/lib/pessoa";
import { cn } from "@/lib/utils";

// Os setores (todos, ativos e desativados) e as pessoas de cada um. A API ainda não conta as pessoas por setor (B2,
// item 16): a conta sai da lista de pessoas, que traz até 100 (a Nortetel tem dezenas)
export function useSetoresComPessoas() {
    const setores = useListarSetores({ situacao: "TODOS" });
    const usuarios = useListarUsuarios({ limit: 100 });
    const pessoas = usuarios.data?.status === 200 ? usuarios.data.data.itensDaPagina : [];
    const pessoasDoSetor = (setorId: number) => {
        const doSetor = pessoas.filter((p) => p.setor.id === setorId);
        return {
            ativas: doSetor.filter((p) => p.desativadoEm === null),
            inativas: doSetor.filter((p) => p.desativadoEm !== null),
        };
    };
    return { setores, pessoasDoSetor };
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
